import { ThreatIntelligenceAdapter, IntelligenceResult } from '../intelligence/types';
import { VirusTotalAdapter } from '../intelligence/adapters/VirusTotalAdapter';
import { InternalDbAdapter } from '../intelligence/adapters/InternalDbAdapter';
import redisClient from '../cache/redisClient';
import { logger } from '../../utils/logger';

export interface AggregatedResult {
    hash: string;
    riskLevel: 'Malicious' | 'Clean' | 'Unknown' | 'Suspicious';
    score: number; // 0-100 normalized
    reasoning: string[];
    highestMaliciousVotes: number;
    sources: IntelligenceResult[];
    timestamp: string;
    cached: boolean;
}

export class AggregatorService {
    private adapters: ThreatIntelligenceAdapter[] = [];

    constructor() {
        this.adapters.push(new InternalDbAdapter());
        this.adapters.push(new VirusTotalAdapter());
        // Future adapters e.g. AlienVaultAdapter, AbuseIPDBAdapter can be pushed here
    }

    // Basic Validation
    isValidHash(hash: string): boolean {
        return /^[a-fA-F0-9]{32}$|^[a-fA-F0-9]{40}$|^[a-fA-F0-9]{64}$/.test(hash);
    }

    async lookup(hash: string): Promise<AggregatedResult> {
        const formattedHash = hash.trim().toLowerCase();

        if (!this.isValidHash(formattedHash)) {
            throw new Error('Invalid hash format. Must be MD5, SHA1, or SHA256.');
        }

        // 1. Check Redis Cache
        const cacheKey = `hash:${formattedHash}`;
        try {
            if (redisClient.isOpen) {
                const cached = await redisClient.get(cacheKey);
                if (cached) {
                    return { ...JSON.parse(cached), cached: true };
                }
            }
        } catch (err: any) {
            logger.warn('Redis Cache Error during read:', { error: err.message });
        }

        // 2. Fetch from APIs Asynchronously & in Parallel
        const fetchPromises = this.adapters.map(adapter => adapter.lookupHash(formattedHash));
        // Wait for all adapters, using Promise.allSettled to handle partial failures gracefully
        const results = await Promise.allSettled(fetchPromises);

        // 3. Extract successful results
        const sources: IntelligenceResult[] = [];
        results.forEach((res, index) => {
            if (res.status === 'fulfilled' && res.value) {
                sources.push(res.value);
            } else if (res.status === 'rejected') {
                logger.warn(`${this.adapters[index].name} Adapter failed:`, { reason: res.reason });
            }
        });

        if (sources.length === 0) {
            // All API requests failed or returned null (e.g. not found anywhere)
            throw new Error('Could not retrieve threat intelligence. External API timeout or failure.');
        }

        // 4. Normalize Score and Apply Weighting
        let totalScoreWeight = 0;
        let totalConfidence = 0;
        let highestMaliciousVotes = 0;

        for (const source of sources) {
            // Weight the score by the source confidence
            totalScoreWeight += (source.score * source.confidence);
            totalConfidence += source.confidence;
            if (source.maliciousVotes > highestMaliciousVotes) {
                highestMaliciousVotes = source.maliciousVotes;
            }
        }

        // Merge duplicate results (If confidence > 0)
        let finalScore = totalConfidence > 0 ? (totalScoreWeight / totalConfidence) : 0;
        finalScore = Math.round(finalScore);

        // Classification
        let riskLevel: AggregatedResult['riskLevel'] = 'Unknown';
        const reasoning: string[] = [];

        if (finalScore >= 61) {
            riskLevel = 'Malicious';
            reasoning.push(`High aggregated threat score of ${finalScore}.`);
        } else if (finalScore >= 31) {
            riskLevel = 'Suspicious';
            reasoning.push(`Moderate aggregated threat score of ${finalScore} indicates potential risk.`);
        } else if (finalScore >= 0 && sources.some(s => s.totalVotes > 0)) {
            riskLevel = 'Clean';
            reasoning.push(`Low threat score of ${finalScore} indicating a clean file.`);
        } else {
            reasoning.push(`Insufficient data to determine a definitive risk score.`);
        }

        if (sources.length === 1) {
            reasoning.push('Only one intelligence source was available for analysis.');
        }

        const finalResult: AggregatedResult = {
            hash: formattedHash,
            riskLevel,
            score: finalScore,
            reasoning,
            highestMaliciousVotes,
            sources,
            timestamp: new Date().toISOString(),
            cached: false
        };

        // 5. Save to Cache for 24 Hours (86400 seconds)
        try {
            if (redisClient.isOpen) {
                await redisClient.setEx(cacheKey, 86400, JSON.stringify(finalResult));
            }
        } catch (err: any) {
            logger.warn('Redis Cache Error during write:', { error: err.message });
        }

        return finalResult;
    }
}

export const aggregatorService = new AggregatorService();
