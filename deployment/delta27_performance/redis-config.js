/**
 * Redis Configuration for US Economic Indicators Dashboard
 * Performance Optimization - Caching Layer Configuration
 * 
 * @author Agent Delta-27 (Performance Optimizer)
 * @version 1.0.0
 */

const redis = require('redis');
const { promisify } = require('util');

// ============================================
// Redis Connection Configuration
// ============================================

const REDIS_CONFIG = {
  // Connection Settings
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  db: process.env.REDIS_DB || 0,
  
  // Connection Pool Settings
  connectionPool: {
    min: 2,
    max: 20,
    acquireTimeoutMillis: 3000,
    createTimeoutMillis: 3000,
    destroyTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    reapIntervalMillis: 1000,
    createRetryIntervalMillis: 100
  },
  
  // Retry Strategy
  retry_strategy: (options) => {
    if (options.error && options.error.code === 'ECONNREFUSED') {
      console.error('Redis server connection refused');
      return new Error('Redis server connection refused');
    }
    if (options.total_retry_time > 1000 * 60 * 60) {
      return new Error('Retry time exhausted');
    }
    if (options.attempt > 10) {
      return undefined;
    }
    return Math.min(options.attempt * 100, 3000);
  },
  
  // Performance Settings
  socket_keepalive: true,
  socket_initial_delay: 30000,
  enable_offline_queue: true,
  max_attempts: 10,
  connect_timeout: 10000
};

// ============================================
// Cache TTL Configuration (Time To Live)
// ============================================

const CACHE_TTL = {
  // Rankings: 1 hour (3600 seconds)
  // High-frequency updates, relatively stable data
  RANKINGS: {
    default: 3600,
    gdp: 3600,
    unemployment: 1800,      // More volatile, shorter cache
    inflation: 1800,
    population: 7200,        // Less volatile, longer cache
    education: 7200,
    healthcare: 3600
  },
  
  // State Details: 30 minutes (1800 seconds)
  // Individual state data, moderate change frequency
  STATE_DETAILS: {
    default: 1800,
    overview: 1800,
    demographics: 3600,
    economy: 1800,
    social: 3600
  },
  
  // Historical Data: 24 hours (86400 seconds)
  // Immutable historical records, long cache
  HISTORICAL: {
    default: 86400,
    yearly: 86400,
    quarterly: 43200,        // Semi-annual refresh for quarterly
    monthly: 21600,          // Shorter for recent monthly data
    trends: 86400
  },
  
  // Clusters: 2 hours (7200 seconds)
  // Cluster analysis results, moderate computation cost
  CLUSTERS: {
    default: 7200,
    economic: 7200,
    demographic: 7200,
    regional: 10800,         // Regional clusters more stable
    similarity: 3600         // Similarity scores may change
  },
  
  // Additional Cache Categories
  METADATA: {
    indicators: 86400,       // Indicator metadata rarely changes
    states: 86400,           // State list rarely changes
    categories: 86400,
    sources: 86400
  },
  
  SEARCH: {
    results: 600,            // Search results 10 minutes
    suggestions: 300,        // Auto-complete 5 minutes
    filters: 1800            // Filter options 30 minutes
  },
  
  USER: {
    preferences: 3600,       // User preferences 1 hour
    favorites: 1800,         // Favorites list 30 minutes
    history: 1800            // User history 30 minutes
  }
};

// ============================================
// Cache Key Patterns
// ============================================

const CACHE_KEYS = {
  // Rankings Keys
  RANKINGS: {
    byIndicator: (indicator, year, sort = 'desc') => 
      `rankings:${indicator}:${year}:${sort}`,
    byCategory: (category, year) => 
      `rankings:category:${category}:${year}`,
    topN: (indicator, year, n) => 
      `rankings:top:${n}:${indicator}:${year}`,
    bottomN: (indicator, year, n) => 
      `rankings:bottom:${n}:${indicator}:${year}`,
    comparison: (indicator, year, states) => 
      `rankings:compare:${indicator}:${year}:${states.join(',')}`,
    delta: (indicator, year1, year2) => 
      `rankings:delta:${indicator}:${year1}:${year2}`
  },
  
  // State Detail Keys
  STATE: {
    overview: (stateId) => `state:${stateId}:overview`,
    indicators: (stateId, year) => `state:${stateId}:indicators:${year}`,
    history: (stateId, indicator) => `state:${stateId}:history:${indicator}`,
    rank: (stateId, indicator, year) => `state:${stateId}:rank:${indicator}:${year}`,
    neighbors: (stateId) => `state:${stateId}:neighbors`,
    similar: (stateId, criteria) => `state:${stateId}:similar:${criteria}`
  },
  
  // Historical Data Keys
  HISTORICAL: {
    timeSeries: (indicator, stateId, startYear, endYear) => 
      `historical:ts:${indicator}:${stateId}:${startYear}:${endYear}`,
    national: (indicator, year) => 
      `historical:national:${indicator}:${year}`,
    aggregate: (indicator, year, aggregation) => 
      `historical:agg:${indicator}:${year}:${aggregation}`,
    trends: (indicator, period) => 
      `historical:trends:${indicator}:${period}`
  },
  
  // Cluster Keys
  CLUSTERS: {
    byMethod: (method, year, features) => 
      `clusters:${method}:${year}:${features.join(',')}`,
    membership: (clusterId, year) => 
      `clusters:members:${clusterId}:${year}`,
    centroid: (clusterId, year) => 
      `clusters:centroid:${clusterId}:${year}`,
    silhouette: (method, year) => 
      `clusters:silhouette:${method}:${year}`,
    dendrogram: (year, linkage) => 
      `clusters:dendrogram:${year}:${linkage}`
  },
  
  // Metadata Keys
  METADATA: {
    indicators: 'meta:indicators',
    indicatorDetail: (indicatorId) => `meta:indicator:${indicatorId}`,
    states: 'meta:states',
    stateDetail: (stateId) => `meta:state:${stateId}`,
    categories: 'meta:categories',
    years: 'meta:years',
    sources: 'meta:sources'
  },
  
  // Search Keys
  SEARCH: {
    query: (query, filters) => `search:${query}:${JSON.stringify(filters)}`,
    suggestions: (prefix) => `search:suggest:${prefix}`,
    popular: 'search:popular'
  },
  
  // Rate Limiting Keys
  RATE_LIMIT: {
    api: (clientId) => `ratelimit:api:${clientId}`,
    user: (userId) => `ratelimit:user:${userId}`
  },
  
  // Session Keys
  SESSION: {
    user: (sessionId) => `session:${sessionId}`
  }
};

// ============================================
// Cache Invalidation Patterns
// ============================================

const INVALIDATION_PATTERNS = {
  // Invalidate all rankings for a specific indicator
  invalidateRankings: (indicator) => `rankings:${indicator}:*`,
  
  // Invalidate all data for a specific state
  invalidateState: (stateId) => `state:${stateId}:*`,
  
  // Invalidate all historical data for a year
  invalidateYear: (year) => `*:*:${year}*`,
  
  // Invalidate all clusters
  invalidateClusters: () => 'clusters:*',
  
  // Invalidate search cache
  invalidateSearch: () => 'search:*'
};

// ============================================
// Redis Client Factory
// ============================================

class RedisClient {
  constructor(config = REDIS_CONFIG) {
    this.client = redis.createClient(config);
    this.setupPromisifiedMethods();
    this.setupEventHandlers();
  }
  
  setupPromisifiedMethods() {
    this.get = promisify(this.client.get).bind(this.client);
    this.set = promisify(this.client.set).bind(this.client);
    this.setex = promisify(this.client.setex).bind(this.client);
    this.del = promisify(this.client.del).bind(this.client);
    this.keys = promisify(this.client.keys).bind(this.client);
    this.exists = promisify(this.client.exists).bind(this.client);
    this.expire = promisify(this.client.expire).bind(this.client);
    this.ttl = promisify(this.client.ttl).bind(this.client);
    this.mget = promisify(this.client.mget).bind(this.client);
    this.mset = promisify(this.client.mset).bind(this.client);
    
    // Hash operations
    this.hget = promisify(this.client.hget).bind(this.client);
    this.hset = promisify(this.client.hset).bind(this.client);
    this.hgetall = promisify(this.client.hgetall).bind(this.client);
    this.hdel = promisify(this.client.hdel).bind(this.client);
    this.hkeys = promisify(this.client.hkeys).bind(this.client);
    
    // List operations
    this.lpush = promisify(this.client.lpush).bind(this.client);
    this.rpush = promisify(this.client.rpush).bind(this.client);
    this.lrange = promisify(this.client.lrange).bind(this.client);
    this.ltrim = promisify(this.client.ltrim).bind(this.client);
    
    // Set operations
    this.sadd = promisify(this.client.sadd).bind(this.client);
    this.smembers = promisify(this.client.smembers).bind(this.client);
    this.srem = promisify(this.client.srem).bind(this.client);
    
    // Sorted set operations
    this.zadd = promisify(this.client.zadd).bind(this.client);
    this.zrange = promisify(this.client.zrange).bind(this.client);
    this.zrevrange = promisify(this.client.zrevrange).bind(this.client);
    this.zrem = promisify(this.client.zrem).bind(this.client);
    this.zscore = promisify(this.client.zscore).bind(this.client);
    
    // Pub/Sub
    this.publish = promisify(this.client.publish).bind(this.client);
    this.subscribe = promisify(this.client.subscribe).bind(this.client);
  }
  
  setupEventHandlers() {
    this.client.on('connect', () => {
      console.log('Redis client connected');
    });
    
    this.client.on('ready', () => {
      console.log('Redis client ready');
    });
    
    this.client.on('error', (err) => {
      console.error('Redis client error:', err);
    });
    
    this.client.on('reconnecting', () => {
      console.log('Redis client reconnecting...');
    });
    
    this.client.on('end', () => {
      console.log('Redis client connection closed');
    });
  }
  
  // ============================================
  // Cache Helper Methods
  // ============================================
  
  /**
   * Get cached data with automatic JSON parsing
   */
  async getCached(key) {
    try {
      const data = await this.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error(`Cache get error for key ${key}:`, error);
      return null;
    }
  }
  
  /**
   * Set cached data with automatic JSON stringification
   */
  async setCached(key, data, ttlSeconds = CACHE_TTL.RANKINGS.default) {
    try {
      const serialized = JSON.stringify(data);
      await this.setex(key, ttlSeconds, serialized);
      return true;
    } catch (error) {
      console.error(`Cache set error for key ${key}:`, error);
      return false;
    }
  }
  
  /**
   * Get or set cache with callback
   */
  async getOrSet(key, callback, ttlSeconds = CACHE_TTL.RANKINGS.default) {
    const cached = await this.getCached(key);
    if (cached !== null) {
      return cached;
    }
    
    const data = await callback();
    if (data !== null && data !== undefined) {
      await this.setCached(key, data, ttlSeconds);
    }
    return data;
  }
  
  /**
   * Invalidate cache by pattern (uses KEYS command - use carefully in production)
   */
  async invalidatePattern(pattern) {
    try {
      const keys = await this.keys(pattern);
      if (keys.length > 0) {
        await this.del(...keys);
        console.log(`Invalidated ${keys.length} keys matching pattern: ${pattern}`);
      }
      return keys.length;
    } catch (error) {
      console.error(`Cache invalidation error for pattern ${pattern}:`, error);
      return 0;
    }
  }
  
  /**
   * Get cache statistics
   */
  async getStats() {
    try {
      const info = await promisify(this.client.info).bind(this.client)();
      return {
        info: this.parseInfo(info),
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Cache stats error:', error);
      return null;
    }
  }
  
  parseInfo(info) {
    const stats = {};
    const lines = info.split('\r\n');
    for (const line of lines) {
      if (line.includes(':')) {
        const [key, value] = line.split(':');
        stats[key] = value;
      }
    }
    return stats;
  }
  
  /**
   * Close connection
   */
  async quit() {
    await promisify(this.client.quit).bind(this.client)();
  }
}

// ============================================
// Cache Manager Class
// ============================================

class CacheManager {
  constructor() {
    this.redis = new RedisClient();
    this.hitCount = 0;
    this.missCount = 0;
  }
  
  /**
   * Get rankings data from cache or source
   */
  async getRankings(indicator, year, options = {}) {
    const key = CACHE_KEYS.RANKINGS.byIndicator(indicator, year, options.sort);
    const ttl = CACHE_TTL.RANKINGS[indicator] || CACHE_TTL.RANKINGS.default;
    
    return this.getOrTrack(key, async () => {
      // Fetch from database
      return await this.fetchRankingsFromDB(indicator, year, options);
    }, ttl);
  }
  
  /**
   * Get state details from cache or source
   */
  async getStateDetails(stateId, section = 'overview') {
    const key = CACHE_KEYS.STATE[section](stateId);
    const ttl = CACHE_TTL.STATE_DETAILS[section] || CACHE_TTL.STATE_DETAILS.default;
    
    return this.getOrTrack(key, async () => {
      return await this.fetchStateFromDB(stateId, section);
    }, ttl);
  }
  
  /**
   * Get historical data from cache or source
   */
  async getHistoricalData(indicator, stateId, startYear, endYear) {
    const key = CACHE_KEYS.HISTORICAL.timeSeries(indicator, stateId, startYear, endYear);
    const ttl = CACHE_TTL.HISTORICAL.default;
    
    return this.getOrTrack(key, async () => {
      return await this.fetchHistoricalFromDB(indicator, stateId, startYear, endYear);
    }, ttl);
  }
  
  /**
   * Get cluster data from cache or source
   */
  async getClusters(method, year, features) {
    const key = CACHE_KEYS.CLUSTERS.byMethod(method, year, features);
    const ttl = CACHE_TTL.CLUSTERS[method] || CACHE_TTL.CLUSTERS.default;
    
    return this.getOrTrack(key, async () => {
      return await this.fetchClustersFromDB(method, year, features);
    }, ttl);
  }
  
  /**
   * Track cache hit/miss statistics
   */
  async getOrTrack(key, callback, ttl) {
    const cached = await this.redis.getCached(key);
    
    if (cached !== null) {
      this.hitCount++;
      return cached;
    }
    
    this.missCount++;
    const data = await callback();
    
    if (data !== null && data !== undefined) {
      await this.redis.setCached(key, data, ttl);
    }
    
    return data;
  }
  
  /**
   * Get cache hit rate
   */
  getHitRate() {
    const total = this.hitCount + this.missCount;
    return total > 0 ? (this.hitCount / total) * 100 : 0;
  }
  
  /**
   * Reset statistics
   */
  resetStats() {
    this.hitCount = 0;
    this.missCount = 0;
  }
  
  // Placeholder methods - implement with actual database calls
  async fetchRankingsFromDB(indicator, year, options) {
    // Implementation in database layer
    return null;
  }
  
  async fetchStateFromDB(stateId, section) {
    // Implementation in database layer
    return null;
  }
  
  async fetchHistoricalFromDB(indicator, stateId, startYear, endYear) {
    // Implementation in database layer
    return null;
  }
  
  async fetchClustersFromDB(method, year, features) {
    // Implementation in database layer
    return null;
  }
}

// ============================================
// Export Configuration
// ============================================

module.exports = {
  REDIS_CONFIG,
  CACHE_TTL,
  CACHE_KEYS,
  INVALIDATION_PATTERNS,
  RedisClient,
  CacheManager
};
