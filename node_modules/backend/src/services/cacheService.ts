import redisClient from './cache/redisClient';
import { logger } from '../utils/logger';
import { productionLogger } from '../utils/productionLogger';

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  prefix?: string;
}

export interface CacheMetrics {
  hits: number;
  misses: number;
  sets: number;
  deletes: number;
  errors: number;
}

export class CacheService {
  private readonly DEFAULT_TTL = 4 * 60 * 60; // 4 hours default
  private readonly KEY_PREFIX = 'hashguard';
  private metrics: CacheMetrics = {
    hits: 0,
    misses: 0,
    sets: 0,
    deletes: 0,
    errors: 0
  };

  /**
   * Gets a value from cache
   */
  async get(key: string): Promise<any> {
    const cacheKey = this.buildKey(key);
    const startTime = Date.now();

    try {
      if (!redisClient.isOpen) {
        logger.warn('Redis client not available for cache get');
        this.metrics.errors++;
        return null;
      }

      const cached = await redisClient.get(cacheKey);
      const readTime = Date.now() - startTime;

      if (cached) {
        this.metrics.hits++;
        productionLogger.logBusinessMetric('cache_hit', 1, {
          key_type: this.getKeyType(key),
          read_time_ms: readTime
        });
        
        try {
          return JSON.parse(cached);
        } catch (parseError: any) {
          logger.warn('Failed to parse cached value:', { 
            key: cacheKey, 
            error: parseError.message 
          });
          this.metrics.errors++;
          return null;
        }
      } else {
        this.metrics.misses++;
        productionLogger.logBusinessMetric('cache_miss', 1, {
          key_type: this.getKeyType(key),
          read_time_ms: readTime
        });
        return null;
      }
    } catch (error: any) {
      this.metrics.errors++;
      logger.error('Cache get error:', { 
        key: cacheKey, 
        error: error.message 
      });
      return null;
    }
  }

  /**
   * Sets a value in cache with optional TTL
   */
  async set(key: string, value: any, options: CacheOptions = {}): Promise<boolean> {
    const cacheKey = this.buildKey(key);
    const startTime = Date.now();
    const ttl = options.ttl || this.DEFAULT_TTL;

    try {
      if (!redisClient.isOpen) {
        logger.warn('Redis client not available for cache set');
        this.metrics.errors++;
        return false;
      }

      const serializedValue = JSON.stringify(value);
      await redisClient.setEx(cacheKey, ttl, serializedValue);
      
      const writeTime = Date.now() - startTime;
      this.metrics.sets++;
      
      productionLogger.logBusinessMetric('cache_set', 1, {
        key_type: this.getKeyType(key),
        ttl,
        write_time_ms: writeTime,
        value_size_bytes: serializedValue.length
      });

      return true;
    } catch (error: any) {
      this.metrics.errors++;
      logger.error('Cache set error:', { 
        key: cacheKey, 
        error: error.message 
      });
      return false;
    }
  }

  /**
   * Deletes a value from cache
   */
  async delete(key: string): Promise<boolean> {
    const cacheKey = this.buildKey(key);
    const startTime = Date.now();

    try {
      if (!redisClient.isOpen) {
        logger.warn('Redis client not available for cache delete');
        this.metrics.errors++;
        return false;
      }

      await redisClient.del(cacheKey);
      const deleteTime = Date.now() - startTime;
      this.metrics.deletes++;
      
      productionLogger.logBusinessMetric('cache_delete', 1, {
        key_type: this.getKeyType(key),
        delete_time_ms: deleteTime
      });

      return true;
    } catch (error: any) {
      this.metrics.errors++;
      logger.error('Cache delete error:', { 
        key: cacheKey, 
        error: error.message 
      });
      return false;
    }
  }

  /**
   * Clears all cache entries with a specific pattern
   */
  async clearPattern(pattern: string): Promise<number> {
    const fullPattern = this.buildKey(pattern);
    const startTime = Date.now();

    try {
      if (!redisClient.isOpen) {
        logger.warn('Redis client not available for cache clear');
        this.metrics.errors++;
        return 0;
      }

      const keys = await redisClient.keys(fullPattern);
      
      if (keys.length === 0) {
        return 0;
      }

      await redisClient.del(keys);
      const clearTime = Date.now() - startTime;
      
      productionLogger.logBusinessMetric('cache_clear_pattern', keys.length, {
        pattern,
        clear_time_ms: clearTime
      });

      return keys.length;
    } catch (error: any) {
      this.metrics.errors++;
      logger.error('Cache clear pattern error:', { 
        pattern, 
        error: error.message 
      });
      return 0;
    }
  }

  /**
   * Gets cache statistics
   */
  async getStats(): Promise<{
    metrics: CacheMetrics;
    hitRate: number;
    errorRate: number;
  }> {
    const total = this.metrics.hits + this.metrics.misses;
    const hitRate = total > 0 ? (this.metrics.hits / total) * 100 : 0;
    const errorRate = total > 0 ? (this.metrics.errors / total) * 100 : 0;

    return {
      metrics: { ...this.metrics },
      hitRate: Math.round(hitRate * 100) / 100, // Round to 2 decimal places
      errorRate: Math.round(errorRate * 100) / 100
    };
  }

  /**
   * Resets cache metrics
   */
  resetMetrics(): void {
    this.metrics = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      errors: 0
    };
  }

  /**
   * Builds a cache key with prefix
   */
  private buildKey(key: string): string {
    return `${this.KEY_PREFIX}:${key}`;
  }

  /**
   * Determines the type of key for metrics
   */
  private getKeyType(key: string): string {
    if (key.includes('hash:')) return 'hash_lookup';
    if (key.includes('user:')) return 'user_data';
    if (key.includes('session:')) return 'session';
    if (key.includes('threat:')) return 'threat_intel';
    return 'unknown';
  }

  /**
   * Sets TTL based on threat classification
   */
  setTTLByClassification(classification: string): number {
    switch (classification) {
      case 'Critical Malware':
      case 'Malicious':
        return 24 * 60 * 60; // 24 hours
      case 'Suspicious':
        return 12 * 60 * 60; // 12 hours
      case 'Clean':
        return 6 * 60 * 60; // 6 hours
      default:
        return this.DEFAULT_TTL;
    }
  }

  /**
   * Warms up cache with common hashes
   */
  async warmupCache(commonHashes: string[]): Promise<{
    successful: number;
    failed: number;
    total_time_ms: number;
  }> {
    const startTime = Date.now();
    let successful = 0;
    let failed = 0;

    logger.info(`Starting cache warmup for ${commonHashes.length} hashes`);

    // Process in batches to avoid overwhelming the system
    const batchSize = 10;
    for (let i = 0; i < commonHashes.length; i += batchSize) {
      const batch = commonHashes.slice(i, i + batchSize);
      
      const promises = batch.map(async (hash) => {
        try {
          // This would trigger a lookup that gets cached
          // Implementation depends on your lookup pipeline
          // For now, we'll just set a placeholder value
          await this.set(`hash:${hash}`, {
            hash,
            threat_score: 0,
            classification: 'Clean',
            cached: true,
            warmup: true
          }, { ttl: this.DEFAULT_TTL });
          
          successful++;
        } catch (error: any) {
          failed++;
          logger.warn('Failed to warmup cache for hash:', {
            hash: hash.substring(0, 10) + '...',
            error: error.message
          });
        }
      });

      await Promise.all(promises);
      
      // Small delay between batches
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const totalTime = Date.now() - startTime;
    
    productionLogger.logBusinessMetric('cache_warmup', 1, {
      total_hashes: commonHashes.length,
      successful,
      failed,
      total_time_ms: totalTime
    });

    logger.info('Cache warmup completed', {
      total_hashes: commonHashes.length,
      successful,
      failed,
      total_time_ms: totalTime
    });

    return { successful, failed, total_time_ms: totalTime };
  }

  /**
   * Health check for cache service
   */
  async healthCheck(): Promise<{
    status: string;
    redis_connected: boolean;
    metrics: CacheMetrics;
    hit_rate: number;
  }> {
    const redisConnected = redisClient.isOpen;
    const stats = await this.getStats();
    
    const status = redisConnected ? 
      (stats.hitRate > 50 ? 'healthy' : 'degraded') : 
      'unhealthy';

    return {
      status,
      redis_connected: redisConnected,
      metrics: stats.metrics,
      hit_rate: stats.hitRate
    };
  }

  /**
   * Gets cache size information
   */
  async getCacheInfo(): Promise<{
    status: string;
    info?: any;
    error?: string;
  }> {
    try {
      if (!redisClient.isOpen) {
        return {
          status: 'unhealthy',
          error: 'Redis client not connected'
        };
      }

      const info = await redisClient.info();
      return {
        status: 'healthy',
        info
      };
    } catch (error: any) {
      return {
        status: 'unhealthy',
        error: error.message
      };
    }
  }
}
