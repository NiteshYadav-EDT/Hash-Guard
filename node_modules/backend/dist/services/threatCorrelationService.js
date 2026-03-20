"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ThreatCorrelationService = void 0;
const logger_1 = require("../utils/logger");
class ThreatCorrelationService {
    THREAT_FAMILIES = {
        'RedLine Stealer': {
            name: 'RedLine Stealer',
            aliases: ['RedLine', 'RedLine info-stealer'],
            description: 'Credential harvesting malware that steals sensitive information from infected systems',
            commonBehavior: ['credential theft', 'browser data theft', 'banking trojan'],
            threatActors: ['FIN7', 'Conti', 'TrickBot gang'],
            tags: ['infostealer', 'credential theft', 'banking trojan', 'trojan']
        },
        'TrickBot': {
            name: 'TrickBot',
            aliases: ['TrickLoader', 'TheTrick'],
            description: 'Banking trojan and modular malware platform used for financial fraud',
            commonBehavior: ['banking fraud', 'credential theft', 'lateral movement'],
            threatActors: ['Wizard Spider', 'TrickBot gang'],
            tags: ['banking trojan', 'credential theft', 'financial fraud', 'trojan']
        },
        'Emotet': {
            name: 'Emotet',
            aliases: ['Heodo', 'Geodo'],
            description: 'Modular banking trojan that also functions as a dropper for other malware',
            commonBehavior: ['banking fraud', 'spam distribution', 'malware delivery'],
            threatActors: ['Mealybug', 'TA542'],
            tags: ['banking trojan', 'dropper', 'spam', 'trojan']
        },
        'WannaCry': {
            name: 'WannaCry',
            aliases: ['WannaCrypt', 'Wana Decrypt0r'],
            description: 'Ransomware worm that targets Microsoft Windows systems',
            commonBehavior: ['file encryption', 'worm propagation', 'ransom demand'],
            threatActors: ['Lazarus Group', 'North Korean APTs'],
            tags: ['ransomware', 'worm', 'encryption', 'apt']
        }
    };
    /**
     * Correlates threat intelligence data from multiple sources
     */
    async correlate(threatData) {
        const startTime = Date.now();
        try {
            // 1. Normalize and deduplicate sources
            const normalizedSources = this.normalizeSources(threatData.sources);
            const duplicateRemoved = normalizedSources.length !== threatData.sources.length;
            // 2. Extract and normalize threat tags
            const threatTags = this.normalizeThreatTags(threatData.threatTags);
            // 3. Determine malware family
            const malwareFamily = this.identifyMalwareFamily(threatData);
            // 4. Extract IOCs (Indicators of Compromise)
            const iocs = this.extractIOCs(threatData);
            // 5. Identify potential threat actors
            const threatActors = this.identifyThreatActors(malwareFamily, threatTags);
            // 6. Aggregate detection counts
            const { totalDetections, totalEngines } = this.aggregateDetections(normalizedSources);
            // 7. Determine timeline
            const { firstSeen, lastSeen } = this.determineTimeline(threatData);
            const correlationTime = Date.now() - startTime;
            logger_1.logger.debug('Threat correlation completed', {
                correlation_time_ms: correlationTime,
                sources_processed: normalizedSources.length,
                duplicates_removed: duplicateRemoved,
                malware_family: malwareFamily
            });
            return {
                malwareFamily,
                threatTags,
                totalDetections,
                totalEngines,
                firstSeen,
                lastSeen,
                normalizedSources,
                duplicateRemoved,
                threatActors,
                iocs
            };
        }
        catch (error) {
            logger_1.logger.error('Threat correlation failed:', { error: error.message });
            throw error;
        }
    }
    /**
     * Normalizes sources and removes duplicates
     */
    normalizeSources(sources) {
        const normalized = [];
        const seen = new Set();
        for (const source of sources) {
            const key = `${source.name}:${source.success ? 'success' : 'failed'}`;
            if (!seen.has(key)) {
                seen.add(key);
                // Normalize source data
                const normalizedSource = {
                    ...source,
                    data: this.normalizeSourceData(source.data, source.name)
                };
                normalized.push(normalizedSource);
            }
        }
        return normalized;
    }
    /**
     * Normalizes source data structure
     */
    normalizeSourceData(data, sourceName) {
        if (!data)
            return data;
        const normalized = {};
        // Normalize detections
        if (data.detections) {
            normalized.detections = {
                malicious: parseInt(data.detections.malicious) || 0,
                total: parseInt(data.detections.total) || 0,
                suspicious: parseInt(data.detections.suspicious) || 0,
                undetected: parseInt(data.detections.undetected) || 0
            };
        }
        // Normalize timestamps
        if (data.first_seen) {
            normalized.first_seen = this.normalizeTimestamp(data.first_seen);
        }
        if (data.last_seen) {
            normalized.last_seen = this.normalizeTimestamp(data.last_seen);
        }
        // Normalize threat tags
        if (data?.threat_tags) {
            normalized.threat_tags = Array.isArray(data.threat_tags)
                ? data.threat_tags.map((tag) => tag.toLowerCase().trim())
                : [data.threat_tags.toLowerCase().trim()];
        }
        // Normalize malware family
        if (data.malware_family || data.malwareFamily) {
            normalized.malware_family = this.normalizeMalwareFamilyName(data.malware_family || data.malwareFamily);
        }
        // Copy other fields
        normalized.reputation_score = parseFloat(data.reputation_score) || 0;
        normalized.confidence = parseFloat(data.confidence) || 0;
        return normalized;
    }
    /**
     * Normalizes timestamp to ISO format
     */
    normalizeTimestamp(timestamp) {
        try {
            const date = new Date(timestamp);
            return date.toISOString();
        }
        catch {
            return new Date().toISOString();
        }
    }
    /**
     * Normalizes malware family name
     */
    normalizeMalwareFamilyName(familyName) {
        if (!familyName)
            return '';
        // Convert to lowercase and trim
        const normalized = familyName.toLowerCase().trim();
        // Check against known families with aliases
        for (const [canonicalName, family] of Object.entries(this.THREAT_FAMILIES)) {
            if (family.aliases.some(alias => alias.toLowerCase() === normalized)) {
                return canonicalName;
            }
        }
        return normalized;
    }
    /**
     * Normalizes and deduplicates threat tags
     */
    normalizeThreatTags(tags) {
        if (!tags)
            return [];
        const normalized = tags
            .map(tag => tag.toLowerCase().trim())
            .filter(tag => tag.length > 0)
            .map(tag => this.normalizeTagName(tag));
        // Remove duplicates
        return [...new Set(normalized)];
    }
    /**
     * Normalizes individual tag names
     */
    normalizeTagName(tag) {
        const tagMappings = {
            'trojan': 'trojan',
            'trojans': 'trojan',
            'malware': 'malware',
            'info-stealer': 'infostealer',
            'infostealer': 'infostealer',
            'credential theft': 'credential theft',
            'banking trojan': 'banking trojan',
            'ransomware': 'ransomware',
            'phishing': 'phishing',
            'apt': 'apt',
            'advanced persistent threat': 'apt'
        };
        return tagMappings[tag] || tag;
    }
    /**
     * Identifies malware family from threat data
     */
    identifyMalwareFamily(threatData) {
        // Check existing malware family data
        if (threatData.malwareFamily) {
            return threatData.malwareFamily;
        }
        // Try to identify from threat tags
        for (const tag of threatData.threatTags) {
            const normalizedTag = tag.toLowerCase();
            for (const [familyName, family] of Object.entries(this.THREAT_FAMILIES)) {
                if (family.aliases.some(alias => alias.toLowerCase() === normalizedTag) ||
                    family.tags.some(familyTag => familyTag === normalizedTag)) {
                    return familyName;
                }
            }
        }
        // Try to identify from detection patterns
        if (threatData.totalDetections > 10 && threatData.totalEngines > 50) {
            // High detection ratio suggests known malware
            return 'Unknown High-Detection Malware';
        }
        return undefined;
    }
    /**
     * Extracts IOCs from threat data
     */
    extractIOCs(threatData) {
        const iocs = [];
        // Extract from source data
        threatData.sources.forEach(source => {
            if (source.data?.iocs) {
                iocs.push(...(Array.isArray(source.data.iocs) ? source.data.iocs : [source.data.iocs]));
            }
            if (source.data?.domains) {
                iocs.push(...(Array.isArray(source.data.domains) ? source.data.domains : [source.data.domains]));
            }
            if (source.data?.ips) {
                iocs.push(...(Array.isArray(source.data.ips) ? source.data.ips : [source.data.ips]));
            }
        });
        // Remove duplicates and return
        return [...new Set(iocs)];
    }
    /**
     * Identifies potential threat actors
     */
    identifyThreatActors(malwareFamily, threatTags) {
        const actors = [];
        // Identify from malware family
        if (malwareFamily) {
            const family = this.THREAT_FAMILIES[malwareFamily];
            if (family) {
                actors.push(...family.threatActors);
            }
        }
        // Identify from threat tags
        if (threatTags) {
            for (const tag of threatTags) {
                if (tag.includes('apt') || tag.includes('advanced persistent')) {
                    actors.push('Unknown APT');
                }
            }
        }
        // Remove duplicates
        return [...new Set(actors)];
    }
    /**
     * Aggregates detection counts from multiple sources
     */
    aggregateDetections(sources) {
        let totalDetections = 0;
        let totalEngines = 0;
        sources.forEach(source => {
            if (source.data?.detections) {
                totalDetections = Math.max(totalDetections, source.data.detections.malicious || 0);
                totalEngines = Math.max(totalEngines, source.data.detections.total || 0);
            }
        });
        return { totalDetections, totalEngines };
    }
    /**
     * Determines the earliest and latest timestamps
     */
    determineTimeline(threatData) {
        let firstSeen;
        let lastSeen;
        // Check all sources for timestamps
        threatData.sources.forEach(source => {
            if (source.data?.first_seen) {
                if (!firstSeen || source.data.first_seen < firstSeen) {
                    firstSeen = source.data.first_seen;
                }
            }
            if (source.data?.last_seen) {
                if (!lastSeen || source.data.last_seen > lastSeen) {
                    lastSeen = source.data.last_seen;
                }
            }
        });
        return { firstSeen, lastSeen };
    }
    /**
     * Enriches malware family information
     */
    enrichMalwareFamily(familyName) {
        return this.THREAT_FAMILIES[familyName];
    }
    /**
     * Gets all known malware families
     */
    getKnownMalwareFamilies() {
        return Object.values(this.THREAT_FAMILIES);
    }
    /**
     * Health check for correlation service
     */
    async healthCheck() {
        const familyCount = Object.keys(this.THREAT_FAMILIES).length;
        return {
            status: familyCount > 0 ? 'healthy' : 'unhealthy',
            families_loaded: familyCount
        };
    }
}
exports.ThreatCorrelationService = ThreatCorrelationService;
