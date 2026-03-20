"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.globalLimiter = exports.adminLimiter = exports.hashLookupLimiter = exports.authLimiter = exports.apiLimiter = void 0;
const express_rate_limit_1 = __importStar(require("express-rate-limit"));
const rate_limit_redis_1 = __importDefault(require("rate-limit-redis"));
const redisClient_1 = __importDefault(require("../services/cache/redisClient"));
// Enhanced rate limiter with IP-based restrictions
const createRateLimiter = (options) => {
    return (0, express_rate_limit_1.default)({
        windowMs: options.windowMs,
        max: options.max,
        message: { error: options.message },
        standardHeaders: true,
        legacyHeaders: false,
        skipSuccessfulRequests: options.skipSuccessfulRequests || false,
        skipFailedRequests: false,
        store: redisClient_1.default.isOpen ? new rate_limit_redis_1.default({
            sendCommand: (...args) => redisClient_1.default.sendCommand(args),
        }) : undefined,
        // Add custom key generator for better IP tracking with IPv6 support
        keyGenerator: (req) => {
            return (0, express_rate_limit_1.ipKeyGenerator)(req.ip || req.connection.remoteAddress || 'unknown');
        },
        // Add custom handler for rate limit exceeded
        handler: (req, res) => {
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
exports.apiLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per window
    message: 'Too many requests from this IP, please try again after 15 minutes.'
});
// Stricter Auth/Brute Force Rate Limiter
exports.authLimiter = createRateLimiter({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5, // Limit each IP to 5 failed auth requests per window
    message: 'Too many login attempts from this IP, please try again after an hour.'
});
// Hash lookup specific rate limiter - Very restrictive
exports.hashLookupLimiter = createRateLimiter({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 10, // Limit each IP to 10 hash lookups per minute
    message: 'Too many hash lookup requests. Please wait before making more requests.'
});
// Export/Admin endpoint rate limiter - Most restrictive
exports.adminLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 admin requests per 15 minutes
    message: 'Too many admin requests from this IP, please try again later.'
});
// Global rate limiter for all requests
exports.globalLimiter = createRateLimiter({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 200, // Limit each IP to 200 requests per minute globally
    message: 'Global rate limit exceeded. Please slow down your requests.'
});
