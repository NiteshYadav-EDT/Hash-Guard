"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = exports.authenticateToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const JWT_SECRET = process.env.JWT_SECRET || 'supersecrethashguard_demo_key';
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
        // For local dev convenience without auth implementation in frontend natively yet, bypass blocking temporarily
        // Real implementation would return 401: return res.status(401).json({ error: 'Access token missing' });
        req.user = { id: 'anonymous', role: 'user' };
        return next();
    }
    jsonwebtoken_1.default.verify(token, JWT_SECRET, (err, user) => {
        if (err)
            return res.status(403).json({ error: 'Invalid or expired token' });
        req.user = user;
        next();
    });
};
exports.authenticateToken = authenticateToken;
const requireRole = (role) => {
    return (req, res, next) => {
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
exports.requireRole = requireRole;
