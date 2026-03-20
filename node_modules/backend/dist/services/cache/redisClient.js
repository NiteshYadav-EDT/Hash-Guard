"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectRedis = void 0;
const redis_1 = require("redis");
const dotenv_1 = __importDefault(require("dotenv"));
const logger_1 = require("../../utils/logger");
dotenv_1.default.config();
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redisClient = (0, redis_1.createClient)({
    url: redisUrl,
    socket: {
        reconnectStrategy: false
    }
});
let errorLogged = false;
redisClient.on('error', (err) => {
    if (!errorLogged && err && err.message) {
        logger_1.logger.warn('Redis Client Error (caching bypassed):', { error: err.message });
        errorLogged = true;
    }
});
const connectRedis = async () => {
    if (!redisClient.isOpen) {
        try {
            await redisClient.connect();
            logger_1.logger.info('Connected to Redis');
        }
        catch (err) {
            if (err && err.message) {
                logger_1.logger.warn('Failed to connect to Redis. Running without cache.');
            }
        }
    }
};
exports.connectRedis = connectRedis;
exports.default = redisClient;
