import axios from 'axios';
import { ThreatIntelligenceAdapter, IntelligenceResult } from '../types';
import { logger } from '../../../utils/logger';

export class VirusTotalAdapter implements ThreatIntelligenceAdapter {
    name = 'VirusTotal';

    async lookupHash(hash: string): Promise<IntelligenceResult | null> {
        const apiKey = process.env.VIRUSTOTAL_API_KEY;
        if (!apiKey || apiKey === 'demo_vt_api_key') {
            return this.mockLookup(hash);
        }

        try {
            const response = await axios.get(`https://www.virustotal.com/api/v3/files/${hash}`, {
                headers: { 'x-apikey': apiKey },
                timeout: 4500 // Ensure we meet the < 5 seconds requirement
            });

            const stats = response.data?.data?.attributes?.last_analysis_stats;
            if (!stats) return null;

            const maliciousVotes = stats.malicious || 0;
            const totalVotes = maliciousVotes + (stats.harmless || 0) + (stats.undetected || 0) + (stats.suspicious || 0);

            // Calculate normalized score based on VT votes
            let score = 0;
            if (totalVotes > 0) {
                score = Math.min(100, (maliciousVotes / Math.max(1, totalVotes - stats.undetected)) * 100);
            }
            if (maliciousVotes > 0) score = Math.max(score, 50); // Minimum threat score if any malicious votes

            return {
                source: this.name,
                score: Math.round(score),
                maliciousVotes,
                totalVotes,
                confidence: 90, // VT has high confidence
                details: response.data
            };
        } catch (error: any) {
            if (error.response?.status === 404) {
                return {
                    source: this.name,
                    score: 0,
                    maliciousVotes: 0,
                    totalVotes: 0,
                    confidence: 50,
                    details: { error: 'Not found in VirusTotal' }
                };
            }
            logger.error('VirusTotal API Error:', { error: error.message });
            return null;
        }
    }

    private mockLookup(hash: string): IntelligenceResult {
        const isMalicious = hash.toLowerCase().startsWith('e') || hash.toLowerCase().startsWith('6');
        const maliciousVotes = isMalicious ? Math.floor(Math.random() * 40) + 5 : 0;
        const harmlessVotes = isMalicious ? 2 : 45;
        const totalVotes = maliciousVotes + harmlessVotes + 10;

        let score = isMalicious ? Math.min(100, 50 + maliciousVotes) : 0;

        return {
            source: this.name,
            score,
            maliciousVotes,
            totalVotes,
            confidence: 85,
            details: {
                mock: true,
                data: {
                    attributes: {
                        meaningful_name: isMalicious ? 'Trojan.Win32.Mock' : 'clean_mock.dll',
                        last_analysis_stats: {
                            malicious: maliciousVotes,
                            harmless: harmlessVotes,
                            undetected: 10
                        }
                    }
                }
            }
        };
    }
}
