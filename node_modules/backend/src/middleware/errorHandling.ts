import { Request, Response, NextFunction } from 'express';
import { productionLogger } from '../utils/productionLogger';

export enum ErrorType {
    VALIDATION_ERROR = 'ValidationError',
    AUTHENTICATION_ERROR = 'AuthenticationError',
    AUTHORIZATION_ERROR = 'AuthorizationError',
    NOT_FOUND_ERROR = 'NotFoundError',
    RATE_LIMIT_ERROR = 'RateLimitError',
    EXTERNAL_SERVICE_ERROR = 'ExternalServiceError',
    DATABASE_ERROR = 'DatabaseError',
    INTERNAL_ERROR = 'InternalError',
    BUSINESS_ERROR = 'BusinessError'
}

export class AppError extends Error {
    public readonly type: ErrorType;
    public readonly statusCode: number;
    public readonly isOperational: boolean;
    public readonly context?: any;

    constructor(
        type: ErrorType,
        message: string,
        statusCode: number = 500,
        isOperational: boolean = true,
        context?: any
    ) {
        super(message);
        
        this.type = type;
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        this.context = context;
        
        // Ensure proper stack trace
        Error.captureStackTrace(this, this.constructor);
    }
}

// Specific error classes
export class ValidationError extends AppError {
    constructor(message: string, context?: any) {
        super(ErrorType.VALIDATION_ERROR, message, 400, true, context);
    }
}

export class AuthenticationError extends AppError {
    constructor(message: string = 'Authentication failed') {
        super(ErrorType.AUTHENTICATION_ERROR, message, 401);
    }
}

export class AuthorizationError extends AppError {
    constructor(message: string = 'Insufficient permissions') {
        super(ErrorType.AUTHORIZATION_ERROR, message, 403);
    }
}

export class NotFoundError extends AppError {
    constructor(resource: string = 'Resource') {
        super(ErrorType.NOT_FOUND_ERROR, `${resource} not found`, 404);
    }
}

export class RateLimitError extends AppError {
    constructor(message: string = 'Rate limit exceeded') {
        super(ErrorType.RATE_LIMIT_ERROR, message, 429);
    }
}

export class ExternalServiceError extends AppError {
    constructor(service: string, message: string) {
        super(ErrorType.EXTERNAL_SERVICE_ERROR, `${service} error: ${message}`, 502);
    }
}

export class DatabaseError extends AppError {
    constructor(message: string, context?: any) {
        super(ErrorType.DATABASE_ERROR, `Database error: ${message}`, 500, true, context);
    }
}

export class BusinessError extends AppError {
    constructor(message: string, statusCode: number = 422) {
        super(ErrorType.BUSINESS_ERROR, message, statusCode);
    }
}

// Error handler middleware
export const errorHandler = (
    error: Error,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const requestId = (req as any).requestId;
    
    let appError: AppError;
    
    // Convert regular errors to AppError
    if (!(error instanceof AppError)) {
        appError = new AppError(
            ErrorType.INTERNAL_ERROR,
            process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message,
            500,
            false,
            { stack: error.stack }
        );
    } else {
        appError = error;
    }

    // Log the error
    productionLogger.error('Request error', {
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
        userId: (req as any).user?.id
    });

    // Track error analytics
    productionLogger.trackAnalyticsEvent('error_occurred', {
        error_type: appError.type,
        status_code: appError.statusCode,
        endpoint: `${req.method} ${req.url}`,
        user_id: (req as any).user?.id
    }, {
        requestId,
        userId: (req as any).user?.id,
        ip: req.ip
    });

    // Prepare error response
    const errorResponse: any = {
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

// Async error wrapper
export const asyncHandler = (fn: Function) => {
    return (req: Request, res: Response, next: NextFunction) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};

// Circuit breaker for external services
export class CircuitBreaker {
    private failures: number = 0;
    private lastFailureTime: number = 0;
    private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
    
    constructor(
        private readonly threshold: number = 5,
        private readonly timeout: number = 60000, // 1 minute
        private readonly service: string
    ) {}

    async execute<T>(operation: () => Promise<T>): Promise<T> {
        if (this.state === 'OPEN') {
            if (Date.now() - this.lastFailureTime > this.timeout) {
                this.state = 'HALF_OPEN';
            } else {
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
        } catch (error: any) {
            this.failures++;
            this.lastFailureTime = Date.now();
            
            if (this.failures >= this.threshold) {
                this.state = 'OPEN';
                
                productionLogger.logSecurityEvent('circuit_breaker_opened', {
                    service: this.service,
                    failures: this.failures,
                    threshold: this.threshold
                });
            }
            
            throw error;
        }
    }

    getState(): string {
        return this.state;
    }

    getFailures(): number {
        return this.failures;
    }
}

// Retry mechanism with exponential backoff
export class RetryHandler {
    static async execute<T>(
        operation: () => Promise<T>,
        maxRetries: number = 3,
        baseDelay: number = 1000,
        maxDelay: number = 10000
    ): Promise<T> {
        let lastError: Error;
        
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                return await operation();
            } catch (error: any) {
                lastError = error;
                
                if (attempt === maxRetries) {
                    break;
                }
                
                // Calculate delay with exponential backoff
                const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
                
                productionLogger.warn(`Retry attempt ${attempt + 1}/${maxRetries}`, {
                    error: error.message,
                    delay
                });
                
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
        
        throw lastError!;
    }
}

// Graceful shutdown handler
export class GracefulShutdown {
    private static instance: GracefulShutdown;
    private isShuttingDown: boolean = false;
    private shutdownCallbacks: Array<() => Promise<void>> = [];

    private constructor() {
        this.setupSignalHandlers();
    }

    static getInstance(): GracefulShutdown {
        if (!GracefulShutdown.instance) {
            GracefulShutdown.instance = new GracefulShutdown();
        }
        return GracefulShutdown.instance;
    }

    private setupSignalHandlers() {
        process.on('SIGTERM', () => this.shutdown('SIGTERM'));
        process.on('SIGINT', () => this.shutdown('SIGINT'));
        process.on('SIGUSR2', () => this.shutdown('SIGUSR2')); // nodemon restart
    }

    addShutdownCallback(callback: () => Promise<void>) {
        this.shutdownCallbacks.push(callback);
    }

    async shutdown(signal: string) {
        if (this.isShuttingDown) {
            productionLogger.warn('Shutdown already in progress');
            return;
        }

        this.isShuttingDown = true;
        
        productionLogger.info(`Graceful shutdown initiated by ${signal}`, {
            signal,
            callbacksCount: this.shutdownCallbacks.length
        });

        // Execute all shutdown callbacks
        for (const callback of this.shutdownCallbacks) {
            try {
                await callback();
            } catch (error: any) {
                productionLogger.error('Error during shutdown callback', {
                    error: error.message
                });
            }
        }

        productionLogger.info('Graceful shutdown completed');
        process.exit(0);
    }

    isShutting(): boolean {
        return this.isShuttingDown;
    }
}

// Health check middleware
export const healthCheckMiddleware = (req: Request, res: Response, next: NextFunction) => {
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
