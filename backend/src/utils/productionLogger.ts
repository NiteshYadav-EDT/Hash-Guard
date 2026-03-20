import winston from 'winston';
import { Request, Response } from 'express';

// Enhanced logging configuration for production
interface LogContext {
    requestId?: string;
    userId?: string;
    ip?: string;
    userAgent?: string;
    method?: string;
    url?: string;
    statusCode?: number;
    responseTime?: number;
    error?: any;
    [key: string]: any;
}

interface AnalyticsEvent {
    event: string;
    timestamp: string;
    userId?: string;
    properties: { [key: string]: any };
    context: LogContext;
}

class ProductionLogger {
    public logger: winston.Logger;
    private analyticsEvents: AnalyticsEvent[] = [];
    private maxAnalyticsEvents = 10000;

    constructor() {
        // Define custom log format
        const customFormat = winston.format.combine(
            winston.format.timestamp(),
            winston.format.errors({ stack: true }),
            winston.format.json(),
            winston.format.printf(({ timestamp, level, message, ...meta }) => {
                const logEntry = {
                    timestamp,
                    level,
                    message,
                    ...meta
                };
                return JSON.stringify(logEntry);
            })
        );

        // Create logger with multiple transports
        this.logger = winston.createLogger({
            level: process.env.LOG_LEVEL || 'info',
            format: customFormat,
            defaultMeta: {
                service: 'hashguard-sentinel',
                version: process.env.npm_package_version || '1.0.0',
                environment: process.env.NODE_ENV || 'development'
            },
            transports: [
                // Console transport for development
                new winston.transports.Console({
                    format: winston.format.combine(
                        winston.format.colorize(),
                        winston.format.simple(),
                        winston.format.printf(({ timestamp, level, message, ...meta }) => {
                            return `${timestamp} [${level}]: ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`;
                        })
                    )
                }),
                
                // File transport for errors
                new winston.transports.File({
                    filename: 'logs/error.log',
                    level: 'error',
                    maxsize: 10485760, // 10MB
                    maxFiles: 5,
                    tailable: true
                }),
                
                // File transport for all logs
                new winston.transports.File({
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

    private addHttpTransport() {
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
    info(message: string, context: LogContext = {}) {
        this.logger.info(message, context);
    }

    warn(message: string, context: LogContext = {}) {
        this.logger.warn(message, context);
    }

    error(message: string, context: LogContext = {}) {
        this.logger.error(message, context);
        
        // Track error events for analytics
        this.trackAnalyticsEvent('error_occurred', {
            error_type: context.error?.name || 'unknown',
            error_message: context.error?.message || message,
            url: context.url,
            user_id: context.userId
        }, context);
    }

    debug(message: string, context: LogContext = {}) {
        this.logger.debug(message, context);
    }

    // Analytics event tracking
    trackAnalyticsEvent(event: string, properties: { [key: string]: any }, context: LogContext = {}) {
        const analyticsEvent: AnalyticsEvent = {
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
    getAnalyticsEvents(limit?: number): AnalyticsEvent[] {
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
    logSecurityEvent(event: string, details: { [key: string]: any }, context: LogContext = {}) {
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
    logPerformance(operation: string, duration: number, context: LogContext = {}) {
        const performanceData = {
            operation,
            duration,
            performance_slow: duration > 1000, // Log as warning if > 1s
            ...context
        };

        if (duration > 1000) {
            this.warn(`Slow Performance: ${operation}`, performanceData);
        } else {
            this.info(`Performance: ${operation}`, performanceData);
        }

        this.trackAnalyticsEvent('performance_metric', {
            operation,
            duration,
            slow: duration > 1000
        }, context);
    }

    // Business metrics logging
    logBusinessMetric(metric: string, value: number, context: LogContext = {}) {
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
        return (req: Request, res: Response, next: Function) => {
            const startTime = Date.now();
            const requestId = Math.random().toString(36).substring(7);
            
            // Add request ID to request object
            (req as any).requestId = requestId;

            // Log request start
            this.info('Request started', {
                requestId,
                method: req.method,
                url: req.url,
                ip: req.ip,
                userAgent: req.get('User-Agent'),
                userId: (req as any).user?.id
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
                    userId: (req as any).user?.id
                };

                if (isError) {
                    this.error('Request failed', logContext);
                } else {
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
        return (error: Error, req: Request, res: Response, next: Function) => {
            const requestId = (req as any).requestId;
            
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
                userId: (req as any).user?.id
            });

            next(error);
        };
    }
}

// Singleton instance
export const productionLogger = new ProductionLogger();

// Export the logger for backward compatibility
export const logger = productionLogger.logger;
