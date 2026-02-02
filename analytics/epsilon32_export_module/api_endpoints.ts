/**
 * API Endpoints - Epsilon-32 Export System
 * JSON API for data journalists with oEmbed support and usage tracking
 */

import { StateData, IndicatorConfig } from './pdf_generator';

// API Response types
export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: {
    timestamp: string;
    version: string;
    requestId: string;
  };
}

export interface RankingsResponse {
  states: StateData[];
  total: number;
  page: number;
  perPage: number;
}

export interface ComparisonResponse {
  states: StateData[];
  indicators: IndicatorConfig[];
}

export interface oEmbedResponse {
  type: string;
  version: string;
  title?: string;
  author_name?: string;
  author_url?: string;
  provider_name: string;
  provider_url: string;
  cache_age?: number;
  thumbnail_url?: string;
  thumbnail_width?: number;
  thumbnail_height?: number;
  width: number;
  height: number;
  html: string;
}

// CORS configuration
export interface CORSConfig {
  allowedOrigins: string[];
  allowedMethods: string[];
  allowedHeaders: string[];
  maxAge: number;
  credentials: boolean;
}

// Rate limiting
export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

/**
 * API Configuration
 */
export const DEFAULT_CORS_CONFIG: CORSConfig = {
  allowedOrigins: ['*'],
  allowedMethods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
  maxAge: 86400,
  credentials: false
};

export const DEFAULT_RATE_LIMIT: RateLimitConfig = {
  maxRequests: 100,
  windowMs: 60000 // 1 minute
};

/**
 * Usage tracking
 */
interface APICall {
  id: string;
  timestamp: string;
  endpoint: string;
  method: string;
  origin?: string;
  apiKey?: string;
  responseTime: number;
  statusCode: number;
  userAgent?: string;
}

class APITracker {
  private calls: APICall[] = [];
  private maxStorage = 10000;

  track(call: Omit<APICall, 'id' | 'timestamp'>): void {
    const entry: APICall = {
      ...call,
      id: this.generateId(),
      timestamp: new Date().toISOString()
    };
    
    this.calls.push(entry);
    
    if (this.calls.length > this.maxStorage) {
      this.calls = this.calls.slice(-this.maxStorage);
    }
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  getStats(timeWindow?: number): {
    totalCalls: number;
    callsByEndpoint: Record<string, number>;
    averageResponseTime: number;
    errorRate: number;
    uniqueClients: number;
  } {
    let calls = this.calls;
    
    if (timeWindow) {
      const cutoff = Date.now() - timeWindow;
      calls = calls.filter(c => new Date(c.timestamp).getTime() > cutoff);
    }
    
    const callsByEndpoint: Record<string, number> = {};
    const clients = new Set<string>();
    let totalResponseTime = 0;
    let errorCount = 0;
    
    calls.forEach(c => {
      callsByEndpoint[c.endpoint] = (callsByEndpoint[c.endpoint] || 0) + 1;
      totalResponseTime += c.responseTime;
      if (c.statusCode >= 400) errorCount++;
      if (c.apiKey) clients.add(c.apiKey);
    });
    
    return {
      totalCalls: calls.length,
      callsByEndpoint,
      averageResponseTime: calls.length > 0 ? totalResponseTime / calls.length : 0,
      errorRate: calls.length > 0 ? (errorCount / calls.length) * 100 : 0,
      uniqueClients: clients.size
    };
  }

  getCalls(filters?: {
    endpoint?: string;
    apiKey?: string;
    startTime?: Date;
    endTime?: Date;
  }): APICall[] {
    let filtered = this.calls;
    
    if (filters?.endpoint) {
      filtered = filtered.filter(c => c.endpoint === filters.endpoint);
    }
    
    if (filters?.apiKey) {
      filtered = filtered.filter(c => c.apiKey === filters.apiKey);
    }
    
    if (filters?.startTime) {
      filtered = filtered.filter(c => new Date(c.timestamp) >= filters.startTime!);
    }
    
    if (filters?.endTime) {
      filtered = filtered.filter(c => new Date(c.timestamp) <= filters.endTime!);
    }
    
    return filtered;
  }
}

export const apiTracker = new APITracker();

/**
 * CORS Headers generator
 */
export function generateCORSHeaders(
  origin: string,
  config: CORSConfig = DEFAULT_CORS_CONFIG
): Record<string, string> {
  const allowedOrigin = config.allowedOrigins.includes('*') || 
    config.allowedOrigins.includes(origin) 
    ? origin 
    : config.allowedOrigins[0] || '';
  
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': config.allowedMethods.join(', '),
    'Access-Control-Allow-Headers': config.allowedHeaders.join(', '),
    'Access-Control-Max-Age': String(config.maxAge),
    ...(config.credentials && { 'Access-Control-Allow-Credentials': 'true' })
  };
}

/**
 * API Key validation
 */
export function validateAPIKey(key: string, validKeys: string[]): boolean {
  return validKeys.includes(key);
}

/**
 * Generate API response
 */
export function createResponse<T>(
  data: T,
  success: boolean = true,
  error?: string
): APIResponse<T> {
  return {
    success,
    data,
    error,
    meta: {
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      requestId: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    }
  };
}

/**
 * API Endpoint Handlers
 */
export const APIEndpoints = {
  
  /**
   * GET /api/v1/rankings
   * Get state rankings with optional filtering
   */
  getRankings: (
    states: StateData[],
    query: {
      limit?: string;
      offset?: string;
      region?: string;
      minScore?: string;
      sortBy?: 'rank' | 'score' | 'name';
      sortOrder?: 'asc' | 'desc';
    }
  ): APIResponse<RankingsResponse> => {
    let result = [...states];
    
    // Apply filters
    if (query.region) {
      result = result.filter(s => s.region === query.region);
    }
    
    if (query.minScore) {
      const minScore = parseFloat(query.minScore);
      result = result.filter(s => s.score >= minScore);
    }
    
    // Apply sorting
    const sortBy = query.sortBy || 'rank';
    const sortOrder = query.sortOrder || 'asc';
    
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'rank':
          comparison = a.rank - b.rank;
          break;
        case 'score':
          comparison = b.score - a.score;
          break;
        case 'name':
          comparison = a.stateName.localeCompare(b.stateName);
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    
    // Apply pagination
    const limit = parseInt(query.limit || '50');
    const offset = parseInt(query.offset || '0');
    const paginated = result.slice(offset, offset + limit);
    
    return createResponse({
      states: paginated,
      total: result.length,
      page: Math.floor(offset / limit) + 1,
      perPage: limit
    });
  },

  /**
   * GET /api/v1/states/:code
   * Get single state details
   */
  getState: (
    states: StateData[],
    stateCode: string
  ): APIResponse<StateData> => {
    const state = states.find(s => 
      s.stateCode.toLowerCase() === stateCode.toLowerCase()
    );
    
    if (!state) {
      return createResponse(null as any, false, `State ${stateCode} not found`);
    }
    
    return createResponse(state);
  },

  /**
   * GET /api/v1/compare
   * Compare multiple states
   */
  getComparison: (
    states: StateData[],
    indicators: IndicatorConfig[],
    query: {
      states: string;
      indicators?: string;
    }
  ): APIResponse<ComparisonResponse> => {
    const stateCodes = query.states.split(',').map(s => s.trim().toUpperCase());
    const selectedStates = states.filter(s => 
      stateCodes.includes(s.stateCode.toUpperCase())
    );
    
    if (selectedStates.length === 0) {
      return createResponse(null as any, false, 'No valid states provided');
    }
    
    let selectedIndicators = indicators;
    if (query.indicators) {
      const indicatorKeys = query.indicators.split(',').map(i => i.trim());
      selectedIndicators = indicators.filter(i => indicatorKeys.includes(i.key));
    }
    
    return createResponse({
      states: selectedStates,
      indicators: selectedIndicators
    });
  },

  /**
   * GET /api/v1/indicators
   * Get all indicator definitions
   */
  getIndicators: (
    indicators: IndicatorConfig[],
    query: { category?: string }
  ): APIResponse<IndicatorConfig[]> => {
    let result = indicators;
    
    if (query.category) {
      result = result.filter(i => i.category === query.category);
    }
    
    return createResponse(result);
  },

  /**
   * GET /api/v1/map
   * Get map data for choropleth
   */
  getMapData: (
    states: StateData[],
    query: { indicator: string }
  ): APIResponse<{ values: Record<string, number> }> => {
    const values: Record<string, number> = {};
    
    states.forEach(state => {
      const value = state.indicators[query.indicator];
      if (typeof value === 'number') {
        values[state.stateCode] = value;
      }
    });
    
    return createResponse({ values });
  },

  /**
   * GET /api/v1/trends
   * Get trend data for states
   */
  getTrends: (
    states: StateData[],
    query: {
      state?: string;
      indicator: string;
      period?: string;
    }
  ): APIResponse<{
    stateCode: string;
    indicator: string;
    current: number;
    previous: number;
    change: number;
    trend: 'up' | 'down' | 'stable';
  }[]> => {
    // Mock trend data - would be replaced with actual time series
    const result = states.map(s => {
      const current = s.indicators[query.indicator] as number || 0;
      const previous = current * (0.9 + Math.random() * 0.2);
      const change = current - previous;
      
      return {
        stateCode: s.stateCode,
        indicator: query.indicator,
        current,
        previous,
        change,
        trend: change > 0.01 ? 'up' as const : change < -0.01 ? 'down' as const : 'stable' as const
      };
    });
    
    if (query.state) {
      return createResponse(result.filter(r => 
        r.stateCode.toLowerCase() === query.state!.toLowerCase()
      ));
    }
    
    return createResponse(result);
  },

  /**
   * GET /oembed
   * oEmbed endpoint for widget embedding
   */
  getOEmbed: (
    query: {
      url: string;
      maxwidth?: string;
      maxheight?: string;
      format?: string;
    }
  ): APIResponse<oEmbedResponse> => {
    const width = Math.min(parseInt(query.maxwidth || '800'), 800);
    const height = Math.min(parseInt(query.maxheight || '500'), 500);
    
    // Parse URL to determine widget type
    const url = new URL(query.url);
    const widgetType = url.searchParams.get('type') || 'ranking';
    const widgetTitle = url.searchParams.get('title') || 'State Analytics Widget';
    
    const embedUrl = `https://analytics.example.com/embed${url.search}`;
    
    const oEmbed: oEmbedResponse = {
      type: 'rich',
      version: '1.0',
      title: widgetTitle,
      provider_name: 'State Analytics Dashboard',
      provider_url: 'https://analytics.example.com',
      width,
      height,
      html: `<iframe src="${embedUrl}" width="${width}" height="${height}" frameborder="0" allowfullscreen></iframe>`,
      cache_age: 3600
    };
    
    return createResponse(oEmbed);
  },

  /**
   * GET /api/v1/stats
   * Get API usage statistics
   */
  getStats: (apiKey?: string): APIResponse<{
    calls: ReturnType<typeof apiTracker.getStats>;
    quota: {
      used: number;
      limit: number;
      resetTime: string;
    };
  }> => {
    const stats = apiTracker.getStats(86400000); // Last 24 hours
    
    return createResponse({
      calls: stats,
      quota: {
        used: stats.totalCalls,
        limit: DEFAULT_RATE_LIMIT.maxRequests * 24 * 60, // Daily limit
        resetTime: new Date(Date.now() + 86400000).toISOString()
      }
    });
  }
};

/**
 * Express.js style middleware for API routes
 */
export function createAPIMiddleware(
  states: StateData[],
  indicators: IndicatorConfig[],
  config?: {
    cors?: CORSConfig;
    requireAuth?: boolean;
    validAPIKeys?: string[];
  }
) {
  return {
    // CORS middleware
    cors: (req: any, res: any, next: any) => {
      const origin = req.headers.origin || '';
      const corsHeaders = generateCORSHeaders(origin, config?.cors);
      
      Object.entries(corsHeaders).forEach(([key, value]) => {
        res.setHeader(key, value);
      });
      
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      
      next();
    },

    // Auth middleware
    auth: (req: any, res: any, next: any) => {
      if (!config?.requireAuth) {
        next();
        return;
      }
      
      const apiKey = req.headers['x-api-key'];
      
      if (!apiKey) {
        res.status(401).json(createResponse(null, false, 'API key required'));
        return;
      }
      
      if (config.validAPIKeys && !validateAPIKey(apiKey, config.validAPIKeys)) {
        res.status(403).json(createResponse(null, false, 'Invalid API key'));
        return;
      }
      
      next();
    },

    // Tracking middleware
    track: (req: any, res: any, next: any) => {
      const startTime = performance.now();
      
      res.on('finish', () => {
        apiTracker.track({
          endpoint: req.path,
          method: req.method,
          origin: req.headers.origin,
          apiKey: req.headers['x-api-key'],
          responseTime: performance.now() - startTime,
          statusCode: res.statusCode,
          userAgent: req.headers['user-agent']
        });
      });
      
      next();
    },

    // Route handlers
    routes: {
      rankings: (req: any, res: any) => {
        const response = APIEndpoints.getRankings(states, req.query);
        res.json(response);
      },
      
      state: (req: any, res: any) => {
        const response = APIEndpoints.getState(states, req.params.code);
        res.json(response);
      },
      
      compare: (req: any, res: any) => {
        const response = APIEndpoints.getComparison(states, indicators, req.query);
        res.json(response);
      },
      
      indicators: (req: any, res: any) => {
        const response = APIEndpoints.getIndicators(indicators, req.query);
        res.json(response);
      },
      
      map: (req: any, res: any) => {
        const response = APIEndpoints.getMapData(states, req.query);
        res.json(response);
      },
      
      trends: (req: any, res: any) => {
        const response = APIEndpoints.getTrends(states, req.query);
        res.json(response);
      },
      
      oembed: (req: any, res: any) => {
        const response = APIEndpoints.getOEmbed(req.query);
        res.json(response);
      },
      
      stats: (req: any, res: any) => {
        const response = APIEndpoints.getStats(req.headers['x-api-key']);
        res.json(response);
      }
    }
  };
}

/**
 * API Documentation
 */
export const API_DOCUMENTATION = {
  version: '1.0.0',
  baseUrl: 'https://api.analytics.example.com/v1',
  endpoints: [
    {
      path: '/rankings',
      method: 'GET',
      description: 'Get state rankings with filtering and pagination',
      parameters: [
        { name: 'limit', type: 'integer', default: 50, description: 'Number of results' },
        { name: 'offset', type: 'integer', default: 0, description: 'Pagination offset' },
        { name: 'region', type: 'string', description: 'Filter by region' },
        { name: 'minScore', type: 'number', description: 'Minimum score filter' },
        { name: 'sortBy', type: 'string', enum: ['rank', 'score', 'name'] },
        { name: 'sortOrder', type: 'string', enum: ['asc', 'desc'] }
      ]
    },
    {
      path: '/states/:code',
      method: 'GET',
      description: 'Get details for a specific state'
    },
    {
      path: '/compare',
      method: 'GET',
      description: 'Compare multiple states',
      parameters: [
        { name: 'states', type: 'string', required: true, description: 'Comma-separated state codes' },
        { name: 'indicators', type: 'string', description: 'Comma-separated indicator keys' }
      ]
    },
    {
      path: '/indicators',
      method: 'GET',
      description: 'Get all indicator definitions',
      parameters: [
        { name: 'category', type: 'string', description: 'Filter by category' }
      ]
    },
    {
      path: '/map',
      method: 'GET',
      description: 'Get map data for choropleth visualization',
      parameters: [
        { name: 'indicator', type: 'string', required: true }
      ]
    },
    {
      path: '/trends',
      method: 'GET',
      description: 'Get trend data for states',
      parameters: [
        { name: 'state', type: 'string', description: 'State code' },
        { name: 'indicator', type: 'string', required: true },
        { name: 'period', type: 'string', description: 'Time period' }
      ]
    },
    {
      path: '/oembed',
      method: 'GET',
      description: 'oEmbed endpoint for widget embedding',
      parameters: [
        { name: 'url', type: 'string', required: true },
        { name: 'maxwidth', type: 'integer' },
        { name: 'maxheight', type: 'integer' },
        { name: 'format', type: 'string', enum: ['json', 'xml'] }
      ]
    },
    {
      path: '/stats',
      method: 'GET',
      description: 'Get API usage statistics (requires auth)'
    }
  ],
  authentication: {
    type: 'API Key',
    header: 'X-API-Key',
    description: 'Include your API key in the X-API-Key header'
  },
  rateLimit: {
    requests: 100,
    window: '1 minute',
    header: 'X-RateLimit-Remaining'
  }
};

export default {
  APIEndpoints,
  createAPIMiddleware,
  apiTracker,
  generateCORSHeaders,
  validateAPIKey,
  createResponse,
  API_DOCUMENTATION,
  DEFAULT_CORS_CONFIG,
  DEFAULT_RATE_LIMIT
};
