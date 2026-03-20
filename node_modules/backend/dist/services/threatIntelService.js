"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ThreatIntelligenceService = void 0;
const logger_1 = require("../utils/logger");
const productionLogger_1 = require("../utils/productionLogger");
class ThreatIntelligenceService {
    API_TIMEOUT = 3000; // 3 seconds per API
    SOURCES = ['virustotal', 'malwarebazaar', 'openphish', 'internal_db'];
    /**
     * Queries all threat intelligence sources in parallel
     */
    async queryAllSources(hash) {
        const startTime = Date.now();
        const sources = [];
        // Create parallel queries with timeout protection
        const promises = this.SOURCES.map(source => this.querySourceWithTimeout(source, hash));
        // Wait for all queries to complete (with timeout protection)
        const results = await Promise.allSettled(promises);
        // Process results
        results.forEach((result, index) => {
            const sourceName = this.SOURCES[index];
            if (result.status === 'fulfilled') {
                sources.push(result.value);
            }
            else {
                sources.push({
                    name: sourceName,
                    success: false,
                    error: result.reason?.message || 'Unknown error',
                    responseTime: 0,
                    confidence: 0
                });
                logger_1.logger.warn(`${sourceName} API failed:`, {
                    error: result.reason?.message || 'Unknown error',
                    hash: hash.substring(0, 10) + '...'
                });
            }
        });
        // Aggregate results
        const aggregated = this.aggregateResults(hash, sources);
        const totalTime = Date.now() - startTime;
        productionLogger_1.productionLogger.logBusinessMetric('threat_intelligence_query', 1, {
            total_time_ms: totalTime,
            sources_queried: this.SOURCES.length,
            sources_successful: sources.filter(s => s.success).length,
            hash: hash.substring(0, 10) + '...'
        });
        return aggregated;
    }
    /**
     * Queries a single threat intelligence source with timeout protection
     */
    async querySourceWithTimeout(source, hash) {
        const startTime = Date.now();
        try {
            let data;
            switch (source) {
                case 'virustotal':
                    data = await this.queryVirusTotal(hash);
                    break;
                case 'malwarebazaar':
                    data = await this.queryMalwareBazaar(hash);
                    break;
                case 'openphish':
                    data = await this.queryOpenPhish(hash);
                    break;
                case 'internal_db':
                    data = await this.queryInternalDB(hash);
                    break;
                default:
                    throw new Error(`Unknown threat source: ${source}`);
            }
            const responseTime = Date.now() - startTime;
            return {
                name: source,
                success: true,
                data,
                responseTime,
                confidence: this.calculateConfidence(source, data)
            };
        }
        catch (error) {
            const responseTime = Date.now() - startTime;
            return {
                name: source,
                success: false,
                error: error.message || 'Unknown error',
                responseTime,
                confidence: 0
            };
        }
    }
    /**
     * Queries VirusTotal API with timeout
     */
    async queryVirusTotal(hash) {
        return this.withTimeout(async () => {
            // Implementation would call actual VirusTotal API
            // For now, returning mock data
            return this.mockVirusTotalResponse(hash);
        }, this.API_TIMEOUT);
    }
    /**
     * Queries MalwareBazaar API with timeout
     */
    async queryMalwareBazaar(hash) {
        return this.withTimeout(async () => {
            // Implementation would call actual MalwareBazaar API
            // For now, returning mock data
            return this.mockMalwareBazaarResponse(hash);
        }, this.API_TIMEOUT);
    }
    /**
     * Queries OpenPhish API with timeout
     */
    async queryOpenPhish(hash) {
        return this.withTimeout(async () => {
            // Implementation would call actual OpenPhish API
            // For now, returning mock data
            return this.mockOpenPhishResponse(hash);
        }, this.API_TIMEOUT);
    }
    /**
     * Queries internal database
     */
    async queryInternalDB(hash) {
        return this.withTimeout(async () => {
            // Implementation would query internal PostgreSQL database
            // For now, returning mock data
            return this.mockInternalDBResponse(hash);
        }, this.API_TIMEOUT);
    }
    /**
     * Timeout wrapper for API calls
     */
    async withTimeout(promise, timeoutMs) {
        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('API timeout')), timeoutMs);
        });
        return Promise.race([promise(), timeoutPromise]);
    }
    /**
     * Calculates confidence score based on source and data quality
     */
    calculateConfidence(source, data) {
        // Base confidence by source
        const baseConfidence = {
            virustotal: 0.9,
            malwarebazaar: 0.8,
            openphish: 0.7,
            internal_db: 0.6
        };
        let confidence = baseConfidence[source] || 0.5;
        // Adjust based on data completeness
        if (data?.detections) {
            confidence += 0.1;
        }
        if (data?.first_seen) {
            confidence += 0.05;
        }
        if (data?.threat_tags?.length > 0) {
            confidence += 0.05;
        }
        return Math.min(confidence, 1.0);
    }
    /**
     * Aggregates results from multiple sources
     */
    aggregateResults(hash, sources) {
        const successfulSources = sources.filter(s => s.success);
        let totalDetections = 0;
        let totalEngines = 0;
        let maliciousVotes = 0;
        const threatTags = [];
        let malwareFamily;
        let firstSeen;
        let lastSeen;
        let reputationScore = 0;
        successfulSources.forEach(source => {
            const data = source.data;
            if (data?.detections) {
                totalDetections = Math.max(totalDetections, data.detections.malicious || 0);
                totalEngines = Math.max(totalEngines, data.detections.total || 0);
                maliciousVotes = Math.max(maliciousVotes, data.detections.malicious || 0);
            }
            if (data?.threat_tags) {
                threatTags.push(...data.threat_tags);
            }
            if (data?.malware_family) {
                malwareFamily = data.malware_family;
            }
            if (data?.first_seen) {
                firstSeen = data.first_seen;
            }
            if (data?.last_seen) {
                lastSeen = data.last_seen;
            }
            if (data?.reputation_score) {
                reputationScore = Math.max(reputationScore, data.reputation_score);
            }
        });
        // Remove duplicate threat tags
        const uniqueTags = [...new Set(threatTags)];
        return {
            hash,
            sources,
            totalDetections,
            totalEngines,
            maliciousVotes,
            firstSeen,
            lastSeen,
            threatTags: uniqueTags,
            malwareFamily,
            reputationScore
        };
    }
    /**
     * Mock VirusTotal response (replace with actual API call)
     */
    async mockVirusTotalResponse(hash) {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, Math.random() * 1000 + 500));
        return {
            detections: {
                malicious: Math.floor(Math.random() * 10),
                total: 70
            },
            first_seen: '2023-01-15T10:30:00Z',
            last_seen: '2024-03-10T15:45:00Z',
            threat_tags: ['trojan', 'infostealer'],
            malware_family: 'RedLine Stealer',
            reputation_score: 0.8
        };
    }
    /**
     * Mock MalwareBazaar response (replace with actual API call)
     */
    async mockMalwareBazaarResponse(hash) {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, Math.random() * 800 + 300));
        return {
            detections: {
                malicious: Math.floor(Math.random() * 5),
                total: 20
            },
            threat_tags: ['malware', 'banking'],
            malware_family: 'TrickBot'
        };
    }
    /**
     * Mock OpenPhish response (replace with actual API call)
     */
    async mockOpenPhishResponse(hash) {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, Math.random() * 600 + 200));
        return {
            detections: {
                malicious: Math.random() > 0.7 ? 1 : 0,
                total: 1
            },
            threat_tags: ['phishing'],
            first_seen: '2024-01-20T08:15:00Z'
        };
    }
    /**
     * Mock Internal DB response (replace with actual database query)
     */
    async mockInternalDBResponse(hash) {
        // Simulate database delay
        await new Promise(resolve => setTimeout(resolve, Math.random() * 200 + 50));
        return {
            detections: {
                malicious: Math.floor(Math.random() * 3),
                total: 5
            },
            threat_tags: ['suspicious'],
            reputation_score: 0.3
        };
    }
    /**
     * Health check for all threat intelligence sources
     */
    async healthCheck() {
        const sources = [];
        for (const source of this.SOURCES) {
            try {
                const startTime = Date.now();
                await this.querySourceWithTimeout(source, '00000000000000000000000000000000'); // Test hash
                const responseTime = Date.now() - startTime;
                sources.push({
                    name: source,
                    status: 'healthy',
                    response_time_ms: responseTime
                });
            }
            catch (error) {
                sources.push({
                    name: source,
                    status: 'unhealthy',
                    error: error.message
                });
            }
        }
        const healthyCount = sources.filter(s => s.status === 'healthy').length;
        const status = healthyCount === this.SOURCES.length ? 'healthy' :
            healthyCount > 0 ? 'degraded' : 'unhealthy';
        return { status, sources };
    }
}
exports.ThreatIntelligenceService = ThreatIntelligenceService;
