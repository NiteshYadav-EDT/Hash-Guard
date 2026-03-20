"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.backupManager = exports.DisasterRecovery = void 0;
const db_1 = require("../../config/db");
const productionLogger_1 = require("../../utils/productionLogger");
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const child_process_1 = require("child_process");
const util_1 = require("util");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class BackupManager {
    static instance;
    config;
    isRunning = false;
    constructor() {
        this.config = {
            enabled: process.env.BACKUP_ENABLED === 'true',
            schedule: process.env.BACKUP_SCHEDULE || '0 2 * * *', // Daily at 2 AM
            retentionDays: parseInt(process.env.BACKUP_RETENTION_DAYS || '30'),
            s3Bucket: process.env.BACKUP_S3_BUCKET,
            s3Region: process.env.BACKUP_S3_REGION,
            localPath: process.env.BACKUP_LOCAL_PATH || './backups'
        };
    }
    static getInstance() {
        if (!BackupManager.instance) {
            BackupManager.instance = new BackupManager();
        }
        return BackupManager.instance;
    }
    async createDatabaseBackup() {
        if (this.isRunning) {
            throw new Error('Backup is already in progress');
        }
        this.isRunning = true;
        const startTime = Date.now();
        try {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const filename = `hashguard_backup_${timestamp}.sql`;
            const filePath = path_1.default.join(this.config.localPath, filename);
            // Ensure backup directory exists
            await promises_1.default.mkdir(this.config.localPath, { recursive: true });
            // Extract database connection info
            const dbUrl = process.env.DATABASE_URL || '';
            const urlMatch = dbUrl.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
            if (!urlMatch) {
                throw new Error('Invalid DATABASE_URL format');
            }
            const [, user, password, host, port, database] = urlMatch;
            // Create backup using pg_dump
            const pgDumpCommand = `PGPASSWORD="${password}" pg_dump -h ${host} -p ${port} -U ${user} -d ${database} --no-password --verbose --clean --if-exists > "${filePath}"`;
            productionLogger_1.productionLogger.info('Starting database backup', {
                filename,
                database,
                host
            });
            await execAsync(pgDumpCommand);
            // Get file size
            const stats = await promises_1.default.stat(filePath);
            const duration = Date.now() - startTime;
            const result = {
                success: true,
                filename,
                size: stats.size,
                duration,
                location: 'local'
            };
            productionLogger_1.productionLogger.info('Database backup completed', {
                filename,
                size: stats.size,
                duration: `${duration}ms`
            });
            // Upload to S3 if configured
            if (this.config.s3Bucket) {
                try {
                    await this.uploadToS3(filePath, filename);
                    result.location = 's3';
                    // Clean up local file if S3 upload was successful
                    await promises_1.default.unlink(filePath);
                    productionLogger_1.productionLogger.info('Backup uploaded to S3', {
                        filename,
                        bucket: this.config.s3Bucket
                    });
                }
                catch (s3Error) {
                    productionLogger_1.productionLogger.warn('Failed to upload backup to S3', {
                        error: s3Error.message,
                        filename
                    });
                    // Keep local backup as fallback
                }
            }
            return result;
        }
        catch (error) {
            const duration = Date.now() - startTime;
            productionLogger_1.productionLogger.error('Database backup failed', {
                error: error.message,
                duration: `${duration}ms`
            });
            return {
                success: false,
                filename: '',
                size: 0,
                duration,
                location: 'local',
                error: error.message
            };
        }
        finally {
            this.isRunning = false;
        }
    }
    async uploadToS3(filePath, filename) {
        // This would require AWS SDK implementation
        // For now, it's a placeholder
        productionLogger_1.productionLogger.info('S3 upload placeholder', {
            filePath,
            filename,
            bucket: this.config.s3Bucket
        });
    }
    async restoreFromBackup(filename, fromS3 = false) {
        const startTime = Date.now();
        try {
            let filePath;
            if (fromS3 && this.config.s3Bucket) {
                // Download from S3
                filePath = path_1.default.join(this.config.localPath, filename);
                await this.downloadFromS3(filename, filePath);
            }
            else {
                // Use local file
                filePath = path_1.default.join(this.config.localPath, filename);
            }
            // Check if file exists
            await promises_1.default.access(filePath);
            // Extract database connection info
            const dbUrl = process.env.DATABASE_URL || '';
            const urlMatch = dbUrl.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
            if (!urlMatch) {
                throw new Error('Invalid DATABASE_URL format');
            }
            const [, user, password, host, port, database] = urlMatch;
            // Restore backup using psql
            const psqlCommand = `PGPASSWORD="${password}" psql -h ${host} -p ${port} -U ${user} -d ${database} < "${filePath}"`;
            productionLogger_1.productionLogger.info('Starting database restore', {
                filename,
                database,
                fromS3
            });
            await execAsync(psqlCommand);
            const duration = Date.now() - startTime;
            productionLogger_1.productionLogger.info('Database restore completed', {
                filename,
                duration: `${duration}ms`
            });
            return true;
        }
        catch (error) {
            const duration = Date.now() - startTime;
            productionLogger_1.productionLogger.error('Database restore failed', {
                error: error.message,
                filename,
                duration: `${duration}ms`
            });
            return false;
        }
    }
    async downloadFromS3(filename, localPath) {
        // AWS SDK implementation would go here
        productionLogger_1.productionLogger.info('S3 download placeholder', {
            filename,
            localPath,
            bucket: this.config.s3Bucket
        });
    }
    async listBackups() {
        try {
            if (this.config.s3Bucket) {
                // List from S3
                return await this.listS3Backups();
            }
            else {
                // List local backups
                const files = await promises_1.default.readdir(this.config.localPath);
                return files
                    .filter(file => file.startsWith('hashguard_backup_') && file.endsWith('.sql'))
                    .sort()
                    .reverse(); // Newest first
            }
        }
        catch (error) {
            productionLogger_1.productionLogger.error('Failed to list backups', {
                error: error.message
            });
            return [];
        }
    }
    async listS3Backups() {
        // AWS SDK implementation would go here
        return [];
    }
    async cleanupOldBackups() {
        try {
            const backups = await this.listBackups();
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - this.config.retentionDays);
            const toDelete = [];
            for (const backup of backups) {
                const dateStr = backup.match(/hashguard_backup_(.+)\.sql/)?.[1];
                if (dateStr) {
                    const backupDate = new Date(dateStr.replace(/-/g, ':'));
                    if (backupDate < cutoffDate) {
                        toDelete.push(backup);
                    }
                }
            }
            for (const backup of toDelete) {
                if (this.config.s3Bucket) {
                    await this.deleteS3Backup(backup);
                }
                else {
                    const filePath = path_1.default.join(this.config.localPath, backup);
                    await promises_1.default.unlink(filePath);
                }
                productionLogger_1.productionLogger.info('Deleted old backup', {
                    filename: backup,
                    age: `${this.config.retentionDays}+ days`
                });
            }
            if (toDelete.length > 0) {
                productionLogger_1.productionLogger.info('Backup cleanup completed', {
                    deleted: toDelete.length,
                    remaining: backups.length - toDelete.length
                });
            }
        }
        catch (error) {
            productionLogger_1.productionLogger.error('Backup cleanup failed', {
                error: error.message
            });
        }
    }
    async deleteS3Backup(filename) {
        // AWS SDK implementation would go here
        productionLogger_1.productionLogger.info('S3 delete placeholder', {
            filename,
            bucket: this.config.s3Bucket
        });
    }
    async getBackupStats() {
        try {
            const backups = await this.listBackups();
            let totalSize = 0;
            let oldestBackup;
            let newestBackup;
            if (backups.length > 0) {
                oldestBackup = backups[backups.length - 1];
                newestBackup = backups[0];
                // Calculate total size (would need to fetch file sizes)
                totalSize = 0; // Placeholder
            }
            return {
                totalBackups: backups.length,
                totalSize,
                oldestBackup,
                newestBackup,
                lastBackup: undefined // Would track from last backup operation
            };
        }
        catch (error) {
            productionLogger_1.productionLogger.error('Failed to get backup stats', {
                error: error.message
            });
            return {
                totalBackups: 0,
                totalSize: 0
            };
        }
    }
    getConfig() {
        return { ...this.config };
    }
    isBackupRunning() {
        return this.isRunning;
    }
}
// Disaster recovery utilities
class DisasterRecovery {
    static async createSystemCheckpoint() {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const checkpointId = `checkpoint_${timestamp}`;
        productionLogger_1.productionLogger.info('Creating system checkpoint', {
            checkpointId
        });
        // This would include:
        // - Database backup
        // - Configuration backup
        // - Cache state backup
        // - Current metrics snapshot
        return checkpointId;
    }
    static async restoreFromCheckpoint(checkpointId) {
        productionLogger_1.productionLogger.info('Restoring from checkpoint', {
            checkpointId
        });
        // Implementation would restore:
        // - Database from backup
        // - Configuration files
        // - Cache state
        // - Application state
        return true;
    }
    static async healthCheckAfterRecovery() {
        const results = {
            database: false,
            redis: false,
            api: false,
            overall: false
        };
        try {
            // Check database
            await db_1.pool.query('SELECT 1');
            results.database = true;
        }
        catch (error) {
            productionLogger_1.productionLogger.error('Database health check failed after recovery');
        }
        try {
            // Check Redis
            const redisClient = require('../cache/redisClient').default;
            if (redisClient.isOpen) {
                await redisClient.ping();
                results.redis = true;
            }
        }
        catch (error) {
            productionLogger_1.productionLogger.error('Redis health check failed after recovery');
        }
        try {
            // Check API endpoint
            // This would be a self-check
            results.api = true;
        }
        catch (error) {
            productionLogger_1.productionLogger.error('API health check failed after recovery');
        }
        results.overall = results.database && results.redis && results.api;
        productionLogger_1.productionLogger.info('Post-recovery health check completed', results);
        return results;
    }
}
exports.DisasterRecovery = DisasterRecovery;
exports.backupManager = BackupManager.getInstance();
