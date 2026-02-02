/**
 * CORS (Cross-Origin Resource Sharing) Configuration
 * Agent Delta-26: Security Implementation
 * 
 * Implements strict CORS policies with whitelist validation
 * and preflight request handling.
 */

const cors = require('cors');

// Allowed origins whitelist
const allowedOrigins = [
    // Production domains
    'https://climate-data-platform.org',
    'https://www.climate-data-platform.org',
    'https://api.climate-data-platform.org',
    'https://dashboard.climate-data-platform.org',
    
    // Development domains
    'http://localhost:3000',
    'http://localhost:8080',
    'http://localhost:5000',
    'http://127.0.0.1:3000',
    
    // Staging domains
    'https://staging.climate-data-platform.org',
    'https://beta.climate-data-platform.org',
    
    // Partner domains (add as needed)
    'https://unfccc.int',
    'https://www.ipcc.ch',
    'https://data.worldbank.org'
];

// Origin validation function
const originValidator = (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) {
        return callback(null, true);
    }
    
    // Check if origin is in whitelist
    if (allowedOrigins.includes(origin)) {
        return callback(null, true);
    }
    
    // Check for wildcard subdomains
    const isAllowedSubdomain = allowedOrigins.some(allowed => {
        if (allowed.includes('*')) {
            const pattern = new RegExp(allowed.replace(/\*/g, '.*'));
            return pattern.test(origin);
        }
        return false;
    });
    
    if (isAllowedSubdomain) {
        return callback(null, true);
    }
    
    // Log blocked origins for security monitoring
    console.warn(`CORS blocked origin: ${origin}`);
    
    // Return error for blocked origins
    callback(new Error('CORS policy: Origin not allowed'), false);
};

// Base CORS configuration
const corsOptions = {
    origin: originValidator,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-API-Key',
        'X-Requested-With',
        'Accept',
        'Origin',
        'X-Client-Version',
        'X-Correlation-ID'
    ],
    exposedHeaders: [
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
        'X-RateLimit-Reset',
        'X-Request-ID',
        'X-Response-Time'
    ],
    credentials: true, // Allow cookies and authorization headers
    maxAge: 86400, // Cache preflight requests for 24 hours
    preflightContinue: false,
    optionsSuccessStatus: 204
};

// Public API CORS (more permissive for read-only endpoints)
const publicCorsOptions = {
    origin: '*', // Allow all origins for public read-only data
    methods: ['GET', 'HEAD', 'OPTIONS'],
    allowedHeaders: [
        'Content-Type',
        'Accept',
        'X-Requested-With'
    ],
    exposedHeaders: [
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
        'X-Request-ID'
    ],
    credentials: false,
    maxAge: 86400,
    optionsSuccessStatus: 204
};

// Strict CORS for admin endpoints
const adminCorsOptions = {
    origin: (origin, callback) => {
        const adminOrigins = [
            'https://admin.climate-data-platform.org',
            'https://dashboard.climate-data-platform.org',
            'http://localhost:3000' // For development only
        ];
        
        if (!origin || adminOrigins.includes(origin)) {
            callback(null, true);
        } else {
            console.error(`Admin CORS blocked: ${origin}`);
            callback(new Error('Admin access restricted'), false);
        }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-API-Key',
        'X-Admin-Token',
        'X-Request-ID'
    ],
    credentials: true,
    maxAge: 3600, // Shorter cache for admin
    optionsSuccessStatus: 204
};

// Create CORS middleware instances
const corsMiddleware = cors(corsOptions);
const publicCorsMiddleware = cors(publicCorsOptions);
const adminCorsMiddleware = cors(adminCorsOptions);

// Custom CORS error handler
const corsErrorHandler = (err, req, res, next) => {
    if (err.message && err.message.includes('CORS')) {
        res.status(403).json({
            error: 'CORS Policy Violation',
            message: 'The origin is not allowed to access this resource.',
            origin: req.headers.origin || 'unknown',
            timestamp: new Date().toISOString()
        });
    } else {
        next(err);
    }
};

// Dynamic CORS middleware for specific routes
const dynamicCors = (options = {}) => {
    const customOptions = {
        ...corsOptions,
        ...options
    };
    return cors(customOptions);
};

// Export configurations
module.exports = {
    corsMiddleware,
    publicCorsMiddleware,
    adminCorsMiddleware,
    corsErrorHandler,
    dynamicCors,
    corsOptions,
    publicCorsOptions,
    adminCorsOptions,
    allowedOrigins,
    
    // Utility to add origin to whitelist
    addAllowedOrigin: (origin) => {
        if (!allowedOrigins.includes(origin)) {
            allowedOrigins.push(origin);
            console.log(`Added origin to CORS whitelist: ${origin}`);
        }
    },
    
    // Utility to remove origin from whitelist
    removeAllowedOrigin: (origin) => {
        const index = allowedOrigins.indexOf(origin);
        if (index > -1) {
            allowedOrigins.splice(index, 1);
            console.log(`Removed origin from CORS whitelist: ${origin}`);
        }
    }
};
