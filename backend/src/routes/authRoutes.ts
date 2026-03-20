import { Router } from 'express';
import { login } from '../controllers/authController';
import { authLimiter } from '../middleware/rateLimiter';
import { validateAuthInput } from '../middleware/inputValidation';

const router = Router();

// Enhanced login endpoint with strict rate limiting and input validation
router.post('/login', authLimiter, validateAuthInput, login);

export default router;
