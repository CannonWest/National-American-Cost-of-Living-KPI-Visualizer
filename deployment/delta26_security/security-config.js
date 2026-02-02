/**
 * Security Configuration Middleware
 * Agent Delta-26: Security Implementation
 * 
 * Comprehensive security middleware including:
 * - API Key Authentication
 * - Input Validation & Sanitization
 * - Security Headers (HSTS, CSP, X-Frame-Options)
 * - HTTPS Enforcement
 * - Request ID Generation
 * - Security Logging
 */

const helmet = require('helmet');
const express = require('express');
const crypto = require('crypto');
const { body, param, query, validationResult } = require('express-validator');
const xss = require('xss');
const rateLimiters = require('./rate-limiter');

// ============================================================================
// API KEY AUTHENTICATION
// ============================================================================

// In production, use a secure key management service (AWS KMS, HashiCorp Vault, etc.)
// This is a simplified implementation for demonstration
const API_KEYS = new Map([
    ['cdp_std_' + crypto.randomBytes(16).toString('hex'), { tier: 'standard', name: 'default-standard' }],
    ['cdp_prem_' + crypto.randomBytes(16).toString('hex'), { tier: 'premium', name: 'default-premium' }]
]);

// API Key middleware
const apiKeyAuth = async (req, res, next) => {
    const apiKey = req.headers['x-api-key'] || req.query.apiKey;
    
    if (!apiKey) {
        return res.status(401).json({
            error: 'Authentication Required',
            message: 'API key is required. Please provide a valid X-API-Key header.',
            documentation: '/docs/authentication'
        });
    }
    
    // Validate API key format
    const keyPattern = /^cdp_(std|prem)_[a-f0-9]{32}$/;
    if (!keyPattern.test(apiKey)) {
        console.warn(`Invalid API key format attempted: ${apiKey.substring(0, 10)}...`);
        return res.status(401).json({
            error: 'Invalid API Key',
            message: 'The provided API key format is invalid.'
        });
    }
    
    // In production, validate against database/KMS
    const keyData = API_KEYS.get(apiKey);
    
    if (!keyData) {
        console.warn(`Invalid API key used: ${apiKey.substring(0, 10)}...`);
        return res.status(401).json({
            error: 'Invalid API Key',
            message: 'The provided API key is not valid or has been revoked.'
        });
    }
    
    // Attach user info to request
    req.user = {
        tier: keyData.tier,
        apiKeyName: keyData.name,
        authenticated: true
    };
    
    // Log API usage (async, don't block)
    logApiUsage(req, apiKey);
    
    next();
};

// Optional API key (for public endpoints that have tiered limits)
const optionalApiKeyAuth = async (req, res, next) => {
    const apiKey = req.headers['x-api-key'] || req.query.apiKey;
    
    if (apiKey) {
        const keyData = API_KEYS.get(apiKey);
        if (keyData) {
            req.user = {
                tier: keyData.tier,
                apiKeyName: keyData.name,
                authenticated: true
            };
        }
    }
    
    // Default to standard tier if no key provided
    if (!req.user) {
        req.user = {
            tier: 'anonymous',
            authenticated: false
        };
    }
    
    next();
};

// ============================================================================
// INPUT VALIDATION & SANITIZATION
// ============================================================================

// XSS Sanitization middleware
const sanitizeInput = (req, res, next) => {
    const sanitize = (obj) => {
        if (typeof obj === 'string') {
            return xss(obj, {
                whiteList: {}, // No HTML allowed
                stripIgnoreTag: true,
                stripIgnoreTagBody: ['script']
            });
        }
        if (typeof obj === 'object' && obj !== null) {
            for (const key in obj) {
                if (obj.hasOwnProperty(key)) {
                    obj[key] = sanitize(obj[key]);
                }
            }
        }
        return obj;
    };
    
    if (req.body) req.body = sanitize(req.body);
    if (req.query) req.query = sanitize(req.query);
    if (req.params) req.params = sanitize(req.params);
    
    next();
};

// Validation error handler
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'The request contains invalid parameters.',
            details: errors.array().map(err => ({
                field: err.path,
                message: err.msg,
                value: err.value
            }))
        });
    }
    next();
};

// Common validation rules
const validators = {
    // Country code validation (ISO 3166-1 alpha-3)
    countryCode: param('countryCode')
        .isLength({ min: 3, max: 3 })
        .isUppercase()
        .matches(/^[A-Z]{3}$/)
        .withMessage('Country code must be a valid ISO 3166-1 alpha-3 code (e.g., USA, CHN)'),
    
    // Year validation
    year: query('year')
        .optional()
        .isInt({ min: 1950, max: 2100 })
        .withMessage('Year must be between 1950 and 2100'),
    
    // Year range validation
    yearRange: [
        query('startYear')
            .optional()
            .isInt({ min: 1950, max: 2100 })
            .withMessage('Start year must be between 1950 and 2100'),
        query('endYear')
            .optional()
            .isInt({ min: 1950, max: 2100 })
            .withMessage('End year must be between 1950 and 2100'),
        query('endYear')
            .optional()
            .custom((value, { req }) => {
                if (req.query.startYear && parseInt(value) < parseInt(req.query.startYear)) {
                    throw new Error('End year must be greater than or equal to start year');
                }
                return true;
            })
    ],
    
    // Pagination validation
    pagination: [
        query('page')
            .optional()
            .isInt({ min: 1 })
            .withMessage('Page must be a positive integer'),
        query('limit')
            .optional()
            .isInt({ min: 1, max: 1000 })
            .withMessage('Limit must be between 1 and 1000')
    ],
    
    // Dataset ID validation
    datasetId: param('datasetId')
        .isString()
        .trim()
        .isLength({ min: 1, max: 100 })
        .matches(/^[a-zA-Z0-9_-]+$/)
        .withMessage('Dataset ID must be alphanumeric with underscores and hyphens only'),
    
    // Search query validation
    searchQuery: query('q')
        .optional()
        .isString()
        .trim()
        .isLength({ min: 1, max: 200 })
        .withMessage('Search query must be between 1 and 200 characters'),
    
    // Email validation (for contact forms)
    email: body('email')
        .optional()
        .isEmail()
        .normalizeEmail()
        .withMessage('Invalid email address format'),
    
    // URL validation
    url: body('url')
        .optional()
        .isURL({ protocols: ['http', 'https'], require_protocol: true })
        .withMessage('Invalid URL format')
};

// ============================================================================
// SECURITY HEADERS (Helmet Configuration)
// ============================================================================

const helmetConfig = helmet({
    // Content Security Policy
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: [
                "'self'",
                "'unsafe-inline'", // Required for some chart libraries
                'https://cdn.jsdelivr.net',
                'https://unpkg.com'
            ],
            styleSrc: [
                "'self'",
                "'unsafe-inline'",
                'https://fonts.googleapis.com',
                'https://cdn.jsdelivr.net'
            ],
            imgSrc: [
                "'self'",
                'data:',
                'blob:',
                'https://*.tile.openstreetmap.org',
                'https://*.basemaps.cartocdn.com'
            ],
            fontSrc: [
                "'self'",
                'https://fonts.gstatic.com'
            ],
            connectSrc: [
                "'self'",
                'https://api.climate-data-platform.org',
                'wss://realtime.climate-data-platform.org'
            ],
            mediaSrc: ["'self'"],
            objectSrc: ["'none'"],
            frameSrc: ["'none'"],
            upgradeInsecureRequests: []
        }
    },
    
    // HTTP Strict Transport Security (HSTS)
    hsts: {
        maxAge: 31536000, // 1 year
        includeSubDomains: true,
        preload: true
    },
    
    // X-Frame-Options (Clickjacking protection)
    frameguard: {
        action: 'deny' // Prevent framing entirely
    },
    
    // X-Content-Type-Options
    noSniff: true,
    
    // X-XSS-Protection (legacy, but still useful)
    xssFilter: true,
    
    // Referrer Policy
    referrerPolicy: {
        policy: 'strict-origin-when-cross-origin'
    },
    
    // Permissions Policy
    permissionsPolicy: {
        features: {
            geolocation: ["'self'"],
            camera: ["'none'"],
            microphone: ["'none'"],
            payment: ["'none'"],
            usb: ["'none'"],
            magnetometer: ["'none'"],
            gyroscope: ["'none'"]
        }
    },
    
    // Cross-Origin policies
    crossOriginEmbedderPolicy: false, // Disabled for compatibility with external resources
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    
    // DNS Prefetch Control
    dnsPrefetchControl: { allow: false }
});

// ============================================================================
// HTTPS ENFORCEMENT
// ============================================================================

const enforceHTTPS = (req, res, next) => {
    // Skip for localhost/development
    if (req.hostname === 'localhost' || req.hostname === '127.0.0.1') {
        return next();
    }
    
    // Check for HTTPS
    const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
    
    if (!isSecure) {
        // Redirect to HTTPS
        const httpsUrl = `https://${req.hostname}${req.url}`;
        return res.redirect(301, httpsUrl);
    }
    
    // Add HSTS header manually as backup
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    
    next();
};

// ============================================================================
// REQUEST ID & SECURITY LOGGING
// ============================================================================

const requestIdMiddleware = (req, res, next) => {
    // Generate or use existing request ID
    req.id = req.headers['x-request-id'] || 
             req.headers['x-correlation-id'] || 
             crypto.randomUUID();
    
    // Add to response headers
    res.setHeader('X-Request-ID', req.id);
    
    // Add timestamp
    req.timestamp = new Date().toISOString();
    
    next();
};

// Security logging
const securityLogger = (req, res, next) => {
    // Log security-relevant events
    const logSecurityEvent = (event, details = {}) => {
        console.log(JSON.stringify({
            timestamp: new Date().toISOString(),
            event,
            requestId: req.id,
            ip: req.ip,
            userAgent: req.headers['user-agent'],
            origin: req.headers.origin,
            ...details
        }));
    };
    
    req.logSecurityEvent = logSecurityEvent;
    
    // Log suspicious activity
    const suspiciousPatterns = [
        /\.\./, // Path traversal
        /<script/i, // XSS attempt
        /union\s+select/i, // SQL injection
        /\/etc\/passwd/, // File access attempt
        /\.env/, // Environment file access
        /config\.json/ // Config file access
    ];
    
    const url = req.url.toLowerCase();
    for (const pattern of suspiciousPatterns) {
        if (pattern.test(url)) {
            logSecurityEvent('SUSPICIOUS_REQUEST', {
                pattern: pattern.toString(),
                url: req.url
            });
            break;
        }
    }
    
    next();
};

// API usage logging (async)
const logApiUsage = async (req, apiKey) => {
    // In production, send to analytics/logging service
    const logEntry = {
        timestamp: new Date().toISOString(),
        requestId: req.id,
        apiKey: apiKey.substring(0, 10) + '...', // Partial key for privacy
        endpoint: req.path,
        method: req.method,
        ip: req.ip,
        userAgent: req.headers['user-agent']
    };
    
    // Send to logging service (fire and forget)
    console.log('API_USAGE:', JSON.stringify(logEntry));
};

// ============================================================================
// ERROR HANDLING
// ============================================================================

const securityErrorHandler = (err, req, res, next) => {
    // Log security errors
    console.error('Security Error:', {
        timestamp: new Date().toISOString(),
        requestId: req.id,
        error: err.message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
    
    // Don't leak error details in production
    const message = process.env.NODE_ENV === 'production' 
        ? 'An error occurred processing your request.' 
        : err.message;
    
    res.status(err.status || 500).json({
        error: 'Internal Server Error',
        message,
        requestId: req.id,
        timestamp: new Date().toISOString()
    });
};

// ============================================================================
// EXPORTS
// ============================================================================

module.exports = {
    // Authentication
    apiKeyAuth,
    optionalApiKeyAuth,
    API_KEYS,
    
    // Validation
    sanitizeInput,
    handleValidationErrors,
    validators,
    
    // Security headers
    helmetConfig,
    
    // HTTPS
    enforceHTTPS,
    
    // Logging
    requestIdMiddleware,
    securityLogger,
    
    // Error handling
    securityErrorHandler,
    
    // Combined security middleware stack
    securityStack: [
        requestIdMiddleware,
        securityLogger,
        helmetConfig,
        enforceHTTPS,
        sanitizeInput
    ]
};
