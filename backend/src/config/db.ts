import { Pool } from 'pg';
import dotenv from 'dotenv';
import { logger } from '../utils/logger';
dotenv.config();

const connectionString = process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/hashguard';

export const pool = new Pool({
    connectionString,
});

pool.on('error', (err: Error) => {
    if (err && err.message) {
        logger.warn('Unexpected error on idle pg client', { error: err.message });
    }
});

export const initDb = async () => {
    try {
        await pool.query(`
      CREATE TABLE IF NOT EXISTS lookup_history (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(255),
        hash VARCHAR(255) NOT NULL,
        risk_level VARCHAR(50) NOT NULL,
        score INTEGER NOT NULL,
        result_json JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_hash ON lookup_history(hash);
      CREATE INDEX IF NOT EXISTS idx_created_at ON lookup_history(created_at DESC);
    `);
        logger.info('PostgreSQL Database Initialized');
    } catch (err: any) {
        if (err && err.message) {
            logger.error('Failed to initialize database tables:', { error: err.message });
        }
    }
};
