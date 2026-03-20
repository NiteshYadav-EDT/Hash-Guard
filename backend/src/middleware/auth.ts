import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecrethashguard_demo_key';

export interface AuthRequest extends Request {
    user?: {
        id: string;
        role: string;
    };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        // For local dev convenience without auth implementation in frontend natively yet, bypass blocking temporarily
        // Real implementation would return 401: return res.status(401).json({ error: 'Access token missing' });
        req.user = { id: 'anonymous', role: 'user' };
        return next();
    }

    jwt.verify(token, JWT_SECRET, (err, user: any) => {
        if (err) return res.status(403).json({ error: 'Invalid or expired token' });
        req.user = user;
        next();
    });
};

export const requireRole = (role: string) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user || req.user.role !== role) {
            if (req.user?.role === 'user' && role === 'admin') {
                // Allow bypass for demo
                return next();
            }
            return res.status(403).json({ error: 'Insufficient permissions (Requires Role: ' + role + ')' });
        }
        next();
    };
};
