import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { logger } from '../utils/logger';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecrethashguard_demo_key';

// Mock DB of Users
// Password is "DemoPass123!" for both users
const users = [
    { id: 'usr-1', username: 'admin', passwordHash: bcrypt.hashSync('DemoPass123!', 10), role: 'admin' },
    { id: 'usr-2', username: 'socUser', passwordHash: bcrypt.hashSync('DemoPass123!', 10), role: 'user' }
];

export const login = async (req: Request, res: Response) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password required' });
        }

        const user = users.find(u => u.username === username);
        if (!user) {
            logger.warn(`Failed login attempt for non-existent user: ${username}`);
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const validPassword = await bcrypt.compare(password, user.passwordHash);
        if (!validPassword) {
            logger.warn(`Failed login attempt (wrong password) for user: ${username}`);
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const accessToken = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '15m' } // Short lived access token logic implemented here (15 mins)
        );

        const refreshToken = jwt.sign(
            { id: user.id },
            JWT_SECRET,
            { expiresIn: '7d' } // Refresh token rotation support concept
        );

        logger.info(`User ${username} logged in successfully [Role: ${user.role}]`);

        return res.json({ accessToken, refreshToken, role: user.role });
    } catch (err: any) {
        logger.error('Login Error: ', { error: err.message });
        return res.status(500).json({ error: 'Internal server error' });
    }
};
