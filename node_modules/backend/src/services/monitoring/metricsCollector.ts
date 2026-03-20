import { productionLogger } from '../../utils/productionLogger';
import { healthMonitor } from '../monitoring/healthMonitor';

export interface MetricValue {
    timestamp: number;
    value: number;
    labels?: { [key: string]: string };
}

export interface Metric {
    name: string;
    type: 'counter' | 'gauge' | 'histogram' | 'summary';
    help: string;
    values: MetricValue[];
    aggregation?: 'sum' | 'avg' | 'max' | 'min';
}

export interface DashboardData {
    timestamp: string;
    metrics: { [key: string]: MetricValue };
    alerts: Alert[];
    systemHealth: any;
}

export interface Alert {
    id: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    title: string;
    message: string;
    timestamp: string;
    resolved: boolean;
    labels: { [key: string]: string };
}

class MetricsCollector {
    private static instance: MetricsCollector;
    private metrics: Map<string, Metric> = new Map();
    private alerts: Map<string, Alert> = new Map();
    private collectionInterval: NodeJS.Timeout | null = null;
    private readonly maxDataPoints = 1000; // Keep last 1000 data points per metric

    private constructor() {}

    static getInstance(): MetricsCollector {
        if (!MetricsCollector.instance) {
            MetricsCollector.instance = new MetricsCollector();
        }
        return MetricsCollector.instance;
    }

    // Initialize metrics collection
    startCollection(intervalMs: number = 60000): void {
        if (this.collectionInterval) {
            this.stopCollection();
        }

        this.collectionInterval = setInterval(() => {
            this.collectSystemMetrics();
        }, intervalMs);

        productionLogger.info('Metrics collection started', {
            interval: intervalMs
        });
    }

    stopCollection(): void {
        if (this.collectionInterval) {
            clearInterval(this.collectionInterval);
            this.collectionInterval = null;
            productionLogger.info('Metrics collection stopped');
        }
    }

    // Register a new metric
    registerMetric(name: string, type: Metric['type'], help: string): void {
        if (!this.metrics.has(name)) {
            this.metrics.set(name, {
                name,
                type,
                help,
                values: []
            });
        }
    }

    // Record a metric value
    recordMetric(name: string, value: number, labels?: { [key: string]: string }): void {
        const metric = this.metrics.get(name);
        if (!metric) {
            this.registerMetric(name, 'gauge', `Metric ${name}`);
        }

        const timestamp = Date.now();
        const metricValue: MetricValue = { timestamp, value, labels };

        const updatedMetric = this.metrics.get(name)!;
        updatedMetric.values.push(metricValue);

        // Keep only the last N data points
        if (updatedMetric.values.length > this.maxDataPoints) {
            updatedMetric.values = updatedMetric.values.slice(-this.maxDataPoints);
        }
    }

    // Increment a counter metric
    incrementCounter(name: string, value: number = 1, labels?: { [key: string]: string }): void {
        const metric = this.metrics.get(name);
        let currentValue = 0;

        if (metric && metric.values.length > 0) {
            const lastValue = metric.values[metric.values.length - 1];
            currentValue = lastValue.value;
        }

        this.recordMetric(name, currentValue + value, labels);
    }

    // Set a gauge metric
    setGauge(name: string, value: number, labels?: { [key: string]: string }): void {
        this.recordMetric(name, value, labels);
    }

    // Record a histogram metric
    recordHistogram(name: string, value: number, labels?: { [key: string]: string }): void {
        // For simplicity, we'll store the raw value
        // In a real implementation, you'd calculate percentiles
        this.recordMetric(`${name}_bucket`, value, labels);
    }

    // Collect system metrics automatically
    private async collectSystemMetrics(): Promise<void> {
        try {
            const systemMetrics = healthMonitor.getSystemMetrics();

            // Record memory metrics
            this.setGauge('memory_used_bytes', systemMetrics.memory.used);
            this.setGauge('memory_total_bytes', systemMetrics.memory.total);
            this.setGauge('memory_percentage', systemMetrics.memory.percentage);

            // Record CPU metrics
            this.setGauge('cpu_usage_seconds', systemMetrics.cpu.usage);

            // Record request metrics
            this.setGauge('requests_total', systemMetrics.requests.total);
            this.setGauge('requests_errors', systemMetrics.requests.errors);
            this.setGauge('requests_per_minute', systemMetrics.requests.rate);

            // Record uptime
            this.setGauge('uptime_seconds', Math.floor(systemMetrics.uptime / 1000));

            // Check for alerts
            this.checkAlerts(systemMetrics);

        } catch (error: any) {
            productionLogger.error('Failed to collect system metrics', {
                error: error.message
            });
        }
    }

    // Check for alert conditions
    private checkAlerts(metrics: any): void {
        // Memory usage alert
        if (metrics.memory.percentage > 90) {
            this.createAlert(
                'high_memory_usage',
                'high',
                'High Memory Usage',
                `Memory usage is ${metrics.memory.percentage.toFixed(1)}%`,
                {
                    memory_percentage: metrics.memory.percentage.toString(),
                    memory_used: metrics.memory.used.toString()
                }
            );
        }

        // Error rate alert
        if (metrics.requests.total > 0) {
            const errorRate = (metrics.requests.errors / metrics.requests.total) * 100;
            if (errorRate > 10) {
                this.createAlert(
                    'high_error_rate',
                    'critical',
                    'High Error Rate',
                    `Error rate is ${errorRate.toFixed(1)}%`,
                    {
                        error_rate: errorRate.toString(),
                        total_requests: metrics.requests.total.toString(),
                        errors: metrics.requests.errors.toString()
                    }
                );
            }
        }

        // Request rate alert
        if (metrics.requests.rate > 1000) {
            this.createAlert(
                'high_request_rate',
                'medium',
                'High Request Rate',
                `Request rate is ${metrics.requests.rate} requests/minute`,
                {
                    requests_per_minute: metrics.requests.rate.toString()
                }
            );
        }
    }

    // Create an alert
    private createAlert(
        id: string,
        severity: Alert['severity'],
        title: string,
        message: string,
        labels: { [key: string]: string }
    ): void {
        const existingAlert = this.alerts.get(id);
        
        if (!existingAlert || existingAlert.resolved) {
            const alert: Alert = {
                id,
                severity,
                title,
                message,
                timestamp: new Date().toISOString(),
                resolved: false,
                labels
            };

            this.alerts.set(id, alert);

            productionLogger.logSecurityEvent('alert_triggered', {
                alert_id: id,
                severity,
                title,
                message,
                labels
            });
        }
    }

    // Resolve an alert
    resolveAlert(id: string): void {
        const alert = this.alerts.get(id);
        if (alert && !alert.resolved) {
            alert.resolved = true;
            alert.timestamp = new Date().toISOString();

            productionLogger.info('Alert resolved', {
                alert_id: id,
                title: alert.title
            });
        }
    }

    // Get all metrics
    getMetrics(): { [key: string]: Metric } {
        const result: { [key: string]: Metric } = {};
        
        for (const [name, metric] of this.metrics.entries()) {
            result[name] = {
                ...metric,
                values: metric.values.slice(-100) // Return last 100 values
            };
        }
        
        return result;
    }

    // Get specific metric
    getMetric(name: string): Metric | null {
        const metric = this.metrics.get(name);
        if (!metric) return null;

        return {
            ...metric,
            values: metric.values.slice(-100)
        };
    }

    // Get all alerts
    getAlerts(includeResolved: boolean = false): Alert[] {
        const alerts = Array.from(this.alerts.values());
        
        if (!includeResolved) {
            return alerts.filter(alert => !alert.resolved);
        }
        
        return alerts.sort((a, b) => 
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
    }

    // Get dashboard data
    getDashboardData(): DashboardData {
        const metrics: { [key: string]: MetricValue } = {};
        
        // Get latest values for all metrics
        for (const [name, metric] of this.metrics.entries()) {
            if (metric.values.length > 0) {
                metrics[name] = metric.values[metric.values.length - 1];
            }
        }

        return {
            timestamp: new Date().toISOString(),
            metrics,
            alerts: this.getAlerts(),
            systemHealth: {
                status: 'operational', // This would be determined by health checks
                uptime: process.uptime(),
                memory: process.memoryUsage(),
                version: process.env.npm_package_version || '1.0.0'
            }
        };
    }

    // Export metrics in Prometheus format
    exportPrometheus(): string {
        const lines: string[] = [];

        for (const [name, metric] of this.metrics.entries()) {
            lines.push(`# HELP ${name} ${metric.help}`);
            lines.push(`# TYPE ${name} ${metric.type}`);

            for (const value of metric.values) {
                const labelsStr = value.labels 
                    ? '{' + Object.entries(value.labels)
                        .map(([k, v]) => `${k}="${v}"`)
                        .join(',') + '}'
                    : '';
                
                lines.push(`${name}${labelsStr} ${value.value} ${value.timestamp}`);
            }
        }

        return lines.join('\n');
    }

    // Clear all metrics
    clearMetrics(): void {
        this.metrics.clear();
        productionLogger.info('All metrics cleared');
    }

    // Clear old data points
    clearOldData(olderThanMs: number = 3600000): void { // Default 1 hour
        const cutoffTime = Date.now() - olderThanMs;
        let totalRemoved = 0;

        for (const metric of this.metrics.values()) {
            const originalLength = metric.values.length;
            metric.values = metric.values.filter(value => value.timestamp > cutoffTime);
            totalRemoved += originalLength - metric.values.length;
        }

        if (totalRemoved > 0) {
            productionLogger.info('Old metric data cleared', {
                dataPointsRemoved: totalRemoved,
                cutoffTime: new Date(cutoffTime).toISOString()
            });
        }
    }
}

// Dashboard utilities
export class DashboardUtils {
    static generateTimeSeriesData(metric: Metric, timeRange: string = '1h'): any[] {
        const now = Date.now();
        let cutoffTime: number;

        switch (timeRange) {
            case '1h':
                cutoffTime = now - 3600000; // 1 hour
                break;
            case '24h':
                cutoffTime = now - 86400000; // 24 hours
                break;
            case '7d':
                cutoffTime = now - 604800000; // 7 days
                break;
            default:
                cutoffTime = now - 3600000;
        }

        return metric.values
            .filter(value => value.timestamp > cutoffTime)
            .map(value => ({
                timestamp: new Date(value.timestamp),
                value: value.value,
                labels: value.labels
            }))
            .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    }

    static calculateAggregation(values: MetricValue[], aggregation: string): number {
        if (values.length === 0) return 0;

        switch (aggregation) {
            case 'sum':
                return values.reduce((sum, v) => sum + v.value, 0);
            case 'avg':
                return values.reduce((sum, v) => sum + v.value, 0) / values.length;
            case 'max':
                return Math.max(...values.map(v => v.value));
            case 'min':
                return Math.min(...values.map(v => v.value));
            default:
                return values[values.length - 1].value;
        }
    }

    static generateHealthScore(metrics: { [key: string]: MetricValue }): number {
        let score = 100;
        
        // Deduct points for high memory usage
        const memoryPercentage = metrics['memory_percentage']?.value || 0;
        if (memoryPercentage > 90) score -= 30;
        else if (memoryPercentage > 80) score -= 15;
        else if (memoryPercentage > 70) score -= 5;

        // Deduct points for high error rate
        const totalRequests = metrics['requests_total']?.value || 0;
        const errors = metrics['requests_errors']?.value || 0;
        if (totalRequests > 0) {
            const errorRate = (errors / totalRequests) * 100;
            if (errorRate > 10) score -= 40;
            else if (errorRate > 5) score -= 20;
            else if (errorRate > 1) score -= 10;
        }

        return Math.max(0, score);
    }
}

export const metricsCollector = MetricsCollector.getInstance();
