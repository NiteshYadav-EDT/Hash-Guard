import { Request, Response, NextFunction } from 'express';
import { HashValidationService } from '../services/hashValidationService';
import { logger } from '../utils/logger';
import { productionLogger } from '../utils/productionLogger';

// SQL injection patterns
const SQL_INJECTION_PATTERNS = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/i,
    /(--|\*\/|\/\*|;|'|"|`)/,
    /(\b(OR|AND)\b\s+\d+\s*=\s*\d+)/i,
    /(\b(OR|AND)\b\s+['"]\w+['"]\s*=\s*['"]\w+['"])/i
];

// XSS patterns
const XSS_PATTERNS = [
    /<script[^>]*>.*?<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /<iframe[^>]*>/gi,
    /<object[^>]*>/gi,
    /<embed[^>]*>/gi
];

export const validateHashInput = (req: Request, res: Response, next: NextFunction) => {
    const { hash } = req.body;
    const userIp = req.ip || req.connection.remoteAddress || 'unknown';

    if (!hash) {
        productionLogger.logSecurityEvent('missing_hash_input', {
            ip: userIp,
            user_agent: req.get('User-Agent')?.substring(0, 100)
        });
        
        return res.status(400).json({ 
            error: 'Hash is required',
            error_code: 'MISSING_HASH'
        });
    }

    // Check for SQL injection attempts
    for (const pattern of SQL_INJECTION_PATTERNS) {
        if (pattern.test(hash)) {
            productionLogger.logSecurityEvent('sql_injection_attempt', {
                ip: userIp,
                hash: hash.substring(0, 10) + '...',
                user_agent: req.get('User-Agent')?.substring(0, 100)
            });
            
            return res.status(400).json({ 
                error: 'Invalid hash format',
                error_code: 'SECURITY_VIOLATION'
            });
        }
    }

    // Check for XSS attempts
    for (const pattern of XSS_PATTERNS) {
        if (pattern.test(hash)) {
            productionLogger.logSecurityEvent('xss_attempt', {
                ip: userIp,
                hash: hash.substring(0, 10) + '...',
                user_agent: req.get('User-Agent')?.substring(0, 100)
            });
            
            return res.status(400).json({ 
                error: 'Invalid hash format',
                error_code: 'SECURITY_VIOLATION'
            });
        }
    }

    // Use the new validation service
    const validation = HashValidationService.validate(hash);
    
    if (!validation.isValid) {
        productionLogger.logSecurityEvent('invalid_hash_format', {
            ip: userIp,
            hash: hash.substring(0, 10) + '...',
            error: validation.error,
            user_agent: req.get('User-Agent')?.substring(0, 100)
        });
        
        return res.status(400).json({ 
            error: validation.error || 'Invalid hash format',
            error_code: 'INVALID_HASH_FORMAT'
        });
    }

    // Sanitize input using the validation service
    req.body.hash = HashValidationService.normalize(hash);
    
    // Log successful validation for monitoring
    productionLogger.logBusinessMetric('hash_validation_success', 1, {
        hash_type: validation.hashType,
        ip: userIp
    });
    
    next();
};

export const validateAuthInput = (req: Request, res: Response, next: NextFunction) => {
    const { username, password } = req.body;
    const userIp = req.ip || req.connection.remoteAddress || 'unknown';

    if (!username || !password) {
        productionLogger.logSecurityEvent('missing_auth_credentials', {
            ip: userIp,
            username_provided: !!username,
            password_provided: !!password
        });
        
        return res.status(400).json({ 
            error: 'Username and password required',
            error_code: 'MISSING_CREDENTIALS'
        });
    }

    // Username validation
    if (typeof username !== 'string' || username.length < 3 || username.length > 50) {
        productionLogger.logSecurityEvent('invalid_username', {
            ip: userIp,
            username_length: username?.length || 0
        });
        
        return res.status(400).json({ 
            error: 'Username must be between 3 and 50 characters',
            error_code: 'INVALID_USERNAME'
        });
    }

    // Check for SQL injection in username
    for (const pattern of SQL_INJECTION_PATTERNS) {
        if (pattern.test(username)) {
            productionLogger.logSecurityEvent('sql_injection_auth_attempt', {
                ip: userIp,
                username: username.substring(0, 10) + '...'
            });
            
            return res.status(400).json({ 
                error: 'Invalid username format',
                error_code: 'SECURITY_VIOLATION'
            });
        }
    }

    // Password validation
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
        productionLogger.logSecurityEvent('invalid_password', {
            ip: userIp,
            password_length: password?.length || 0
        });
        
        return res.status(400).json({ 
            error: 'Password must be between 8 and 128 characters',
            error_code: 'INVALID_PASSWORD'
        });
    }

    next();
};

export const sanitizeQueryParams = (req: Request, res: Response, next: NextFunction) => {
    const { search, riskLevel, limit } = req.query;
    const userIp = req.ip || req.connection.remoteAddress || 'unknown';

    // Sanitize search parameter
    if (search && typeof search === 'string') {
        // Check for injection attempts
        for (const pattern of SQL_INJECTION_PATTERNS) {
            if (pattern.test(search)) {
                productionLogger.logSecurityEvent('injection_search_query', {
                    ip: userIp,
                    search: search.substring(0, 10) + '...'
                });
                
                return res.status(400).json({ 
                    error: 'Invalid search query',
                    error_code: 'SECURITY_VIOLATION'
                });
            }
        }
        
        // Limit search length
        if (search.length > 100) {
            productionLogger.logSecurityEvent('search_query_too_long', {
                ip: userIp,
                search_length: search.length
            });
            
            return res.status(400).json({ 
                error: 'Search query too long',
                error_code: 'QUERY_TOO_LONG'
            });
        }
        
        req.query.search = search.trim().substring(0, 100);
    }

    // Validate risk level
    if (riskLevel && typeof riskLevel === 'string') {
        const validRiskLevels = ['Malicious', 'Suspicious', 'Clean', 'Unknown'];
        if (!validRiskLevels.includes(riskLevel)) {
            productionLogger.logSecurityEvent('invalid_risk_level', {
                ip: userIp,
                risk_level: riskLevel
            });
            
            return res.status(400).json({ 
                error: 'Invalid risk level',
                error_code: 'INVALID_RISK_LEVEL'
            });
        }
    }

    // Validate and sanitize limit
    if (limit) {
        const parsedLimit = parseInt(limit as string);
        if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 1000) {
            productionLogger.logSecurityEvent('invalid_limit', {
                ip: userIp,
                limit: limit
            });
            
            return res.status(400).json({ 
                error: 'Limit must be between 1 and 1000',
                error_code: 'INVALID_LIMIT'
            });
        }
        req.query.limit = parsedLimit.toString();
    }

    next();
};

export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    const userAgent = req.get('User-Agent') || 'Unknown';
    const ip = req.ip || req.connection.remoteAddress || 'Unknown';

    // Log request start
    productionLogger.logBusinessMetric('request_started', 1, {
        method: req.method,
        url: req.url,
        ip,
        user_agent: userAgent.substring(0, 100)
    });

    // Log request completion
    res.on('finish', () => {
        const duration = Date.now() - start;
        
        productionLogger.logBusinessMetric('request_completed', 1, {
            method: req.method,
            url: req.url,
            ip,
            status_code: res.statusCode,
            duration_ms: duration
        });

        // Log slow requests
        if (duration > 2000) {
            productionLogger.warn('Slow request detected', {
                method: req.method,
                url: req.url,
                ip,
                duration_ms: duration,
                status_code: res.statusCode
            });
        }
    });

    next();
};
