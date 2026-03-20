import { Router } from 'express';
import { lookupHash, getRecentLookups, exportHistory } from '../controllers/hashController';
import { authenticateToken, requireRole } from '../middleware/auth';
import { apiLimiter, hashLookupLimiter, adminLimiter } from '../middleware/rateLimiter';
import { validateHashInput, sanitizeQueryParams } from '../middleware/inputValidation';

const router = Router();

// Apply global API rate limiter to all hash routes
router.use(apiLimiter);

// Hash lookup endpoint with strict rate limiting and input validation
router.post('/lookup', 
    authenticateToken, 
    hashLookupLimiter, 
    validateHashInput, 
    lookupHash
);

// Recent lookups endpoint with query parameter sanitization
router.get('/recent', 
    authenticateToken, 
    sanitizeQueryParams, 
    getRecentLookups
);

// Admin export endpoint with most restrictive rate limiting
router.get('/export', 
    authenticateToken, 
    requireRole('admin'), 
    adminLimiter, 
    sanitizeQueryParams, 
    exportHistory
);

export default router;
