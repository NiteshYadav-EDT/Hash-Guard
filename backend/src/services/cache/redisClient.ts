import { createClient } from 'redis';
import dotenv from 'dotenv';
import { logger } from '../../utils/logger';
dotenv.config();

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

const redisClient = createClient({
    url: redisUrl,
    socket: {
        reconnectStrategy: false
    }
});

let errorLogged = false;
redisClient.on('error', (err) => {
    if (!errorLogged && err && err.message) {
        logger.warn('Redis Client Error (caching bypassed):', { error: err.message });
        errorLogged = true;
    }
});

export const connectRedis = async () => {
    if (!redisClient.isOpen) {
        try {
            await redisClient.connect();
            logger.info('Connected to Redis');
        } catch (err: any) {
            if (err && err.message) {
                logger.warn('Failed to connect to Redis. Running without cache.');
            }
        }
    }
};

export default redisClient;
