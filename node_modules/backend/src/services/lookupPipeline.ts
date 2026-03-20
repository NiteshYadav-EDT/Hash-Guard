import { HashValidationService } from './hashValidationService';
import { ThreatIntelligenceService } from './threatIntelService';
import { ThreatCorrelationService } from './threatCorrelationService';
import { ScoringEngine } from './scoringEngine';
import { CacheService } from './cacheService';
import { logger } from '../utils/logger';
import { productionLogger } from '../utils/productionLogger';

export interface LookupMetrics {
  startTime: number;
  cacheHit: boolean;
  cacheReadTime?: number;
  externalApiTime: number;
  correlationTime: number;
  scoringTime: number;
  cacheWriteTime?: number;
  totalTime: number;
  sourcesQueried: number;
  sourcesSuccessful: number;
}

export interface NormalizedResponse {
  hash: string;
  hash_type: 'MD5' | 'SHA1' | 'SHA256';
  threat_score: number;
  classification: 'Clean' | 'Suspicious' | 'Malicious' | 'Critical Malware';
  malware_family?: string;
  detections: {
    engines_detected: number;
    total_engines: number;
  };
  threat_tags: string[];
  sources: {
    virustotal: boolean | 'unavailable';
    malwarebazaar: boolean | 'unavailable';
    internal_db: boolean | 'unavailable';
    openphish?: boolean | 'unavailable';
  };
  first_seen?: string;
  last_seen?: string;
  lookup_time_ms: number;
  reasoning: string[];
  confidence: number;
  cached: boolean;
}

export class LookupPipeline {
  private threatIntelService: ThreatIntelligenceService;
  private correlationService: ThreatCorrelationService;
  private scoringEngine: ScoringEngine;
  private cacheService: CacheService;

  constructor() {
    this.threatIntelService = new ThreatIntelligenceService();
    this.correlationService = new ThreatCorrelationService();
    this.scoringEngine = new ScoringEngine();
    this.cacheService = new CacheService();
  }

  /**
   * Main lookup pipeline with multi-layer processing
   */
  async lookup(hash: string): Promise<NormalizedResponse> {
    const metrics: LookupMetrics = {
      startTime: Date.now(),
      cacheHit: false,
      externalApiTime: 0,
      correlationTime: 0,
      scoringTime: 0,
      totalTime: 0,
      sourcesQueried: 0,
      sourcesSuccessful: 0
    };

    try {
      // 1️⃣ Input Validation Layer
      const validation = HashValidationService.validate(hash);
      if (!validation.isValid) {
        throw new Error(validation.error || 'Invalid hash format');
      }

      const normalizedHash = HashValidationService.normalize(hash);
      const hashType = validation.hashType!;

      // 2️⃣ Cache Layer (Redis)
      const cacheStartTime = Date.now();
      const cachedResult = await this.cacheService.get(normalizedHash);
      metrics.cacheReadTime = Date.now() - cacheStartTime;

      if (cachedResult) {
        metrics.cacheHit = true;
        metrics.totalTime = Date.now() - metrics.startTime;
        
        // Log cache hit metrics
        productionLogger.logBusinessMetric('cache_hit', 1, {
          hash_type: hashType,
          lookup_time_ms: metrics.totalTime
        });

        return {
          ...cachedResult,
          cached: true,
          lookup_time_ms: metrics.totalTime
        };
      }

      // 3️⃣ External Threat Intelligence APIs (Parallel)
      const apiStartTime = Date.now();
      const threatData = await this.threatIntelService.queryAllSources(normalizedHash);
      metrics.externalApiTime = Date.now() - apiStartTime;
      metrics.sourcesQueried = threatData.sources.length;
      metrics.sourcesSuccessful = threatData.sources.filter(s => s.success).length;

      // 4️⃣ Threat Correlation Engine
      const correlationStartTime = Date.now();
      const correlatedData = await this.correlationService.correlate(threatData);
      metrics.correlationTime = Date.now() - correlationStartTime;

      // 5️⃣ Score Calculation
      const scoringStartTime = Date.now();
      const scoringResult = await this.scoringEngine.calculate(correlatedData);
      metrics.scoringTime = Date.now() - scoringStartTime;

      // 6️⃣ Response Builder
      const response = this.buildResponse(normalizedHash, hashType, scoringResult, correlatedData, metrics);

      // 7️⃣ Cache Storage (async, non-blocking)
      this.cacheResponse(normalizedHash, response).catch(err => {
        logger.warn('Failed to cache response:', { error: err.message });
      });

      // 8️⃣ Performance Monitoring
      metrics.totalTime = Date.now() - metrics.startTime;
      this.logMetrics(metrics, response);

      return response;

    } catch (error: any) {
      metrics.totalTime = Date.now() - metrics.startTime;
      productionLogger.error('Lookup pipeline failed', {
        error: error.message,
        hash: hash.substring(0, 10) + '...',
        metrics
      });
      throw error;
    }
  }

  /**
   * Builds the normalized response
   */
  private buildResponse(
    hash: string,
    hashType: 'MD5' | 'SHA1' | 'SHA256',
    scoringResult: any,
    correlatedData: any,
    metrics: LookupMetrics
  ): NormalizedResponse {
    
    const response: NormalizedResponse = {
      hash,
      hash_type: hashType,
      threat_score: scoringResult.score,
      classification: this.mapScoreToClassification(scoringResult.score),
      malware_family: correlatedData.malwareFamily,
      detections: {
        engines_detected: correlatedData.totalDetections || 0,
        total_engines: correlatedData.totalEngines || 0
      },
      threat_tags: correlatedData.threatTags || [],
      sources: this.buildSourceStatus(correlatedData.normalizedSources),
      first_seen: correlatedData.firstSeen,
      last_seen: correlatedData.lastSeen,
      lookup_time_ms: metrics.totalTime,
      reasoning: scoringResult.reasoning || [],
      confidence: scoringResult.confidence || 0,
      cached: false
    };

    return response;
  }

  /**
   * Maps numeric score to classification
   */
  private mapScoreToClassification(score: number): NormalizedResponse['classification'] {
    if (score >= 71) return 'Critical Malware';
    if (score >= 41) return 'Malicious';
    if (score >= 21) return 'Suspicious';
    return 'Clean';
  }

  /**
   * Builds source status object
   */
  private buildSourceStatus(sources: any[]): NormalizedResponse['sources'] {
    const status: NormalizedResponse['sources'] = {
      virustotal: 'unavailable' as const,
      malwarebazaar: 'unavailable' as const,
      internal_db: 'unavailable' as const,
      openphish: 'unavailable' as const
    };

    if (!sources || !Array.isArray(sources)) return status;

    sources.forEach(source => {
      if (source.success) {
        switch (source.name) {
          case 'virustotal':
            status.virustotal = true;
            break;
          case 'malwarebazaar':
            status.malwarebazaar = true;
            break;
          case 'internal_db':
            status.internal_db = true;
            break;
          case 'openphish':
            status.openphish = true;
            break;
        }
      }
    });

    return status;
  }

  /**
   * Caches the response with appropriate TTL
   */
  private async cacheResponse(hash: string, response: NormalizedResponse): Promise<void> {
    const cacheStartTime = Date.now();
    
    // Determine TTL based on threat level
    let ttl: number;
    switch (response.classification) {
      case 'Critical Malware':
      case 'Malicious':
        ttl = 24 * 60 * 60; // 24 hours
        break;
      case 'Suspicious':
        ttl = 12 * 60 * 60; // 12 hours
        break;
      case 'Clean':
        ttl = 6 * 60 * 60; // 6 hours
        break;
      default:
        ttl = 4 * 60 * 60; // 4 hours default
    }

    await this.cacheService.set(hash, response, { ttl });
    
    const cacheWriteTime = Date.now() - cacheStartTime;
    productionLogger.logBusinessMetric('cache_write', 1, {
      ttl,
      cache_write_time_ms: cacheWriteTime,
      classification: response.classification
    });
  }

  /**
   * Logs performance metrics
   */
  private logMetrics(metrics: LookupMetrics, response: NormalizedResponse): void {
    productionLogger.logBusinessMetric('hash_lookup', 1, {
      lookup_time_ms: metrics.totalTime,
      cache_hit: metrics.cacheHit,
      sources_queried: metrics.sourcesQueried,
      sources_successful: metrics.sourcesSuccessful,
      threat_score: response.threat_score,
      classification: response.classification,
      hash_type: response.hash_type
    });

    // Log performance warnings
    if (metrics.totalTime > 2000) {
      productionLogger.warn('Slow lookup detected', {
        lookup_time_ms: metrics.totalTime,
        hash: response.hash.substring(0, 10) + '...'
      });
    }

    if (metrics.sourcesSuccessful < metrics.sourcesQueried) {
      productionLogger.warn('Some external sources failed', {
        sources_queried: metrics.sourcesQueried,
        sources_successful: metrics.sourcesSuccessful
      });
    }
  }

  /**
   * Health check for the pipeline
   */
  async healthCheck(): Promise<{ status: string; services: any }> {
    const services = {
      cache: await this.cacheService.healthCheck(),
      threat_intel: await this.threatIntelService.healthCheck(),
      correlation: await this.correlationService.healthCheck(),
      scoring: await this.scoringEngine.healthCheck()
    };

    const allHealthy = Object.values(services).every(service => service.status === 'healthy');
    
    return {
      status: allHealthy ? 'healthy' : 'degraded',
      services
    };
  }
}
