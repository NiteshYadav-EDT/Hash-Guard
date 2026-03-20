"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const path_1 = __importDefault(require("path"));
const router = (0, express_1.Router)();
// Serve robots.txt
router.get('/robots.txt', (req, res) => {
    const robotsPath = path_1.default.resolve(process.cwd(), 'frontend/public/robots.txt');
    res.sendFile(robotsPath);
});
// Serve sitemap.xml
router.get('/sitemap.xml', (req, res) => {
    const sitemapPath = path_1.default.resolve(process.cwd(), 'frontend/public/sitemap.xml');
    res.sendFile(sitemapPath);
});
exports.default = router;
