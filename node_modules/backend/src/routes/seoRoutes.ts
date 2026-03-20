import { Router } from 'express';
import path from 'path';

const router = Router();

// Serve robots.txt
router.get('/robots.txt', (req, res) => {
    const robotsPath = path.resolve(process.cwd(), 'frontend/public/robots.txt');
    res.sendFile(robotsPath);
});

// Serve sitemap.xml
router.get('/sitemap.xml', (req, res) => {
    const sitemapPath = path.resolve(process.cwd(), 'frontend/public/sitemap.xml');
    res.sendFile(sitemapPath);
});

export default router;
