"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.healthMonitor = void 0;
const db_1 = require("../../config/db");
const redisClient_1 = __importDefault(require("../cache/redisClient"));
class HealthMonitor {
    startTime = new Date();
    requestCount = 0;
    errorCount = 0;
    lastMinuteRequests = [];
    // Track requests for rate calculation
    trackRequest(isError = false) {
        this.requestCount++;
        if (isError)
            this.errorCount++;
        const now = Date.now();
        this.lastMinuteRequests.push(now);
        // Keep only requests from the last minute
        this.lastMinuteRequests = this.lastMinuteRequests.filter(timestamp => now - timestamp < 60000);
    }
    // Get system metrics
    getSystemMetrics() {
        const memUsage = process.memoryUsage();
        const uptime = Date.now() - this.startTime.getTime();
        return {
            uptime,
            memory: {
                used: memUsage.heapUsed,
                total: memUsage.heapTotal,
                percentage: (memUsage.heapUsed / memUsage.heapTotal) * 100
            },
            cpu: {
                usage: process.cpuUsage().user / 1000000 // Convert to seconds
            },
            requests: {
                total: this.requestCount,
                errors: this.errorCount,
                rate: this.lastMinuteRequests.length
            }
        };
    }
    // Check database health
    async checkDatabase() {
        const startTime = Date.now();
        try {
            const result = await db_1.pool.query('SELECT 1 as health_check');
            const responseTime = Date.now() - startTime;
            return {
                service: 'postgresql',
                status: 'healthy',
                responseTime,
                details: {
                    connected: true,
                    queryTime: responseTime
                }
            };
        }
        catch (error) {
            const responseTime = Date.now() - startTime;
            return {
                service: 'postgresql',
                status: 'unhealthy',
                responseTime,
                error: error.message,
                details: {
                    connected: false,
                    queryTime: responseTime
                }
            };
        }
    }
    // Check Redis health
    async checkRedis() {
        const startTime = Date.now();
        try {
            if (!redisClient_1.default.isOpen) {
                return {
                    service: 'redis',
                    status: 'degraded',
                    responseTime: 0,
                    error: 'Redis client not connected',
                    details: {
                        connected: false,
                        fallback: 'memory cache'
                    }
                };
            }
            await redisClient_1.default.ping();
            const responseTime = Date.now() - startTime;
            return {
                service: 'redis',
                status: 'healthy',
                responseTime,
                details: {
                    connected: true,
                    pingTime: responseTime
                }
            };
        }
        catch (error) {
            const responseTime = Date.now() - startTime;
            return {
                service: 'redis',
                status: 'degraded',
                responseTime,
                error: error.message,
                details: {
                    connected: false,
                    fallback: 'memory cache'
                }
            };
        }
    }
    // Check VirusTotal API health
    async checkVirusTotal() {
        const startTime = Date.now();
        try {
            const axios = require('axios');
            const apiKey = process.env.VIRUSTOTAL_API_KEY;
            if (!apiKey || apiKey === 'demo_vt_api_key') {
                return {
                    service: 'virustotal',
                    status: 'degraded',
                    responseTime: 0,
                    error: 'Using demo API key',
                    details: {
                        mode: 'demo',
                        connected: false
                    }
                };
            }
            // Test with a simple hash lookup
            const testHash = '44d88612fea0a61e666d3b9a3f6c4e2e'; // Known test hash
            await axios.get(`https://www.virustotal.com/api/v3/files/${testHash}`, {
                headers: { 'x-apikey': apiKey },
                timeout: 5000
            });
            const responseTime = Date.now() - startTime;
            return {
                service: 'virustotal',
                status: 'healthy',
                responseTime,
                details: {
                    connected: true,
                    responseTime: responseTime
                }
            };
        }
        catch (error) {
            const responseTime = Date.now() - startTime;
            return {
                service: 'virustotal',
                status: 'degraded',
                responseTime,
                error: error.message,
                details: {
                    connected: false,
                    fallback: 'mock data'
                }
            };
        }
    }
    // Comprehensive health check
    async comprehensiveHealthCheck() {
        const startTime = Date.now();
        // Run all health checks in parallel
        const [dbHealth, redisHealth, vtHealth] = await Promise.allSettled([
            this.checkDatabase(),
            this.checkRedis(),
            this.checkVirusTotal()
        ]);
        const services = [];
        if (dbHealth.status === 'fulfilled')
            services.push(dbHealth.value);
        if (redisHealth.status === 'fulfilled')
            services.push(redisHealth.value);
        if (vtHealth.status === 'fulfilled')
            services.push(vtHealth.value);
        // Determine overall health status
        const unhealthyServices = services.filter(s => s.status === 'unhealthy');
        const degradedServices = services.filter(s => s.status === 'degraded');
        let overallStatus = 'healthy';
        if (unhealthyServices.length > 0) {
            overallStatus = 'unhealthy';
        }
        else if (degradedServices.length > 0) {
            overallStatus = 'degraded';
        }
        return {
            status: overallStatus,
            timestamp: new Date().toISOString(),
            uptime: Date.now() - this.startTime.getTime(),
            version: process.env.npm_package_version || '1.0.0',
            environment: process.env.NODE_ENV || 'development',
            services,
            metrics: this.getSystemMetrics()
        };
    }
    // Simple health check for load balancers
    async simpleHealthCheck() {
        return {
            status: 'ok',
            timestamp: new Date().toISOString()
        };
    }
    // Readiness probe
    async readinessCheck() {
        const checks = {
            database: false,
            redis: false
        };
        try {
            // Check database
            await db_1.pool.query('SELECT 1');
            checks.database = true;
        }
        catch (error) {
            // Database not ready
        }
        try {
            // Check Redis (optional for readiness)
            if (redisClient_1.default.isOpen) {
                await redisClient_1.default.ping();
                checks.redis = true;
            }
        }
        catch (error) {
            // Redis not ready but not required
        }
        return {
            ready: checks.database, // Database is required for readiness
            checks,
            timestamp: new Date().toISOString()
        };
    }
    // Liveness probe
    async livenessCheck() {
        return {
            alive: true,
            uptime: Date.now() - this.startTime.getTime(),
            timestamp: new Date().toISOString()
        };
    }
}
// Singleton instance
exports.healthMonitor = new HealthMonitor();
