import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import redisClient from '../services/cache/redisClient';
import { Request, Response } from 'express';

// Enhanced rate limiter with IP-based restrictions
const createRateLimiter = (options: {
    windowMs: number;
    max: number;
    message: string;
    skipSuccessfulRequests?: boolean;
}) => {
    return rateLimit({
        windowMs: options.windowMs,
        max: options.max,
        message: { error: options.message },
        standardHeaders: true,
        legacyHeaders: false,
        skipSuccessfulRequests: options.skipSuccessfulRequests || false,
        skipFailedRequests: false,
        store: redisClient.isOpen ? new RedisStore({
            sendCommand: (...args: string[]) => redisClient.sendCommand(args),
        }) : undefined,
        // Add custom key generator for better IP tracking with IPv6 support
        keyGenerator: (req: Request) => {
            return ipKeyGenerator(req.ip || req.connection.remoteAddress || 'unknown');
        },
        // Add custom handler for rate limit exceeded
        handler: (req: Request, res: Response) => {
            const userAgent = req.get('User-Agent') || 'Unknown';
            const ip = req.ip || req.connection.remoteAddress || 'Unknown';
            
            // Log rate limit violations
            console.warn(`Rate limit exceeded - IP: ${ip}, User-Agent: ${userAgent}, Path: ${req.path}`);
            
            res.status(429).json({
                error: options.message,
                retryAfter: Math.ceil(options.windowMs / 1000)
            });
        }
    });
};

// General API Rate Limiter - More restrictive for production
export const apiLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per window
    message: 'Too many requests from this IP, please try again after 15 minutes.'
});

// Stricter Auth/Brute Force Rate Limiter
export const authLimiter = createRateLimiter({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5, // Limit each IP to 5 failed auth requests per window
    message: 'Too many login attempts from this IP, please try again after an hour.'
});

// Hash lookup specific rate limiter - Very restrictive
export const hashLookupLimiter = createRateLimiter({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 10, // Limit each IP to 10 hash lookups per minute
    message: 'Too many hash lookup requests. Please wait before making more requests.'
});

// Export/Admin endpoint rate limiter - Most restrictive
export const adminLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 admin requests per 15 minutes
    message: 'Too many admin requests from this IP, please try again later.'
});

// Global rate limiter for all requests
export const globalLimiter = createRateLimiter({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 200, // Limit each IP to 200 requests per minute globally
    message: 'Global rate limit exceeded. Please slow down your requests.'
});
