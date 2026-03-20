"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_1 = require("../controllers/authController");
const rateLimiter_1 = require("../middleware/rateLimiter");
const inputValidation_1 = require("../middleware/inputValidation");
const router = (0, express_1.Router)();
// Enhanced login endpoint with strict rate limiting and input validation
router.post('/login', rateLimiter_1.authLimiter, inputValidation_1.validateAuthInput, authController_1.login);
exports.default = router;
