import request from 'supertest';
import express from 'express';
import authRoutes from '../../src/routes/authRoutes';

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

describe('Auth API Integration Tests', () => {

    it('should deny login with missing parameters', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({});

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Username and password required');
    });

    it('should deny login with invalid credentials', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ username: 'admin', password: 'wrongpassword' });

        expect(res.status).toBe(401);
        expect(res.body.error).toBe('Invalid credentials');
    });

    it('should allow login with valid parameters and return JWT payload', async () => {
        // Password defined in authController memory mock is "DemoPass123!" for both admin/socUser
        const res = await request(app)
            .post('/api/auth/login')
            .send({ username: 'admin', password: 'DemoPass123!' });

        expect(res.status).toBe(200);
        expect(res.body.accessToken).toBeDefined();
        expect(res.body.refreshToken).toBeDefined();
        expect(res.body.role).toBe('admin');
    });

});
