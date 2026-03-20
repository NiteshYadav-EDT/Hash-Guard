"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.rateLimitCache = exports.sessionCache = exports.hashCache = exports.cacheManager = exports.RateLimitCache = exports.SessionCache = exports.HashCache = void 0;
const redisClient_1 = __importDefault(require("./redisClient"));
const productionLogger_1 = require("../../utils/productionLogger");
class CacheManager {
    static instance;
    memoryCache = new Map();
    defaultTTL = 3600; // 1 hour
    static getInstance() {
        if (!CacheManager.instance) {
            CacheManager.instance = new CacheManager();
        }
        return CacheManager.instance;
    }
    // Generate cache key
    generateKey(prefix, identifier) {
        return `hashguard:${prefix}:${identifier}`;
    }
    // Get from cache (Redis first, then memory fallback)
    async get(key) {
        // Try Redis first
        if (redisClient_1.default.isOpen) {
            try {
                const cached = await redisClient_1.default.get(key);
                if (cached) {
                    const parsed = JSON.parse(cached);
                    productionLogger_1.productionLogger.debug('Cache hit (Redis)', { key });
                    return parsed;
                }
            }
            catch (error) {
                productionLogger_1.productionLogger.warn('Redis cache get error', { key, error: error.message });
            }
        }
        // Fallback to memory cache
        const memoryCached = this.memoryCache.get(key);
        if (memoryCached && Date.now() < memoryCached.expiry) {
            productionLogger_1.productionLogger.debug('Cache hit (Memory)', { key });
            return memoryCached.data;
        }
        productionLogger_1.productionLogger.debug('Cache miss', { key });
        return null;
    }
    // Set cache with options
    async set(key, data, options = {}) {
        const ttl = options.ttl || this.defaultTTL;
        const expiry = Date.now() + (ttl * 1000);
        // Set in Redis
        if (redisClient_1.default.isOpen) {
            try {
                const serialized = JSON.stringify(data);
                if (options.compress && serialized.length > 1024) {
                    // Compress large values (simplified - in production use zlib)
                    await redisClient_1.default.setEx(key, ttl, serialized);
                }
                else {
                    await redisClient_1.default.setEx(key, ttl, serialized);
                }
                productionLogger_1.productionLogger.debug('Cache set (Redis)', { key, ttl });
            }
            catch (error) {
                productionLogger_1.productionLogger.warn('Redis cache set error', { key, error: error.message });
            }
        }
        // Always set in memory as fallback
        this.memoryCache.set(key, { data, expiry });
        // Clean up expired memory cache entries
        this.cleanupMemoryCache();
    }
    // Delete from cache
    async delete(key) {
        // Delete from Redis
        if (redisClient_1.default.isOpen) {
            try {
                await redisClient_1.default.del(key);
                productionLogger_1.productionLogger.debug('Cache deleted (Redis)', { key });
            }
            catch (error) {
                productionLogger_1.productionLogger.warn('Redis cache delete error', { key, error: error.message });
            }
        }
        // Delete from memory
        this.memoryCache.delete(key);
        productionLogger_1.productionLogger.debug('Cache deleted (Memory)', { key });
    }
    // Invalidate by tags
    async invalidateByTag(tag) {
        // This would require a more sophisticated implementation
        // For now, we'll log it as a placeholder
        productionLogger_1.productionLogger.info('Cache invalidation by tag', { tag });
    }
    // Cache wrapper function
    async getOrSet(key, fetcher, options = {}) {
        // Try to get from cache
        const cached = await this.get(key);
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
            productionLogger_1.productionLogger.logPerformance('cache_miss_fetch', fetchTime, {
                key,
                operation: 'getOrSet'
            });
            return {
                data,
                cached: false,
                ttl: options.ttl || this.defaultTTL,
                key
            };
        }
        catch (error) {
            productionLogger_1.productionLogger.error('Cache fetcher error', {
                key,
                error: error.message
            });
            throw error;
        }
    }
    // Memory cache cleanup
    cleanupMemoryCache() {
        const now = Date.now();
        const keysToDelete = [];
        for (const [key, value] of this.memoryCache.entries()) {
            if (now >= value.expiry) {
                keysToDelete.push(key);
            }
        }
        keysToDelete.forEach(key => this.memoryCache.delete(key));
        if (keysToDelete.length > 0) {
            productionLogger_1.productionLogger.debug('Memory cache cleanup', { deleted: keysToDelete.length });
        }
    }
    // Get cache statistics
    async getStats() {
        return {
            redis: redisClient_1.default.isOpen,
            memorySize: this.memoryCache.size,
            memoryKeys: this.memoryCache.size
        };
    }
    // Clear all cache
    async clear() {
        // Clear Redis
        if (redisClient_1.default.isOpen) {
            try {
                // Only clear HashGuard keys
                const keys = await redisClient_1.default.keys('hashguard:*');
                if (keys.length > 0) {
                    await redisClient_1.default.del(keys);
                }
                productionLogger_1.productionLogger.info('Redis cache cleared', { keysDeleted: keys.length });
            }
            catch (error) {
                productionLogger_1.productionLogger.warn('Redis cache clear error', { error: error.message });
            }
        }
        // Clear memory
        this.memoryCache.clear();
        productionLogger_1.productionLogger.info('Memory cache cleared');
    }
}
// Specialized cache for hash results
class HashCache {
    cache = CacheManager.getInstance();
    HASH_TTL = 86400; // 24 hours
    async get(hash) {
        const key = this.cache.generateKey('hash', hash);
        return await this.cache.get(key);
    }
    async set(hash, result) {
        const key = this.cache.generateKey('hash', hash);
        await this.cache.set(key, result, { ttl: this.HASH_TTL });
    }
    async invalidate(hash) {
        const key = this.cache.generateKey('hash', hash);
        await this.cache.delete(key);
    }
    async getOrSet(hash, fetcher) {
        const key = this.cache.generateKey('hash', hash);
        return await this.cache.getOrSet(key, fetcher, { ttl: this.HASH_TTL });
    }
}
exports.HashCache = HashCache;
// Specialized cache for user sessions
class SessionCache {
    cache = CacheManager.getInstance();
    SESSION_TTL = 900; // 15 minutes
    async get(sessionId) {
        const key = this.cache.generateKey('session', sessionId);
        return await this.cache.get(key);
    }
    async set(sessionId, sessionData) {
        const key = this.cache.generateKey('session', sessionId);
        await this.cache.set(key, sessionData, { ttl: this.SESSION_TTL });
    }
    async invalidate(sessionId) {
        const key = this.cache.generateKey('session', sessionId);
        await this.cache.delete(key);
    }
}
exports.SessionCache = SessionCache;
// Specialized cache for rate limiting
class RateLimitCache {
    cache = CacheManager.getInstance();
    RATE_LIMIT_TTL = 60; // 1 minute
    async increment(key, windowMs = 60000) {
        const cacheKey = this.cache.generateKey('rate_limit', key);
        // Get current count
        const current = await this.cache.get(cacheKey) || 0;
        const newCount = current + 1;
        // Set new count with TTL
        await this.cache.set(cacheKey, newCount, { ttl: Math.ceil(windowMs / 1000) });
        return newCount;
    }
    async reset(key) {
        const cacheKey = this.cache.generateKey('rate_limit', key);
        await this.cache.delete(cacheKey);
    }
}
exports.RateLimitCache = RateLimitCache;
// Export singleton instances
exports.cacheManager = CacheManager.getInstance();
exports.hashCache = new HashCache();
exports.sessionCache = new SessionCache();
exports.rateLimitCache = new RateLimitCache();
