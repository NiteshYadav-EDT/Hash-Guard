"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.swaggerUi = exports.specs = void 0;
const swagger_jsdoc_1 = __importDefault(require("swagger-jsdoc"));
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
exports.swaggerUi = swagger_ui_express_1.default;
const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'HashGuard Sentinel API',
            version: '1.0.0',
            description: 'Advanced malware hash intelligence lookup platform with enterprise-grade security',
            contact: {
                name: 'CyberEDT Support',
                email: 'support@cyberedt.com',
                url: 'https://cyberedt.com'
            },
            license: {
                name: 'MIT',
                url: 'https://opensource.org/licenses/MIT'
            }
        },
        servers: [
            {
                url: 'http://localhost:5000',
                description: 'Development server'
            },
            {
                url: 'https://api.hashguard.cyberedt.com',
                description: 'Production server'
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT'
                }
            },
            schemas: {
                Error: {
                    type: 'object',
                    properties: {
                        error: {
                            type: 'object',
                            properties: {
                                type: {
                                    type: 'string',
                                    description: 'Error type'
                                },
                                message: {
                                    type: 'string',
                                    description: 'Error message'
                                },
                                requestId: {
                                    type: 'string',
                                    description: 'Unique request identifier'
                                }
                            }
                        }
                    }
                },
                HealthCheck: {
                    type: 'object',
                    properties: {
                        status: {
                            type: 'string',
                            enum: ['healthy', 'degraded', 'unhealthy']
                        },
                        timestamp: {
                            type: 'string',
                            format: 'date-time'
                        },
                        services: {
                            type: 'array',
                            items: {
                                $ref: '#/components/schemas/ServiceHealth'
                            }
                        }
                    }
                },
                ServiceHealth: {
                    type: 'object',
                    properties: {
                        service: {
                            type: 'string'
                        },
                        status: {
                            type: 'string',
                            enum: ['healthy', 'unhealthy', 'degraded']
                        },
                        responseTime: {
                            type: 'number'
                        },
                        error: {
                            type: 'string'
                        }
                    }
                },
                HashLookupRequest: {
                    type: 'object',
                    required: ['hash'],
                    properties: {
                        hash: {
                            type: 'string',
                            description: 'Hash to analyze (MD5, SHA1, or SHA256)',
                            pattern: '^[a-fA-F0-9]{32}$|^[a-fA-F0-9]{40}$|^[a-fA-F0-9]{64}$',
                            example: '44d88612fea0a61e666d3b9a3f6c4e2e'
                        }
                    }
                },
                HashLookupResponse: {
                    type: 'object',
                    properties: {
                        hash: {
                            type: 'string'
                        },
                        riskLevel: {
                            type: 'string',
                            enum: ['Malicious', 'Clean', 'Unknown', 'Suspicious']
                        },
                        score: {
                            type: 'number',
                            minimum: 0,
                            maximum: 100
                        },
                        reasoning: {
                            type: 'array',
                            items: {
                                type: 'string'
                            }
                        },
                        maliciousVotes: {
                            type: 'number'
                        },
                        sources: {
                            type: 'array',
                            items: {
                                $ref: '#/components/schemas/IntelligenceSource'
                            }
                        },
                        details: {
                            type: 'object'
                        },
                        timestamp: {
                            type: 'string',
                            format: 'date-time'
                        },
                        cached: {
                            type: 'boolean'
                        }
                    }
                },
                IntelligenceSource: {
                    type: 'object',
                    properties: {
                        source: {
                            type: 'string'
                        },
                        score: {
                            type: 'number'
                        },
                        confidence: {
                            type: 'number'
                        },
                        maliciousVotes: {
                            type: 'number'
                        },
                        totalVotes: {
                            type: 'number'
                        }
                    }
                },
                LoginRequest: {
                    type: 'object',
                    required: ['username', 'password'],
                    properties: {
                        username: {
                            type: 'string',
                            minLength: 3,
                            maxLength: 50,
                            example: 'admin'
                        },
                        password: {
                            type: 'string',
                            minLength: 8,
                            maxLength: 128,
                            format: 'password',
                            example: 'DemoPass123!'
                        }
                    }
                },
                LoginResponse: {
                    type: 'object',
                    properties: {
                        accessToken: {
                            type: 'string'
                        },
                        refreshToken: {
                            type: 'string'
                        },
                        role: {
                            type: 'string',
                            enum: ['admin', 'user']
                        }
                    }
                },
                SystemMetrics: {
                    type: 'object',
                    properties: {
                        uptime: {
                            type: 'number'
                        },
                        memory: {
                            type: 'object',
                            properties: {
                                used: {
                                    type: 'number'
                                },
                                total: {
                                    type: 'number'
                                },
                                percentage: {
                                    type: 'number'
                                }
                            }
                        },
                        cpu: {
                            type: 'object',
                            properties: {
                                usage: {
                                    type: 'number'
                                }
                            }
                        },
                        requests: {
                            type: 'object',
                            properties: {
                                total: {
                                    type: 'number'
                                },
                                errors: {
                                    type: 'number'
                                },
                                rate: {
                                    type: 'number'
                                }
                            }
                        }
                    }
                }
            }
        },
        tags: [
            {
                name: 'Authentication',
                description: 'User authentication and authorization'
            },
            {
                name: 'Hash Analysis',
                description: 'Hash lookup and analysis operations'
            },
            {
                name: 'Monitoring',
                description: 'System health and monitoring endpoints'
            },
            {
                name: 'Admin',
                description: 'Administrative operations'
            }
        ]
    },
    apis: ['./src/routes/*.ts', './src/controllers/*.ts'], // Path to the API docs
};
const specs = (0, swagger_jsdoc_1.default)(options);
exports.specs = specs;
