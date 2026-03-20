import redisClient from './redisClient';
import { productionLogger } from '../../utils/productionLogger';

export interface CacheOptions {
    ttl?: number; // Time to live in seconds
    key?: string; // Custom cache key
    tags?: string[]; // Cache tags for invalidation
    compress?: boolean; // Compress large values
}

export interface CacheResult<T> {
    data: T;
    cached: boolean;
    ttl?: number;
    key: string;
}

class CacheManager {
    private static instance: CacheManager;
    private memoryCache: Map<string, { data: any; expiry: number }> = new Map();
    private defaultTTL = 3600; // 1 hour

    static getInstance(): CacheManager {
        if (!CacheManager.instance) {
            CacheManager.instance = new CacheManager();
        }
        return CacheManager.instance;
    }

    // Generate cache key
    public generateKey(prefix: string, identifier: string): string {
        return `hashguard:${prefix}:${identifier}`;
    }

    // Get from cache (Redis first, then memory fallback)
    async get<T>(key: string): Promise<T | null> {
        // Try Redis first
        if (redisClient.isOpen) {
            try {
                const cached = await redisClient.get(key);
                if (cached) {
                    const parsed = JSON.parse(cached);
                    productionLogger.debug('Cache hit (Redis)', { key });
                    return parsed;
                }
            } catch (error: any) {
                productionLogger.warn('Redis cache get error', { key, error: error.message });
            }
        }

        // Fallback to memory cache
        const memoryCached = this.memoryCache.get(key);
        if (memoryCached && Date.now() < memoryCached.expiry) {
            productionLogger.debug('Cache hit (Memory)', { key });
            return memoryCached.data;
        }

        productionLogger.debug('Cache miss', { key });
        return null;
    }

    // Set cache with options
    async set<T>(
        key: string, 
        data: T, 
        options: CacheOptions = {}
    ): Promise<void> {
        const ttl = options.ttl || this.defaultTTL;
        const expiry = Date.now() + (ttl * 1000);

        // Set in Redis
        if (redisClient.isOpen) {
            try {
                const serialized = JSON.stringify(data);
                
                if (options.compress && serialized.length > 1024) {
                    // Compress large values (simplified - in production use zlib)
                    await redisClient.setEx(key, ttl, serialized);
                } else {
                    await redisClient.setEx(key, ttl, serialized);
                }
                
                productionLogger.debug('Cache set (Redis)', { key, ttl });
            } catch (error: any) {
                productionLogger.warn('Redis cache set error', { key, error: error.message });
            }
        }

        // Always set in memory as fallback
        this.memoryCache.set(key, { data, expiry });
        
        // Clean up expired memory cache entries
        this.cleanupMemoryCache();
    }

    // Delete from cache
    async delete(key: string): Promise<void> {
        // Delete from Redis
        if (redisClient.isOpen) {
            try {
                await redisClient.del(key);
                productionLogger.debug('Cache deleted (Redis)', { key });
            } catch (error: any) {
                productionLogger.warn('Redis cache delete error', { key, error: error.message });
            }
        }

        // Delete from memory
        this.memoryCache.delete(key);
        productionLogger.debug('Cache deleted (Memory)', { key });
    }

    // Invalidate by tags
    async invalidateByTag(tag: string): Promise<void> {
        // This would require a more sophisticated implementation
        // For now, we'll log it as a placeholder
        productionLogger.info('Cache invalidation by tag', { tag });
    }

    // Cache wrapper function
    async getOrSet<T>(
        key: string,
        fetcher: () => Promise<T>,
        options: CacheOptions = {}
    ): Promise<CacheResult<T>> {
        // Try to get from cache
        const cached = await this.get<T>(key);
        
        if (cached !== null) {
            return {
                data: cached,
                cached: true,
                ttl: options.ttl || this.defaultTTL,
                key
            };
        }

        // Fetch fresh data
        const startTime = Date.now();
        try {
            const data = await fetcher();
            const fetchTime = Date.now() - startTime;

            // Set in cache
            await this.set(key, data, options);

            productionLogger.logPerformance('cache_miss_fetch', fetchTime, {
                key,
                operation: 'getOrSet'
            });

            return {
                data,
                cached: false,
                ttl: options.ttl || this.defaultTTL,
                key
            };
        } catch (error: any) {
            productionLogger.error('Cache fetcher error', {
                key,
                error: error.message
            });
            throw error;
        }
    }

    // Memory cache cleanup
    private cleanupMemoryCache(): void {
        const now = Date.now();
        const keysToDelete: string[] = [];

        for (const [key, value] of this.memoryCache.entries()) {
            if (now >= value.expiry) {
                keysToDelete.push(key);
            }
        }

        keysToDelete.forEach(key => this.memoryCache.delete(key));
        
        if (keysToDelete.length > 0) {
            productionLogger.debug('Memory cache cleanup', { deleted: keysToDelete.length });
        }
    }

    // Get cache statistics
    async getStats(): Promise<{
        redis: boolean;
        memorySize: number;
        memoryKeys: number;
    }> {
        return {
            redis: redisClient.isOpen,
            memorySize: this.memoryCache.size,
            memoryKeys: this.memoryCache.size
        };
    }

    // Clear all cache
    async clear(): Promise<void> {
        // Clear Redis
        if (redisClient.isOpen) {
            try {
                // Only clear HashGuard keys
                const keys = await redisClient.keys('hashguard:*');
                if (keys.length > 0) {
                    await redisClient.del(keys);
                }
                productionLogger.info('Redis cache cleared', { keysDeleted: keys.length });
            } catch (error: any) {
                productionLogger.warn('Redis cache clear error', { error: error.message });
            }
        }

        // Clear memory
        this.memoryCache.clear();
        productionLogger.info('Memory cache cleared');
    }
}

// Specialized cache for hash results
export class HashCache {
    private cache = CacheManager.getInstance();
    private readonly HASH_TTL = 86400; // 24 hours

    async get(hash: string): Promise<any | null> {
        const key = this.cache.generateKey('hash', hash);
        return await this.cache.get(key);
    }

    async set(hash: string, result: any): Promise<void> {
        const key = this.cache.generateKey('hash', hash);
        await this.cache.set(key, result, { ttl: this.HASH_TTL });
    }

    async invalidate(hash: string): Promise<void> {
        const key = this.cache.generateKey('hash', hash);
        await this.cache.delete(key);
    }

    async getOrSet(hash: string, fetcher: () => Promise<any>): Promise<CacheResult<any>> {
        const key = this.cache.generateKey('hash', hash);
        return await this.cache.getOrSet(key, fetcher, { ttl: this.HASH_TTL });
    }
}

// Specialized cache for user sessions
export class SessionCache {
    private cache = CacheManager.getInstance();
    private readonly SESSION_TTL = 900; // 15 minutes

    async get(sessionId: string): Promise<any | null> {
        const key = this.cache.generateKey('session', sessionId);
        return await this.cache.get(key);
    }

    async set(sessionId: string, sessionData: any): Promise<void> {
        const key = this.cache.generateKey('session', sessionId);
        await this.cache.set(key, sessionData, { ttl: this.SESSION_TTL });
    }

    async invalidate(sessionId: string): Promise<void> {
        const key = this.cache.generateKey('session', sessionId);
        await this.cache.delete(key);
    }
}

// Specialized cache for rate limiting
export class RateLimitCache {
    private cache = CacheManager.getInstance();
    private readonly RATE_LIMIT_TTL = 60; // 1 minute

    async increment(key: string, windowMs: number = 60000): Promise<number> {
        const cacheKey = this.cache.generateKey('rate_limit', key);
        
        // Get current count
        const current = await this.cache.get<number>(cacheKey) || 0;
        const newCount = current + 1;
        
        // Set new count with TTL
        await this.cache.set(cacheKey, newCount, { ttl: Math.ceil(windowMs / 1000) });
        
        return newCount;
    }

    async reset(key: string): Promise<void> {
        const cacheKey = this.cache.generateKey('rate_limit', key);
        await this.cache.delete(cacheKey);
    }
}

// Export singleton instances
export const cacheManager = CacheManager.getInstance();
export const hashCache = new HashCache();
export const sessionCache = new SessionCache();
export const rateLimitCache = new RateLimitCache();
