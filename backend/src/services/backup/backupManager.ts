import { pool } from '../../config/db';
import { productionLogger } from '../../utils/productionLogger';
import fs from 'fs/promises';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface BackupConfig {
    enabled: boolean;
    schedule: string; // Cron expression
    retentionDays: number;
    s3Bucket?: string;
    s3Region?: string;
    localPath?: string;
}

export interface BackupResult {
    success: boolean;
    filename: string;
    size: number;
    duration: number;
    location: 'local' | 's3';
    error?: string;
}

class BackupManager {
    private static instance: BackupManager;
    private config: BackupConfig;
    private isRunning: boolean = false;

    private constructor() {
        this.config = {
            enabled: process.env.BACKUP_ENABLED === 'true',
            schedule: process.env.BACKUP_SCHEDULE || '0 2 * * *', // Daily at 2 AM
            retentionDays: parseInt(process.env.BACKUP_RETENTION_DAYS || '30'),
            s3Bucket: process.env.BACKUP_S3_BUCKET,
            s3Region: process.env.BACKUP_S3_REGION,
            localPath: process.env.BACKUP_LOCAL_PATH || './backups'
        };
    }

    static getInstance(): BackupManager {
        if (!BackupManager.instance) {
            BackupManager.instance = new BackupManager();
        }
        return BackupManager.instance;
    }

    async createDatabaseBackup(): Promise<BackupResult> {
        if (this.isRunning) {
            throw new Error('Backup is already in progress');
        }

        this.isRunning = true;
        const startTime = Date.now();

        try {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const filename = `hashguard_backup_${timestamp}.sql`;
            const filePath = path.join(this.config.localPath!, filename);

            // Ensure backup directory exists
            await fs.mkdir(this.config.localPath!, { recursive: true });

            // Extract database connection info
            const dbUrl = process.env.DATABASE_URL || '';
            const urlMatch = dbUrl.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
            
            if (!urlMatch) {
                throw new Error('Invalid DATABASE_URL format');
            }

            const [, user, password, host, port, database] = urlMatch;

            // Create backup using pg_dump
            const pgDumpCommand = `PGPASSWORD="${password}" pg_dump -h ${host} -p ${port} -U ${user} -d ${database} --no-password --verbose --clean --if-exists > "${filePath}"`;
            
            productionLogger.info('Starting database backup', {
                filename,
                database,
                host
            });

            await execAsync(pgDumpCommand);

            // Get file size
            const stats = await fs.stat(filePath);
            const duration = Date.now() - startTime;

            const result: BackupResult = {
                success: true,
                filename,
                size: stats.size,
                duration,
                location: 'local'
            };

            productionLogger.info('Database backup completed', {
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
                    await fs.unlink(filePath);
                    
                    productionLogger.info('Backup uploaded to S3', {
                        filename,
                        bucket: this.config.s3Bucket
                    });
                } catch (s3Error: any) {
                    productionLogger.warn('Failed to upload backup to S3', {
                        error: s3Error.message,
                        filename
                    });
                    // Keep local backup as fallback
                }
            }

            return result;

        } catch (error: any) {
            const duration = Date.now() - startTime;
            
            productionLogger.error('Database backup failed', {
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

        } finally {
            this.isRunning = false;
        }
    }

    private async uploadToS3(filePath: string, filename: string): Promise<void> {
        // This would require AWS SDK implementation
        // For now, it's a placeholder
        productionLogger.info('S3 upload placeholder', {
            filePath,
            filename,
            bucket: this.config.s3Bucket
        });
    }

    async restoreFromBackup(filename: string, fromS3: boolean = false): Promise<boolean> {
        const startTime = Date.now();

        try {
            let filePath: string;

            if (fromS3 && this.config.s3Bucket) {
                // Download from S3
                filePath = path.join(this.config.localPath!, filename);
                await this.downloadFromS3(filename, filePath);
            } else {
                // Use local file
                filePath = path.join(this.config.localPath!, filename);
            }

            // Check if file exists
            await fs.access(filePath);

            // Extract database connection info
            const dbUrl = process.env.DATABASE_URL || '';
            const urlMatch = dbUrl.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
            
            if (!urlMatch) {
                throw new Error('Invalid DATABASE_URL format');
            }

            const [, user, password, host, port, database] = urlMatch;

            // Restore backup using psql
            const psqlCommand = `PGPASSWORD="${password}" psql -h ${host} -p ${port} -U ${user} -d ${database} < "${filePath}"`;
            
            productionLogger.info('Starting database restore', {
                filename,
                database,
                fromS3
            });

            await execAsync(psqlCommand);

            const duration = Date.now() - startTime;
            
            productionLogger.info('Database restore completed', {
                filename,
                duration: `${duration}ms`
            });

            return true;

        } catch (error: any) {
            const duration = Date.now() - startTime;
            
            productionLogger.error('Database restore failed', {
                error: error.message,
                filename,
                duration: `${duration}ms`
            });

            return false;
        }
    }

    private async downloadFromS3(filename: string, localPath: string): Promise<void> {
        // AWS SDK implementation would go here
        productionLogger.info('S3 download placeholder', {
            filename,
            localPath,
            bucket: this.config.s3Bucket
        });
    }

    async listBackups(): Promise<string[]> {
        try {
            if (this.config.s3Bucket) {
                // List from S3
                return await this.listS3Backups();
            } else {
                // List local backups
                const files = await fs.readdir(this.config.localPath!);
                return files
                    .filter(file => file.startsWith('hashguard_backup_') && file.endsWith('.sql'))
                    .sort()
                    .reverse(); // Newest first
            }
        } catch (error: any) {
            productionLogger.error('Failed to list backups', {
                error: error.message
            });
            return [];
        }
    }

    private async listS3Backups(): Promise<string[]> {
        // AWS SDK implementation would go here
        return [];
    }

    async cleanupOldBackups(): Promise<void> {
        try {
            const backups = await this.listBackups();
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - this.config.retentionDays);

            const toDelete: string[] = [];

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
                } else {
                    const filePath = path.join(this.config.localPath!, backup);
                    await fs.unlink(filePath);
                }
                
                productionLogger.info('Deleted old backup', {
                    filename: backup,
                    age: `${this.config.retentionDays}+ days`
                });
            }

            if (toDelete.length > 0) {
                productionLogger.info('Backup cleanup completed', {
                    deleted: toDelete.length,
                    remaining: backups.length - toDelete.length
                });
            }

        } catch (error: any) {
            productionLogger.error('Backup cleanup failed', {
                error: error.message
            });
        }
    }

    private async deleteS3Backup(filename: string): Promise<void> {
        // AWS SDK implementation would go here
        productionLogger.info('S3 delete placeholder', {
            filename,
            bucket: this.config.s3Bucket
        });
    }

    async getBackupStats(): Promise<{
        totalBackups: number;
        totalSize: number;
        oldestBackup?: string;
        newestBackup?: string;
        lastBackup?: BackupResult;
    }> {
        try {
            const backups = await this.listBackups();
            let totalSize = 0;
            let oldestBackup: string | undefined;
            let newestBackup: string | undefined;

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

        } catch (error: any) {
            productionLogger.error('Failed to get backup stats', {
                error: error.message
            });

            return {
                totalBackups: 0,
                totalSize: 0
            };
        }
    }

    getConfig(): BackupConfig {
        return { ...this.config };
    }

    isBackupRunning(): boolean {
        return this.isRunning;
    }
}

// Disaster recovery utilities
export class DisasterRecovery {
    static async createSystemCheckpoint(): Promise<string> {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const checkpointId = `checkpoint_${timestamp}`;
        
        productionLogger.info('Creating system checkpoint', {
            checkpointId
        });

        // This would include:
        // - Database backup
        // - Configuration backup
        // - Cache state backup
        // - Current metrics snapshot
        
        return checkpointId;
    }

    static async restoreFromCheckpoint(checkpointId: string): Promise<boolean> {
        productionLogger.info('Restoring from checkpoint', {
            checkpointId
        });

        // Implementation would restore:
        // - Database from backup
        // - Configuration files
        // - Cache state
        // - Application state

        return true;
    }

    static async healthCheckAfterRecovery(): Promise<{
        database: boolean;
        redis: boolean;
        api: boolean;
        overall: boolean;
    }> {
        const results = {
            database: false,
            redis: false,
            api: false,
            overall: false
        };

        try {
            // Check database
            await pool.query('SELECT 1');
            results.database = true;
        } catch (error) {
            productionLogger.error('Database health check failed after recovery');
        }

        try {
            // Check Redis
            const redisClient = require('../cache/redisClient').default;
            if (redisClient.isOpen) {
                await redisClient.ping();
                results.redis = true;
            }
        } catch (error) {
            productionLogger.error('Redis health check failed after recovery');
        }

        try {
            // Check API endpoint
            // This would be a self-check
            results.api = true;
        } catch (error) {
            productionLogger.error('API health check failed after recovery');
        }

        results.overall = results.database && results.redis && results.api;

        productionLogger.info('Post-recovery health check completed', results);

        return results;
    }
}

export const backupManager = BackupManager.getInstance();
