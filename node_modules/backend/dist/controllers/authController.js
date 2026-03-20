"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const logger_1 = require("../utils/logger");
const JWT_SECRET = process.env.JWT_SECRET || 'supersecrethashguard_demo_key';
// Mock DB of Users
// Password is "DemoPass123!" for both users
const users = [
    { id: 'usr-1', username: 'admin', passwordHash: bcrypt_1.default.hashSync('DemoPass123!', 10), role: 'admin' },
    { id: 'usr-2', username: 'socUser', passwordHash: bcrypt_1.default.hashSync('DemoPass123!', 10), role: 'user' }
];
const login = async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password required' });
        }
        const user = users.find(u => u.username === username);
        if (!user) {
            logger_1.logger.warn(`Failed login attempt for non-existent user: ${username}`);
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        const validPassword = await bcrypt_1.default.compare(password, user.passwordHash);
        if (!validPassword) {
            logger_1.logger.warn(`Failed login attempt (wrong password) for user: ${username}`);
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        const accessToken = jsonwebtoken_1.default.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '15m' } // Short lived access token logic implemented here (15 mins)
        );
        const refreshToken = jsonwebtoken_1.default.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' } // Refresh token rotation support concept
        );
        logger_1.logger.info(`User ${username} logged in successfully [Role: ${user.role}]`);
        return res.json({ accessToken, refreshToken, role: user.role });
    }
    catch (err) {
        logger_1.logger.error('Login Error: ', { error: err.message });
        return res.status(500).json({ error: 'Internal server error' });
    }
};
exports.login = login;
