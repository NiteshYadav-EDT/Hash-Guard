"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.healthCheckMiddleware = exports.GracefulShutdown = exports.RetryHandler = exports.CircuitBreaker = exports.asyncHandler = exports.errorHandler = exports.BusinessError = exports.DatabaseError = exports.ExternalServiceError = exports.RateLimitError = exports.NotFoundError = exports.AuthorizationError = exports.AuthenticationError = exports.ValidationError = exports.AppError = exports.ErrorType = void 0;
const productionLogger_1 = require("../utils/productionLogger");
var ErrorType;
(function (ErrorType) {
    ErrorType["VALIDATION_ERROR"] = "ValidationError";
    ErrorType["AUTHENTICATION_ERROR"] = "AuthenticationError";
    ErrorType["AUTHORIZATION_ERROR"] = "AuthorizationError";
    ErrorType["NOT_FOUND_ERROR"] = "NotFoundError";
    ErrorType["RATE_LIMIT_ERROR"] = "RateLimitError";
    ErrorType["EXTERNAL_SERVICE_ERROR"] = "ExternalServiceError";
    ErrorType["DATABASE_ERROR"] = "DatabaseError";
    ErrorType["INTERNAL_ERROR"] = "InternalError";
    ErrorType["BUSINESS_ERROR"] = "BusinessError";
})(ErrorType || (exports.ErrorType = ErrorType = {}));
class AppError extends Error {
    type;
    statusCode;
    isOperational;
    context;
    constructor(type, message, statusCode = 500, isOperational = true, context) {
        super(message);
        this.type = type;
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        this.context = context;
        // Ensure proper stack trace
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
// Specific error classes
class ValidationError extends AppError {
    constructor(message, context) {
        super(ErrorType.VALIDATION_ERROR, message, 400, true, context);
    }
}
exports.ValidationError = ValidationError;
class AuthenticationError extends AppError {
    constructor(message = 'Authentication failed') {
        super(ErrorType.AUTHENTICATION_ERROR, message, 401);
    }
}
exports.AuthenticationError = AuthenticationError;
class AuthorizationError extends AppError {
    constructor(message = 'Insufficient permissions') {
        super(ErrorType.AUTHORIZATION_ERROR, message, 403);
    }
}
exports.AuthorizationError = AuthorizationError;
class NotFoundError extends AppError {
    constructor(resource = 'Resource') {
        super(ErrorType.NOT_FOUND_ERROR, `${resource} not found`, 404);
    }
}
exports.NotFoundError = NotFoundError;
class RateLimitError extends AppError {
    constructor(message = 'Rate limit exceeded') {
        super(ErrorType.RATE_LIMIT_ERROR, message, 429);
    }
}
exports.RateLimitError = RateLimitError;
class ExternalServiceError extends AppError {
    constructor(service, message) {
        super(ErrorType.EXTERNAL_SERVICE_ERROR, `${service} error: ${message}`, 502);
    }
}
exports.ExternalServiceError = ExternalServiceError;
class DatabaseError extends AppError {
    constructor(message, context) {
        super(ErrorType.DATABASE_ERROR, `Database error: ${message}`, 500, true, context);
    }
}
exports.DatabaseError = DatabaseError;
class BusinessError extends AppError {
    constructor(message, statusCode = 422) {
        super(ErrorType.BUSINESS_ERROR, message, statusCode);
    }
}
exports.BusinessError = BusinessError;
// Error handler middleware
const errorHandler = (error, req, res, next) => {
    const requestId = req.requestId;
    let appError;
    // Convert regular errors to AppError
    if (!(error instanceof AppError)) {
        appError = new AppError(ErrorType.INTERNAL_ERROR, process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message, 500, false, { stack: error.stack });
    }
    else {
        appError = error;
    }
    // Log the error
    productionLogger_1.productionLogger.error('Request error', {
        requestId,
        error: {
            type: appError.type,
            message: appError.message,
            stack: appError.stack,
            context: appError.context
        },
        method: req.method,
        url: req.url,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        userId: req.user?.id
    });
    // Track error analytics
    productionLogger_1.productionLogger.trackAnalyticsEvent('error_occurred', {
        error_type: appError.type,
        status_code: appError.statusCode,
        endpoint: `${req.method} ${req.url}`,
        user_id: req.user?.id
    }, {
        requestId,
        userId: req.user?.id,
        ip: req.ip
    });
    // Prepare error response
    const errorResponse = {
        error: {
            type: appError.type,
            message: appError.message,
            requestId
        }
    };
    // Add context in development
    if (process.env.NODE_ENV !== 'production') {
        errorResponse.error.context = appError.context;
        errorResponse.error.stack = appError.stack;
    }
    // Add retry information for certain errors
    if (appError.type === ErrorType.RATE_LIMIT_ERROR) {
        errorResponse.error.retryAfter = 60; // seconds
    }
    res.status(appError.statusCode).json(errorResponse);
};
exports.errorHandler = errorHandler;
// Async error wrapper
const asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};
exports.asyncHandler = asyncHandler;
// Circuit breaker for external services
class CircuitBreaker {
    threshold;
    timeout;
    service;
    failures = 0;
    lastFailureTime = 0;
    state = 'CLOSED';
    constructor(threshold = 5, timeout = 60000, // 1 minute
    service) {
        this.threshold = threshold;
        this.timeout = timeout;
        this.service = service;
    }
    async execute(operation) {
        if (this.state === 'OPEN') {
            if (Date.now() - this.lastFailureTime > this.timeout) {
                this.state = 'HALF_OPEN';
            }
            else {
                throw new ExternalServiceError(this.service, 'Circuit breaker is OPEN');
            }
        }
        try {
            const result = await operation();
            if (this.state === 'HALF_OPEN') {
                this.state = 'CLOSED';
                this.failures = 0;
            }
            return result;
        }
        catch (error) {
            this.failures++;
            this.lastFailureTime = Date.now();
            if (this.failures >= this.threshold) {
                this.state = 'OPEN';
                productionLogger_1.productionLogger.logSecurityEvent('circuit_breaker_opened', {
                    service: this.service,
                    failures: this.failures,
                    threshold: this.threshold
                });
            }
            throw error;
        }
    }
    getState() {
        return this.state;
    }
    getFailures() {
        return this.failures;
    }
}
exports.CircuitBreaker = CircuitBreaker;
// Retry mechanism with exponential backoff
class RetryHandler {
    static async execute(operation, maxRetries = 3, baseDelay = 1000, maxDelay = 10000) {
        let lastError;
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                return await operation();
            }
            catch (error) {
                lastError = error;
                if (attempt === maxRetries) {
                    break;
                }
                // Calculate delay with exponential backoff
                const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
                productionLogger_1.productionLogger.warn(`Retry attempt ${attempt + 1}/${maxRetries}`, {
                    error: error.message,
                    delay
                });
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
        throw lastError;
    }
}
exports.RetryHandler = RetryHandler;
// Graceful shutdown handler
class GracefulShutdown {
    static instance;
    isShuttingDown = false;
    shutdownCallbacks = [];
    constructor() {
        this.setupSignalHandlers();
    }
    static getInstance() {
        if (!GracefulShutdown.instance) {
            GracefulShutdown.instance = new GracefulShutdown();
        }
        return GracefulShutdown.instance;
    }
    setupSignalHandlers() {
        process.on('SIGTERM', () => this.shutdown('SIGTERM'));
        process.on('SIGINT', () => this.shutdown('SIGINT'));
        process.on('SIGUSR2', () => this.shutdown('SIGUSR2')); // nodemon restart
    }
    addShutdownCallback(callback) {
        this.shutdownCallbacks.push(callback);
    }
    async shutdown(signal) {
        if (this.isShuttingDown) {
            productionLogger_1.productionLogger.warn('Shutdown already in progress');
            return;
        }
        this.isShuttingDown = true;
        productionLogger_1.productionLogger.info(`Graceful shutdown initiated by ${signal}`, {
            signal,
            callbacksCount: this.shutdownCallbacks.length
        });
        // Execute all shutdown callbacks
        for (const callback of this.shutdownCallbacks) {
            try {
                await callback();
            }
            catch (error) {
                productionLogger_1.productionLogger.error('Error during shutdown callback', {
                    error: error.message
                });
            }
        }
        productionLogger_1.productionLogger.info('Graceful shutdown completed');
        process.exit(0);
    }
    isShutting() {
        return this.isShuttingDown;
    }
}
exports.GracefulShutdown = GracefulShutdown;
// Health check middleware
const healthCheckMiddleware = (req, res, next) => {
    const shutdown = GracefulShutdown.getInstance();
    if (shutdown.isShutting()) {
        res.status(503).json({
            error: 'Service is shutting down',
            status: 'shutting_down'
        });
        return;
    }
    next();
};
exports.healthCheckMiddleware = healthCheckMiddleware;
