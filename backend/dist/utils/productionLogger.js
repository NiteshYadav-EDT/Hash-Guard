"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = exports.productionLogger = void 0;
const winston_1 = __importDefault(require("winston"));
class ProductionLogger {
    logger;
    analyticsEvents = [];
    maxAnalyticsEvents = 10000;
    constructor() {
        // Define custom log format
        const customFormat = winston_1.default.format.combine(winston_1.default.format.timestamp(), winston_1.default.format.errors({ stack: true }), winston_1.default.format.json(), winston_1.default.format.printf(({ timestamp, level, message, ...meta }) => {
            const logEntry = {
                timestamp,
                level,
                message,
                ...meta
            };
            return JSON.stringify(logEntry);
        }));
        // Create logger with multiple transports
        this.logger = winston_1.default.createLogger({
            level: process.env.LOG_LEVEL || 'info',
            format: customFormat,
            defaultMeta: {
                service: 'hashguard-sentinel',
                version: process.env.npm_package_version || '1.0.0',
                environment: process.env.NODE_ENV || 'development'
            },
            transports: [
                // Console transport for development
                new winston_1.default.transports.Console({
                    format: winston_1.default.format.combine(winston_1.default.format.colorize(), winston_1.default.format.simple(), winston_1.default.format.printf(({ timestamp, level, message, ...meta }) => {
                        return `${timestamp} [${level}]: ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`;
                    }))
                }),
                // File transport for errors
                new winston_1.default.transports.File({
                    filename: 'logs/error.log',
                    level: 'error',
                    maxsize: 10485760, // 10MB
                    maxFiles: 5,
                    tailable: true
                }),
                // File transport for all logs
                new winston_1.default.transports.File({
                    filename: 'logs/combined.log',
                    maxsize: 10485760, // 10MB
                    maxFiles: 10,
                    tailable: true
                })
            ]
        });
        // Add production-specific transports
        if (process.env.NODE_ENV === 'production') {
            // Add external logging service (e.g., LogDNA, Papertrail)
            if (process.env.LOG_SERVICE_URL) {
                this.addHttpTransport();
            }
        }
    }
    addHttpTransport() {
        // Example for HTTP logging service
        const httpTransportOptions = {
            host: process.env.LOG_SERVICE_HOST,
            port: parseInt(process.env.LOG_SERVICE_PORT || '443'),
            path: process.env.LOG_SERVICE_PATH,
            ssl: true,
            level: 'info'
        };
        // Uncomment when you have a logging service
        // this.logger.add(new winston.transports.Http(httpTransportOptions));
    }
    // Structured logging methods
    info(message, context = {}) {
        this.logger.info(message, context);
    }
    warn(message, context = {}) {
        this.logger.warn(message, context);
    }
    error(message, context = {}) {
        this.logger.error(message, context);
        // Track error events for analytics
        this.trackAnalyticsEvent('error_occurred', {
            error_type: context.error?.name || 'unknown',
            error_message: context.error?.message || message,
            url: context.url,
            user_id: context.userId
        }, context);
    }
    debug(message, context = {}) {
        this.logger.debug(message, context);
    }
    // Analytics event tracking
    trackAnalyticsEvent(event, properties, context = {}) {
        const analyticsEvent = {
            event,
            timestamp: new Date().toISOString(),
            userId: context.userId,
            properties,
            context
        };
        // Add to analytics buffer
        this.analyticsEvents.push(analyticsEvent);
        // Maintain buffer size
        if (this.analyticsEvents.length > this.maxAnalyticsEvents) {
            this.analyticsEvents.shift();
        }
        // Log the event
        this.info(`Analytics Event: ${event}`, {
            event,
            properties,
            userId: context.userId,
            ...context
        });
    }
    // Get analytics events
    getAnalyticsEvents(limit) {
        if (limit) {
            return this.analyticsEvents.slice(-limit);
        }
        return this.analyticsEvents;
    }
    // Clear analytics events
    clearAnalyticsEvents() {
        this.analyticsEvents = [];
    }
    // Security event logging
    logSecurityEvent(event, details, context = {}) {
        this.warn(`SECURITY: ${event}`, {
            security_event: true,
            ...details,
            ...context
        });
        this.trackAnalyticsEvent('security_event', {
            event_type: event,
            ...details
        }, context);
    }
    // Performance logging
    logPerformance(operation, duration, context = {}) {
        const performanceData = {
            operation,
            duration,
            performance_slow: duration > 1000, // Log as warning if > 1s
            ...context
        };
        if (duration > 1000) {
            this.warn(`Slow Performance: ${operation}`, performanceData);
        }
        else {
            this.info(`Performance: ${operation}`, performanceData);
        }
        this.trackAnalyticsEvent('performance_metric', {
            operation,
            duration,
            slow: duration > 1000
        }, context);
    }
    // Business metrics logging
    logBusinessMetric(metric, value, context = {}) {
        this.info(`Business Metric: ${metric}`, {
            metric,
            value,
            ...context
        });
        this.trackAnalyticsEvent('business_metric', {
            metric_name: metric,
            metric_value: value
        }, context);
    }
    // Request logging middleware
    requestLogger() {
        return (req, res, next) => {
            const startTime = Date.now();
            const requestId = Math.random().toString(36).substring(7);
            // Add request ID to request object
            req.requestId = requestId;
            // Log request start
            this.info('Request started', {
                requestId,
                method: req.method,
                url: req.url,
                ip: req.ip,
                userAgent: req.get('User-Agent'),
                userId: req.user?.id
            });
            // Log response when finished
            res.on('finish', () => {
                const duration = Date.now() - startTime;
                const isError = res.statusCode >= 400;
                const logContext = {
                    requestId,
                    method: req.method,
                    url: req.url,
                    statusCode: res.statusCode,
                    responseTime: duration,
                    ip: req.ip,
                    userAgent: req.get('User-Agent'),
                    userId: req.user?.id
                };
                if (isError) {
                    this.error('Request failed', logContext);
                }
                else {
                    this.info('Request completed', logContext);
                }
                // Track analytics
                this.trackAnalyticsEvent('api_request', {
                    method: req.method,
                    endpoint: req.url,
                    status_code: res.statusCode,
                    response_time: duration,
                    success: !isError
                }, logContext);
                // Track performance
                this.logPerformance(`${req.method} ${req.url}`, duration, logContext);
            });
            next();
        };
    }
    // Error tracking middleware
    errorTracker() {
        return (error, req, res, next) => {
            const requestId = req.requestId;
            this.error('Unhandled error', {
                requestId,
                error: {
                    name: error.name,
                    message: error.message,
                    stack: error.stack
                },
                method: req.method,
                url: req.url,
                ip: req.ip,
                userAgent: req.get('User-Agent'),
                userId: req.user?.id
            });
            next(error);
        };
    }
}
// Singleton instance
exports.productionLogger = new ProductionLogger();
// Export the logger for backward compatibility
exports.logger = exports.productionLogger.logger;
