/**
 * Rate Limiter Configuration
 * Agent Delta-26: Security Implementation
 * 
 * Implements tiered rate limiting:
 * - Standard tier: 1000 requests/hour
 * - Premium tier: 10,000 requests/hour
 * - Burst protection with sliding window
 */

const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis');
const redis = require('redis');

// Redis client for distributed rate limiting
const redisClient = redis.createClient({
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD,
    tls: process.env.REDIS_TLS === 'true' ? {} : undefined,
    retry_strategy: (options) => {
        if (options.error && options.error.code === 'ECONNREFUSED') {
            return new Error('Redis server connection refused');
        }
        if (options.total_retry_time > 1000 * 60 * 60) {
            return new Error('Retry time exhausted');
        }
        if (options.attempt > 10) {
            return undefined;
        }
        return Math.min(options.attempt * 100, 3000);
    }
});

// Standard tier rate limiter: 1000 requests/hour
const standardRateLimiter = rateLimit({
    store: new RedisStore({
        client: redisClient,
        prefix: 'rl:std:',
        // Custom key generator includes user tier
        keyGenerator: (req) => {
            return `${req.ip}:${req.user?.tier || 'standard'}`;
        }
    }),
    windowMs: 60 * 60 * 1000, // 1 hour window
    max: 1000, // 1000 requests per hour for standard tier
    message: {
        error: 'Rate limit exceeded',
        message: 'You have exceeded the 1000 requests per hour limit for your tier.',
        tier: 'standard',
        retryAfter: '1 hour',
        upgradeUrl: '/api/upgrade'
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    handler: (req, res, next, options) => {
        res.status(429).json({
            ...options.message,
            timestamp: new Date().toISOString(),
            requestId: req.id
        });
    },
    skip: (req) => {
        // Skip rate limiting for health checks and internal services
        return req.path === '/health' || req.path === '/ready' || req.ip === '127.0.0.1';
    }
});

// Premium tier rate limiter: 10,000 requests/hour
const premiumRateLimiter = rateLimit({
    store: new RedisStore({
        client: redisClient,
        prefix: 'rl:prem:',
        keyGenerator: (req) => {
            return `${req.ip}:premium`;
        }
    }),
    windowMs: 60 * 60 * 1000, // 1 hour window
    max: 10000, // 10,000 requests per hour for premium tier
    message: {
        error: 'Rate limit exceeded',
        message: 'You have exceeded the 10,000 requests per hour limit for premium tier.',
        tier: 'premium',
        retryAfter: '1 hour',
        contactSupport: '/support'
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next, options) => {
        res.status(429).json({
            ...options.message,
            timestamp: new Date().toISOString(),
            requestId: req.id
        });
    }
});

// Burst protection - stricter limits for short windows
const burstLimiter = rateLimit({
    store: new RedisStore({
        client: redisClient,
        prefix: 'rl:burst:'
    }),
    windowMs: 10 * 1000, // 10 second window
    max: 20, // Max 20 requests per 10 seconds (burst protection)
    message: {
        error: 'Burst limit exceeded',
        message: 'Too many requests in a short time period. Please slow down.',
        retryAfter: '10 seconds'
    },
    standardHeaders: true,
    legacyHeaders: false
});

// Tier selector middleware
const tieredRateLimiter = (req, res, next) => {
    const tier = req.user?.tier || req.headers['x-api-tier'] || 'standard';
    
    // Apply burst protection to all requests
    burstLimiter(req, res, (err) => {
        if (err) return next(err);
        
        // Apply tier-specific rate limiter
        if (tier === 'premium') {
            premiumRateLimiter(req, res, next);
        } else {
            standardRateLimiter(req, res, next);
        }
    });
};

// Webhook rate limiter (more permissive for integrations)
const webhookRateLimiter = rateLimit({
    store: new RedisStore({
        client: redisClient,
        prefix: 'rl:webhook:'
    }),
    windowMs: 60 * 1000, // 1 minute window
    max: 100, // 100 webhook calls per minute
    message: {
        error: 'Webhook rate limit exceeded',
        message: 'Too many webhook requests. Please retry with exponential backoff.',
        retryAfter: '1 minute'
    },
    standardHeaders: true,
    legacyHeaders: false
});

// Export rate limiters
module.exports = {
    standardRateLimiter,
    premiumRateLimiter,
    burstLimiter,
    tieredRateLimiter,
    webhookRateLimiter,
    redisClient,
    
    // Utility function to get rate limit status
    getRateLimitStatus: async (identifier, tier = 'standard') => {
        const prefix = tier === 'premium' ? 'rl:prem:' : 'rl:std:';
        const key = `${prefix}${identifier}:${tier}`;
        
        try {
            const ttl = await redisClient.ttl(key);
            const current = await redisClient.get(key);
            const limit = tier === 'premium' ? 10000 : 1000;
            
            return {
                tier,
                limit,
                remaining: Math.max(0, limit - (parseInt(current) || 0)),
                resetTime: ttl > 0 ? new Date(Date.now() + ttl * 1000).toISOString() : null,
                window: '1 hour'
            };
        } catch (error) {
            console.error('Rate limit status error:', error);
            return null;
        }
    }
};
