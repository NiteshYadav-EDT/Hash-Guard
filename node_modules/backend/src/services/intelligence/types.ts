export interface IntelligenceResult {
    source: string;
    score: number; // Normalized 0-100 (100 = highly malicious, 0 = clean)
    maliciousVotes: number;
    totalVotes: number;
    confidence: number; // 0-100 (Weighting system)
    details?: any; // Raw or parsed details
}

export interface ThreatIntelligenceAdapter {
    name: string;
    lookupHash(hash: string): Promise<IntelligenceResult | null>;
}
