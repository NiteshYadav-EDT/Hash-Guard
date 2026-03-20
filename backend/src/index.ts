import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { connectRedis } from './services/cache/redisClient';
import { initDb } from './config/db';
import hashRoutes from './routes/hashRoutes';
import healthRoutes from './routes/healthRoutes';
import { globalLimiter } from './middleware/rateLimiter';
import { requestLogger } from './middleware/inputValidation';
import { errorHandler, asyncHandler, GracefulShutdown, healthCheckMiddleware } from './middleware/errorHandling';
import { productionLogger } from './utils/productionLogger';
import { healthMonitor } from './services/monitoring/healthMonitor';
import { specs, swaggerUi } from './config/swagger';
import monitoringRoutes from './routes/monitoringRoutes';
import authRoutes from './routes/authRoutes';
import seoRoutes from './routes/seoRoutes';
import redisClient from './services/cache/redisClient';

// Load environment variables
dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Initialize graceful shutdown
const gracefulShutdown = GracefulShutdown.getInstance();

// Add shutdown callbacks
gracefulShutdown.addShutdownCallback(async () => {
    productionLogger.info('Closing database connections...');
    // Database cleanup would go here
});

gracefulShutdown.addShutdownCallback(async () => {
    productionLogger.info('Closing Redis connections...');
    if (redisClient.isOpen) {
        await redisClient.quit();
    }
});

// Health check middleware (before all other middleware)
app.use(healthCheckMiddleware);

// Apply global rate limiting and logging first
app.use(globalLimiter);
app.use(requestLogger);
app.use(productionLogger.requestLogger());

// Security Middleware Implementations
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:", "https:", "https://www.virustotal.com"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            connectSrc: ["'self'", "https://www.virustotal.com"],
            frameSrc: ["'none'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            manifestSrc: ["'self'"],
            workerSrc: ["'self'"],
            upgradeInsecureRequests: []
        }
    },
    crossOriginEmbedderPolicy: false,
    hsts: process.env.NODE_ENV === 'production' ? {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true
    } : false
}));

// Additional security headers
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=(), payment=(), usb=(), magnetometer=(), gyroscope=()');
    
    if (process.env.NODE_ENV === 'production') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    }
    
    next();
});

// CORS configuration
app.use(cors({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// JSON parsing with validation
app.use(express.json({ 
    limit: process.env.MAX_PAYLOAD_SIZE ? `${process.env.MAX_PAYLOAD_SIZE}b` : '10kb',
    verify: (req: any, res: any, buf: Buffer) => {
        try {
            JSON.parse(buf.toString());
        } catch (e) {
            res.status(400).json({ error: 'Invalid JSON payload' });
            throw new Error('Invalid JSON');
        }
    }
}));

// Compression for production
if (process.env.COMPRESSION_ENABLED === 'true') {
    const compression = require('compression');
    app.use(compression());
}

// API Documentation (Swagger)
if (process.env.ENABLE_SWAGGER === 'true') {
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
        explorer: true,
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'HashGuard Sentinel API Documentation'
    }));
}

// Basic health check endpoint
app.get('/api/health', asyncHandler(async (req: Request, res: Response) => {
    const health = await healthMonitor.simpleHealthCheck();
    res.json(health);
}));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/hashes', hashRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/monitoring', monitoringRoutes);

// SEO routes (no /api prefix)
app.use('/', seoRoutes);

// Root endpoint
app.get('/', (req: Request, res: Response) => {
    res.json({
        name: 'HashGuard Sentinel API',
        version: process.env.npm_package_version || '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        status: 'operational',
        documentation: '/api-docs',
        health: '/api/health'
    });
});

// Error handling middleware (must be last)
app.use(errorHandler);
app.use(productionLogger.errorTracker());

// Track server startup
const serverStartTime = Date.now();

// Start server
const server = app.listen(port, async () => {
    const startupTime = Date.now() - serverStartTime;
    
    try {
        // Initialize services
        await connectRedis();
        await initDb();
        
        productionLogger.info('Server started successfully', {
            port,
            environment: process.env.NODE_ENV || 'development',
            startupTime: `${startupTime}ms`,
            nodeVersion: process.version,
            memory: process.memoryUsage()
        });
        
        // Track business metrics
        productionLogger.logBusinessMetric('server_startup', 1, {
            port,
            environment: process.env.NODE_ENV
        });
        
    } catch (error: any) {
        productionLogger.error('Failed to start server', {
            error: error.message,
            stack: error.stack
        });
        
        process.exit(1);
    }
});

// Handle server errors
server.on('error', (error: any) => {
    if (error.syscall !== 'listen') {
        throw error;
    }
    
    const bind = typeof port === 'string' ? 'Pipe ' + port : 'Port ' + port;
    
    switch (error.code) {
        case 'EACCES':
            productionLogger.error(`${bind} requires elevated privileges`);
            process.exit(1);
            break;
        case 'EADDRINUSE':
            productionLogger.error(`${bind} is already in use`);
            process.exit(1);
            break;
        default:
            throw error;
    }
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: any, promise) => {
    productionLogger.error('Unhandled Promise Rejection', {
        reason: reason?.toString() || 'Unknown reason',
        promise: promise.toString()
    });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    productionLogger.error('Uncaught Exception', {
        error: error.message,
        stack: error.stack
    });
    
    // Graceful shutdown on uncaught exception
    gracefulShutdown.shutdown('uncaughtException');
});

export default app;
