"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const healthMonitor_1 = require("../services/monitoring/healthMonitor");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Simple health check for load balancers (no auth required)
router.get('/health', async (req, res) => {
    try {
        const health = await healthMonitor_1.healthMonitor.simpleHealthCheck();
        res.status(200).json(health);
    }
    catch (error) {
        res.status(503).json({
            status: 'error',
            timestamp: new Date().toISOString()
        });
    }
});
// Comprehensive health check (requires authentication)
router.get('/health/detailed', auth_1.authenticateToken, async (req, res) => {
    try {
        const health = await healthMonitor_1.healthMonitor.comprehensiveHealthCheck();
        // Set appropriate status code based on health
        let statusCode = 200;
        if (health.status === 'degraded')
            statusCode = 200;
        if (health.status === 'unhealthy')
            statusCode = 503;
        res.status(statusCode).json(health);
    }
    catch (error) {
        res.status(500).json({
            status: 'error',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});
// Readiness probe for Kubernetes/container orchestration
router.get('/ready', async (req, res) => {
    try {
        const readiness = await healthMonitor_1.healthMonitor.readinessCheck();
        if (readiness.ready) {
            res.status(200).json(readiness);
        }
        else {
            res.status(503).json(readiness);
        }
    }
    catch (error) {
        res.status(503).json({
            ready: false,
            timestamp: new Date().toISOString()
        });
    }
});
// Liveness probe for Kubernetes/container orchestration
router.get('/live', async (req, res) => {
    try {
        const liveness = await healthMonitor_1.healthMonitor.livenessCheck();
        res.status(200).json(liveness);
    }
    catch (error) {
        res.status(503).json({
            alive: false,
            timestamp: new Date().toISOString()
        });
    }
});
// Metrics endpoint for monitoring systems (admin only)
router.get('/metrics', auth_1.authenticateToken, (0, auth_1.requireRole)('admin'), async (req, res) => {
    try {
        const metrics = healthMonitor_1.healthMonitor.getSystemMetrics();
        res.set('Content-Type', 'application/json');
        res.status(200).json(metrics);
    }
    catch (error) {
        res.status(500).json({
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});
// Prometheus-style metrics endpoint
router.get('/metrics/prometheus', auth_1.authenticateToken, (0, auth_1.requireRole)('admin'), async (req, res) => {
    try {
        const metrics = healthMonitor_1.healthMonitor.getSystemMetrics();
        // Convert to Prometheus format
        const prometheusMetrics = [
            `# HELP hashguard_uptime_seconds Total uptime in seconds`,
            `# TYPE hashguard_uptime_seconds counter`,
            `hashguard_uptime_seconds ${metrics.uptime / 1000}`,
            '',
            `# HELP hashguard_memory_bytes Memory usage in bytes`,
            `# TYPE hashguard_memory_bytes gauge`,
            `hashguard_memory_bytes{type="used"} ${metrics.memory.used}`,
            `hashguard_memory_bytes{type="total"} ${metrics.memory.total}`,
            '',
            `# HELP hashguard_requests_total Total number of requests`,
            `# TYPE hashguard_requests_total counter`,
            `hashguard_requests_total ${metrics.requests.total}`,
            '',
            `# HELP hashguard_errors_total Total number of errors`,
            `# TYPE hashguard_errors_total counter`,
            `hashguard_errors_total ${metrics.requests.errors}`,
            '',
            `# HELP hashguard_requests_per_minute Requests per minute`,
            `# TYPE hashguard_requests_per_minute gauge`,
            `hashguard_requests_per_minute ${metrics.requests.rate}`,
            ''
        ].join('\n');
        res.set('Content-Type', 'text/plain');
        res.status(200).send(prometheusMetrics);
    }
    catch (error) {
        res.status(500).send(`# Error generating metrics: ${error.message}`);
    }
});
exports.default = router;
