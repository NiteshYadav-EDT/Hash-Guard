import { Request, Response } from 'express';
import { pool } from '../../config/db';
import redisClient from '../cache/redisClient';
import { logger } from '../../utils/logger';

interface HealthCheck {
    service: string;
    status: 'healthy' | 'unhealthy' | 'degraded';
    responseTime: number;
    details?: any;
    error?: string;
}

interface SystemMetrics {
    uptime: number;
    memory: {
        used: number;
        total: number;
        percentage: number;
    };
    cpu: {
        usage: number;
    };
    requests: {
        total: number;
        errors: number;
        rate: number;
    };
}

class HealthMonitor {
    private startTime: Date = new Date();
    private requestCount: number = 0;
    private errorCount: number = 0;
    private lastMinuteRequests: number[] = [];

    // Track requests for rate calculation
    trackRequest(isError: boolean = false) {
        this.requestCount++;
        if (isError) this.errorCount++;
        
        const now = Date.now();
        this.lastMinuteRequests.push(now);
        
        // Keep only requests from the last minute
        this.lastMinuteRequests = this.lastMinuteRequests.filter(
            timestamp => now - timestamp < 60000
        );
    }

    // Get system metrics
    getSystemMetrics(): SystemMetrics {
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
    async checkDatabase(): Promise<HealthCheck> {
        const startTime = Date.now();
        
        try {
            const result = await pool.query('SELECT 1 as health_check');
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
        } catch (error: any) {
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
    async checkRedis(): Promise<HealthCheck> {
        const startTime = Date.now();
        
        try {
            if (!redisClient.isOpen) {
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

            await redisClient.ping();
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
        } catch (error: any) {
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
    async checkVirusTotal(): Promise<HealthCheck> {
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
        } catch (error: any) {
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
    async comprehensiveHealthCheck(): Promise<{
        status: 'healthy' | 'degraded' | 'unhealthy';
        timestamp: string;
        uptime: number;
        version: string;
        environment: string;
        services: HealthCheck[];
        metrics: SystemMetrics;
    }> {
        const startTime = Date.now();
        
        // Run all health checks in parallel
        const [dbHealth, redisHealth, vtHealth] = await Promise.allSettled([
            this.checkDatabase(),
            this.checkRedis(),
            this.checkVirusTotal()
        ]);

        const services: HealthCheck[] = [];
        
        if (dbHealth.status === 'fulfilled') services.push(dbHealth.value);
        if (redisHealth.status === 'fulfilled') services.push(redisHealth.value);
        if (vtHealth.status === 'fulfilled') services.push(vtHealth.value);

        // Determine overall health status
        const unhealthyServices = services.filter(s => s.status === 'unhealthy');
        const degradedServices = services.filter(s => s.status === 'degraded');
        
        let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
        if (unhealthyServices.length > 0) {
            overallStatus = 'unhealthy';
        } else if (degradedServices.length > 0) {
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
    async simpleHealthCheck(): Promise<{ status: string; timestamp: string }> {
        return {
            status: 'ok',
            timestamp: new Date().toISOString()
        };
    }

    // Readiness probe
    async readinessCheck(): Promise<{
        ready: boolean;
        checks: { [key: string]: boolean };
        timestamp: string;
    }> {
        const checks = {
            database: false,
            redis: false
        };

        try {
            // Check database
            await pool.query('SELECT 1');
            checks.database = true;
        } catch (error) {
            // Database not ready
        }

        try {
            // Check Redis (optional for readiness)
            if (redisClient.isOpen) {
                await redisClient.ping();
                checks.redis = true;
            }
        } catch (error) {
            // Redis not ready but not required
        }

        return {
            ready: checks.database, // Database is required for readiness
            checks,
            timestamp: new Date().toISOString()
        };
    }

    // Liveness probe
    async livenessCheck(): Promise<{
        alive: boolean;
        uptime: number;
        timestamp: string;
    }> {
        return {
            alive: true,
            uptime: Date.now() - this.startTime.getTime(),
            timestamp: new Date().toISOString()
        };
    }
}

// Singleton instance
export const healthMonitor = new HealthMonitor();
