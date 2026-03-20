import { Router } from 'express';
import { LookupPipeline } from '../services/lookupPipeline';
import { CacheService } from '../services/cacheService';
import { ThreatIntelligenceService } from '../services/threatIntelService';
import { ThreatCorrelationService } from '../services/threatCorrelationService';
import { ScoringEngine } from '../services/scoringEngine';
import { HashValidationService } from '../services/hashValidationService';
import { authenticateToken, requireRole } from '../middleware/auth';
import { logger } from '../utils/logger';

const router = Router();

// Initialize services for health checks
const lookupPipeline = new LookupPipeline();
const cacheService = new CacheService();
const threatIntelService = new ThreatIntelligenceService();
const correlationService = new ThreatCorrelationService();
const scoringEngine = new ScoringEngine();

// Comprehensive health check endpoint
router.get('/comprehensive', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const healthReport: any = {
            timestamp: new Date().toISOString(),
            status: 'healthy',
            services: {},
            performance: {},
            metrics: {}
        };

        // Check lookup pipeline
        const pipelineHealth = await lookupPipeline.healthCheck();
        healthReport.services.lookup_pipeline = pipelineHealth;

        // Check individual services
        const cacheHealth = await cacheService.healthCheck();
        healthReport.services.cache = cacheHealth;

        const threatIntelHealth = await threatIntelService.healthCheck();
        healthReport.services.threat_intelligence = threatIntelHealth;

        const correlationHealth = await correlationService.healthCheck();
        healthReport.services.correlation = correlationHealth;

        const scoringHealth = await scoringEngine.healthCheck();
        healthReport.services.scoring = scoringHealth;

        // Check validation service
        const validationHealth = {
            status: HashValidationService.validate('5d41402abc4b2a76b9719d911017c592').isValid ? 'healthy' : 'unhealthy'
        };
        healthReport.services.validation = validationHealth;

        // Get cache metrics
        const cacheStats = await cacheService.getStats();
        healthReport.metrics.cache = cacheStats;

        // Determine overall status
        const serviceStatuses = Object.values(healthReport.services);
        const unhealthyServices = serviceStatuses.filter((service: any) => service.status === 'unhealthy');
        const degradedServices = serviceStatuses.filter((service: any) => service.status === 'degraded');

        if (unhealthyServices.length > 0) {
            healthReport.status = 'unhealthy';
        } else if (degradedServices.length > 0) {
            healthReport.status = 'degraded';
        }

        res.json(healthReport);

    } catch (error: any) {
        logger.error('Comprehensive health check failed:', { error: error.message });
        res.status(500).json({
            status: 'unhealthy',
            error: 'Health check failed',
            timestamp: new Date().toISOString()
        });
    }
});

// Simple health check endpoint (no auth required)
router.get('/simple', async (req, res) => {
    try {
        const health = {
            status: 'healthy',
            timestamp: new Date().toISOString(),
            version: process.env.npm_package_version || '1.0.0',
            environment: process.env.NODE_ENV || 'development'
        };

        // Quick cache check
        const cacheHealth = await cacheService.healthCheck();
        if (cacheHealth.status !== 'healthy') {
            health.status = 'degraded';
        }

        res.json(health);

    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: 'Health check failed',
            timestamp: new Date().toISOString()
        });
    }
});

// Performance metrics endpoint (admin only)
router.get('/performance', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const metrics = {
            timestamp: new Date().toISOString(),
            cache: await cacheService.getStats(),
            cache_info: await cacheService.getCacheInfo()
        };

        res.json(metrics);

    } catch (error: any) {
        logger.error('Performance metrics failed:', { error: error.message });
        res.status(500).json({
            error: 'Failed to retrieve performance metrics',
            timestamp: new Date().toISOString()
        });
    }
});

// Service-specific health checks
router.get('/cache', async (req, res) => {
    try {
        const health = await cacheService.healthCheck();
        res.json(health);
    } catch (error: any) {
        res.status(500).json({ status: 'unhealthy', error: error.message });
    }
});

router.get('/threat-intel', async (req, res) => {
    try {
        const health = await threatIntelService.healthCheck();
        res.json(health);
    } catch (error: any) {
        res.status(500).json({ status: 'unhealthy', error: error.message });
    }
});

router.get('/correlation', async (req, res) => {
    try {
        const health = await correlationService.healthCheck();
        res.json(health);
    } catch (error: any) {
        res.status(500).json({ status: 'unhealthy', error: error.message });
    }
});

router.get('/scoring', async (req, res) => {
    try {
        const health = await scoringEngine.healthCheck();
        res.json(health);
    } catch (error: any) {
        res.status(500).json({ status: 'unhealthy', error: error.message });
    }
});

export default router;
