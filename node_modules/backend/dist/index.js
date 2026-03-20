"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const dotenv_1 = __importDefault(require("dotenv"));
const redisClient_1 = require("./services/cache/redisClient");
const db_1 = require("./config/db");
const hashRoutes_1 = __importDefault(require("./routes/hashRoutes"));
const healthRoutes_1 = __importDefault(require("./routes/healthRoutes"));
const rateLimiter_1 = require("./middleware/rateLimiter");
const inputValidation_1 = require("./middleware/inputValidation");
const errorHandling_1 = require("./middleware/errorHandling");
const productionLogger_1 = require("./utils/productionLogger");
const healthMonitor_1 = require("./services/monitoring/healthMonitor");
const swagger_1 = require("./config/swagger");
const monitoringRoutes_1 = __importDefault(require("./routes/monitoringRoutes"));
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const seoRoutes_1 = __importDefault(require("./routes/seoRoutes"));
const redisClient_2 = __importDefault(require("./services/cache/redisClient"));
// Load environment variables
dotenv_1.default.config();
const app = (0, express_1.default)();
const port = process.env.PORT || 5000;
// Initialize graceful shutdown
const gracefulShutdown = errorHandling_1.GracefulShutdown.getInstance();
// Add shutdown callbacks
gracefulShutdown.addShutdownCallback(async () => {
    productionLogger_1.productionLogger.info('Closing database connections...');
    // Database cleanup would go here
});
gracefulShutdown.addShutdownCallback(async () => {
    productionLogger_1.productionLogger.info('Closing Redis connections...');
    if (redisClient_2.default.isOpen) {
        await redisClient_2.default.quit();
    }
});
// Health check middleware (before all other middleware)
app.use(errorHandling_1.healthCheckMiddleware);
// Apply global rate limiting and logging first
app.use(rateLimiter_1.globalLimiter);
app.use(inputValidation_1.requestLogger);
app.use(productionLogger_1.productionLogger.requestLogger());
// Security Middleware Implementations
app.use((0, helmet_1.default)({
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
app.use((0, cors_1.default)({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
// JSON parsing with validation
app.use(express_1.default.json({
    limit: process.env.MAX_PAYLOAD_SIZE ? `${process.env.MAX_PAYLOAD_SIZE}b` : '10kb',
    verify: (req, res, buf) => {
        try {
            JSON.parse(buf.toString());
        }
        catch (e) {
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
    app.use('/api-docs', swagger_1.swaggerUi.serve, swagger_1.swaggerUi.setup(swagger_1.specs, {
        explorer: true,
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'HashGuard Sentinel API Documentation'
    }));
}
// Basic health check endpoint
app.get('/api/health', (0, errorHandling_1.asyncHandler)(async (req, res) => {
    const health = await healthMonitor_1.healthMonitor.simpleHealthCheck();
    res.json(health);
}));
// API Routes
app.use('/api/auth', authRoutes_1.default);
app.use('/api/hashes', hashRoutes_1.default);
app.use('/api/health', healthRoutes_1.default);
app.use('/api/monitoring', monitoringRoutes_1.default);
// SEO routes (no /api prefix)
app.use('/', seoRoutes_1.default);
// Root endpoint
app.get('/', (req, res) => {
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
app.use(errorHandling_1.errorHandler);
app.use(productionLogger_1.productionLogger.errorTracker());
// Track server startup
const serverStartTime = Date.now();
// Start server
const server = app.listen(port, async () => {
    const startupTime = Date.now() - serverStartTime;
    try {
        // Initialize services
        await (0, redisClient_1.connectRedis)();
        await (0, db_1.initDb)();
        productionLogger_1.productionLogger.info('Server started successfully', {
            port,
            environment: process.env.NODE_ENV || 'development',
            startupTime: `${startupTime}ms`,
            nodeVersion: process.version,
            memory: process.memoryUsage()
        });
        // Track business metrics
        productionLogger_1.productionLogger.logBusinessMetric('server_startup', 1, {
            port,
            environment: process.env.NODE_ENV
        });
    }
    catch (error) {
        productionLogger_1.productionLogger.error('Failed to start server', {
            error: error.message,
            stack: error.stack
        });
        process.exit(1);
    }
});
// Handle server errors
server.on('error', (error) => {
    if (error.syscall !== 'listen') {
        throw error;
    }
    const bind = typeof port === 'string' ? 'Pipe ' + port : 'Port ' + port;
    switch (error.code) {
        case 'EACCES':
            productionLogger_1.productionLogger.error(`${bind} requires elevated privileges`);
            process.exit(1);
            break;
        case 'EADDRINUSE':
            productionLogger_1.productionLogger.error(`${bind} is already in use`);
            process.exit(1);
            break;
        default:
            throw error;
    }
});
// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
    productionLogger_1.productionLogger.error('Unhandled Promise Rejection', {
        reason: reason?.toString() || 'Unknown reason',
        promise: promise.toString()
    });
});
// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    productionLogger_1.productionLogger.error('Uncaught Exception', {
        error: error.message,
        stack: error.stack
    });
    // Graceful shutdown on uncaught exception
    gracefulShutdown.shutdown('uncaughtException');
});
exports.default = app;
