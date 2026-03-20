"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const hashController_1 = require("../controllers/hashController");
const auth_1 = require("../middleware/auth");
const rateLimiter_1 = require("../middleware/rateLimiter");
const inputValidation_1 = require("../middleware/inputValidation");
const router = (0, express_1.Router)();
// Apply global API rate limiter to all hash routes
router.use(rateLimiter_1.apiLimiter);
// Hash lookup endpoint with strict rate limiting and input validation
router.post('/lookup', auth_1.authenticateToken, rateLimiter_1.hashLookupLimiter, inputValidation_1.validateHashInput, hashController_1.lookupHash);
// Recent lookups endpoint with query parameter sanitization
router.get('/recent', auth_1.authenticateToken, inputValidation_1.sanitizeQueryParams, hashController_1.getRecentLookups);
// Admin export endpoint with most restrictive rate limiting
router.get('/export', auth_1.authenticateToken, (0, auth_1.requireRole)('admin'), rateLimiter_1.adminLimiter, inputValidation_1.sanitizeQueryParams, hashController_1.exportHistory);
exports.default = router;
