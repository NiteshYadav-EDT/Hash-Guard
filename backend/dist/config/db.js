"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initDb = exports.pool = void 0;
const pg_1 = require("pg");
const dotenv_1 = __importDefault(require("dotenv"));
const logger_1 = require("../utils/logger");
dotenv_1.default.config();
const connectionString = process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/hashguard';
exports.pool = new pg_1.Pool({
    connectionString,
});
exports.pool.on('error', (err) => {
    if (err && err.message) {
        logger_1.logger.warn('Unexpected error on idle pg client', { error: err.message });
    }
});
const initDb = async () => {
    try {
        await exports.pool.query(`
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
        logger_1.logger.info('PostgreSQL Database Initialized');
    }
    catch (err) {
        if (err && err.message) {
            logger_1.logger.error('Failed to initialize database tables:', { error: err.message });
        }
    }
};
exports.initDb = initDb;
