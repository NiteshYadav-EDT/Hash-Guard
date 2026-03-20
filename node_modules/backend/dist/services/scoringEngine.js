"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScoringEngine = void 0;
const logger_1 = require("../utils/logger");
class ScoringEngine {
    WEIGHTS = {
        INTERNAL_BLACKLIST_HIT: 30,
        MALWARE_FAMILY_KNOWN: 20,
        THREAT_TAGS_DETECTED: 15,
        DETECTION_ENGINES: 1, // per detection engine
        HIGH_REPUTATION_SCORE: 10,
        RECENT_THREAT_ACTIVITY: 5
    };
    CLASSIFICATION_THRESHOLDS = {
        CLEAN: { min: 0, max: 20 },
        SUSPICIOUS: { min: 21, max: 40 },
        MALICIOUS: { min: 41, max: 70 },
        CRITICAL_MALWARE: { min: 71, max: 100 }
    };
    /**
     * Calculates dynamic threat score based on multiple factors
     */
    async calculate(correlationData) {
        const startTime = Date.now();
        const riskFactors = [];
        let totalScore = 0;
        try {
            // 1. Internal blacklist check
            const blacklistScore = this.calculateBlacklistScore(correlationData);
            if (blacklistScore > 0) {
                riskFactors.push({
                    type: 'internal_blacklist',
                    weight: this.WEIGHTS.INTERNAL_BLACKLIST_HIT,
                    description: 'Internal blacklist match detected',
                    value: blacklistScore
                });
                totalScore += this.WEIGHTS.INTERNAL_BLACKLIST_HIT;
            }
            // 2. Malware family presence
            if (correlationData.malwareFamily) {
                const familyScore = this.calculateMalwareFamilyScore(correlationData.malwareFamily);
                riskFactors.push({
                    type: 'malware_family',
                    weight: this.WEIGHTS.MALWARE_FAMILY_KNOWN,
                    description: `Known malware family: ${correlationData.malwareFamily}`,
                    value: familyScore
                });
                totalScore += this.WEIGHTS.MALWARE_FAMILY_KNOWN;
            }
            // 3. Threat tags analysis
            const tagScore = this.calculateThreatTagScore(correlationData.threatTags);
            if (tagScore > 0) {
                riskFactors.push({
                    type: 'threat_tags',
                    weight: this.WEIGHTS.THREAT_TAGS_DETECTED,
                    description: `Malicious threat tags detected: ${correlationData.threatTags.join(', ')}`,
                    value: tagScore
                });
                totalScore += this.WEIGHTS.THREAT_TAGS_DETECTED;
            }
            // 4. Detection engines count
            const detectionScore = this.calculateDetectionScore(correlationData.totalDetections, correlationData.totalEngines);
            if (detectionScore > 0) {
                riskFactors.push({
                    type: 'detections',
                    weight: detectionScore,
                    description: `${correlationData.totalDetections}/${correlationData.totalEngines} engines detected threats`,
                    value: correlationData.totalDetections
                });
                totalScore += detectionScore;
            }
            // 5. Reputation score
            const reputationScore = this.calculateReputationScore(correlationData);
            if (reputationScore > 0) {
                riskFactors.push({
                    type: 'reputation',
                    weight: this.WEIGHTS.HIGH_REPUTATION_SCORE,
                    description: 'High threat reputation score detected',
                    value: reputationScore
                });
                totalScore += this.WEIGHTS.HIGH_REPUTATION_SCORE;
            }
            // 6. Recent threat activity
            const recentActivityScore = this.calculateRecentActivityScore(correlationData);
            if (recentActivityScore > 0) {
                riskFactors.push({
                    type: 'detections',
                    weight: this.WEIGHTS.RECENT_THREAT_ACTIVITY,
                    description: 'Recent threat activity detected',
                    value: recentActivityScore
                });
                totalScore += this.WEIGHTS.RECENT_THREAT_ACTIVITY;
            }
            // Normalize score to 0-100 range
            const normalizedScore = Math.min(Math.max(totalScore, 0), 100);
            // Determine classification
            const classification = this.classifyScore(normalizedScore);
            // Calculate confidence
            const confidence = this.calculateConfidence(correlationData, riskFactors);
            // Generate reasoning
            const reasoning = this.generateReasoning(riskFactors, normalizedScore, classification);
            const scoringTime = Date.now() - startTime;
            logger_1.logger.debug('Scoring calculation completed', {
                scoring_time_ms: scoringTime,
                final_score: normalizedScore,
                classification,
                risk_factors_count: riskFactors.length,
                confidence
            });
            return {
                score: normalizedScore,
                classification,
                confidence,
                reasoning,
                riskFactors
            };
        }
        catch (error) {
            logger_1.logger.error('Scoring calculation failed:', { error: error.message });
            throw error;
        }
    }
    /**
     * Calculates score for internal blacklist matches
     */
    calculateBlacklistScore(correlationData) {
        // Check if any source indicates blacklist match
        for (const source of correlationData.normalizedSources) {
            if (source.data?.blacklisted === true) {
                return 1;
            }
        }
        return 0;
    }
    /**
     * Calculates score for known malware families
     */
    calculateMalwareFamilyScore(malwareFamily) {
        // Different families have different risk levels
        const highRiskFamilies = ['WannaCry', 'Emotet', 'TrickBot', 'RedLine Stealer'];
        const mediumRiskFamilies = ['Zeus', 'SpyEye', 'DarkComet'];
        if (highRiskFamilies.includes(malwareFamily)) {
            return 3;
        }
        else if (mediumRiskFamilies.includes(malwareFamily)) {
            return 2;
        }
        else {
            return 1;
        }
    }
    /**
     * Calculates score based on threat tags
     */
    calculateThreatTagScore(threatTags) {
        if (!threatTags || threatTags.length === 0)
            return 0;
        const highRiskTags = ['ransomware', 'banking trojan', 'apt', 'infostealer'];
        const mediumRiskTags = ['trojan', 'malware', 'phishing'];
        const lowRiskTags = ['suspicious', 'adware', 'pup'];
        let score = 0;
        for (const tag of threatTags) {
            if (highRiskTags.includes(tag))
                score += 3;
            else if (mediumRiskTags.includes(tag))
                score += 2;
            else if (lowRiskTags.includes(tag))
                score += 1;
            else
                score += 1; // Unknown tags get minimal score
        }
        return Math.min(score, 5); // Cap at 5 points
    }
    /**
     * Calculates score based on detection engine results
     */
    calculateDetectionScore(detections, totalEngines) {
        if (totalEngines === 0)
            return 0;
        // Calculate detection ratio
        const detectionRatio = detections / totalEngines;
        // Apply weight per detection
        let score = detections * this.WEIGHTS.DETECTION_ENGINES;
        // Bonus for high detection ratios
        if (detectionRatio >= 0.5) {
            score += Math.floor(detectionRatio * 10);
        }
        return score;
    }
    /**
     * Calculates score based on reputation
     */
    calculateReputationScore(correlationData) {
        let maxReputation = 0;
        for (const source of correlationData.normalizedSources) {
            if (source.data?.reputation_score) {
                maxReputation = Math.max(maxReputation, source.data.reputation_score);
            }
        }
        // Return 1 if reputation score is high (>0.7)
        return maxReputation > 0.7 ? 1 : 0;
    }
    /**
     * Calculates score based on recent threat activity
     */
    calculateRecentActivityScore(correlationData) {
        if (!correlationData.lastSeen)
            return 0;
        const lastSeen = new Date(correlationData.lastSeen);
        const now = new Date();
        const daysSinceLastSeen = (now.getTime() - lastSeen.getTime()) / (1000 * 60 * 60 * 24);
        // Recent activity (within 30 days) gets points
        if (daysSinceLastSeen <= 7)
            return 1;
        if (daysSinceLastSeen <= 30)
            return 0.5;
        return 0;
    }
    /**
     * Classifies score into threat levels
     */
    classifyScore(score) {
        if (score >= this.CLASSIFICATION_THRESHOLDS.CRITICAL_MALWARE.min) {
            return 'Critical Malware';
        }
        else if (score >= this.CLASSIFICATION_THRESHOLDS.MALICIOUS.min) {
            return 'Malicious';
        }
        else if (score >= this.CLASSIFICATION_THRESHOLDS.SUSPICIOUS.min) {
            return 'Suspicious';
        }
        else {
            return 'Clean';
        }
    }
    /**
     * Calculates confidence in the score
     */
    calculateConfidence(correlationData, riskFactors) {
        let confidence = 0.5; // Base confidence
        // More sources = higher confidence
        const sourceCount = correlationData.normalizedSources.length;
        confidence += Math.min(sourceCount * 0.1, 0.3);
        // More risk factors = higher confidence
        const factorCount = riskFactors.length;
        confidence += Math.min(factorCount * 0.05, 0.2);
        // High detection ratio = higher confidence
        if (correlationData.totalEngines > 0) {
            const detectionRatio = correlationData.totalDetections / correlationData.totalEngines;
            confidence += detectionRatio * 0.1;
        }
        return Math.min(confidence, 1.0);
    }
    /**
     * Generates human-readable reasoning
     */
    generateReasoning(riskFactors, score, classification) {
        const reasoning = [];
        // Add classification reasoning
        reasoning.push(`Threat score of ${score} indicates ${classification.toLowerCase()} risk level.`);
        // Add risk factor reasoning
        for (const factor of riskFactors) {
            reasoning.push(factor.description);
        }
        // Add contextual reasoning
        if (riskFactors.length === 0) {
            reasoning.push('Limited threat intelligence data available for this hash.');
        }
        else if (riskFactors.length === 1) {
            reasoning.push('Single risk factor identified.');
        }
        else {
            reasoning.push(`Multiple risk factors identified (${riskFactors.length} factors).`);
        }
        return reasoning;
    }
    /**
     * Gets scoring weights (for debugging/monitoring)
     */
    getWeights() {
        return { ...this.WEIGHTS };
    }
    /**
     * Gets classification thresholds (for debugging/monitoring)
     */
    getThresholds() {
        return { ...this.CLASSIFICATION_THRESHOLDS };
    }
    /**
     * Health check for scoring engine
     */
    async healthCheck() {
        const weightsLoaded = Object.keys(this.WEIGHTS).length > 0;
        const thresholdsLoaded = Object.keys(this.CLASSIFICATION_THRESHOLDS).length > 0;
        return {
            status: weightsLoaded && thresholdsLoaded ? 'healthy' : 'unhealthy',
            weights_loaded: weightsLoaded,
            thresholds_loaded: thresholdsLoaded
        };
    }
}
exports.ScoringEngine = ScoringEngine;
