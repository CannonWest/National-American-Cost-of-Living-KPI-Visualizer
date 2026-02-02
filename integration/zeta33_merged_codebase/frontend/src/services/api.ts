/**
 * Unified API Service Layer
 * Agent Zeta-33 Integration Layer
 * 
 * Centralized API client for all backend communications.
 * Based on Beta-13 API specification.
 */

import type {
  StateData,
  StateDetail,
  StateComparison,
  ComparisonSummary,
  Indicator,
  IndicatorRanking,
  Cluster,
  SimilarState,
  TrendsResponse,
  ForecastData,
  ApiResponse,
  ApiPagination,
  Region,
  PoliticalLeaning,
  IndicatorType,
} from '../types';

// ============================================================================
// CONFIGURATION
// ============================================================================

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const API_VERSION = 'v1';

// ============================================================================
// HTTP CLIENT
// ============================================================================

interface RequestConfig extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

async function httpClient<T>(endpoint: string, config: RequestConfig = {}): Promise<T> {
  const { params, ...fetchConfig } = config;
  
  // Build URL with query params
  let url = `${API_BASE_URL}/api/${API_VERSION}${endpoint}`;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }
  
  // Default headers
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((fetchConfig.headers as Record<string, string>) || {}),
  };
  
  // Add API key if available
  const apiKey = import.meta.env.VITE_API_KEY;
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }
  
  const response = await fetch(url, {
    ...fetchConfig,
    headers,
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Unknown error' }));
    throw new ApiError(
      error.message || `HTTP ${response.status}: ${response.statusText}`,
      response.status,
      error.code
    );
  }
  
  return response.json();
}

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// ============================================================================
// STATE API
// ============================================================================

export interface ListStatesParams {
  limit?: number;
  cursor?: string;
  region?: Region;
  minPopulation?: number;
  maxPopulation?: number;
  politicalLeaning?: PoliticalLeaning;
  sortBy?: 'name' | 'population' | 'cost_index' | 'median_income' | 'quality_of_life';
  sortOrder?: 'asc' | 'desc';
  includeMetadata?: boolean;
}

export const StateAPI = {
  /**
   * List all states with filtering and pagination
   */
  list: (params?: ListStatesParams) =>
    httpClient<ApiResponse<StateData[]>>('/states', {
      params: {
        limit: params?.limit ?? 20,
        cursor: params?.cursor,
        region: params?.region,
        min_population: params?.minPopulation,
        max_population: params?.maxPopulation,
        political_leaning: params?.politicalLeaning,
        sort_by: params?.sortBy,
        sort_order: params?.sortOrder,
        include_metadata: params?.includeMetadata,
      },
    }),
  
  /**
   * Get detailed information for a specific state
   */
  get: (id: string, includeHistory: boolean = false, years: number = 5) =>
    httpClient<ApiResponse<StateDetail>>(`/states/${id}`, {
      params: { include_history: includeHistory, years },
    }),
  
  /**
   * Compare multiple states
   */
  compare: (stateIds: string[], indicators?: string[], normalize: boolean = true) =>
    httpClient<ApiResponse<{ states: StateComparison[]; summary: ComparisonSummary }>>('/states/compare', {
      params: {
        states: stateIds.join(','),
        indicators: indicators?.join(',') ?? 'all',
        normalize,
      },
    }),
};

// ============================================================================
// INDICATOR API
// ============================================================================

export interface ListIndicatorsParams {
  category?: string;
  includeDescription?: boolean;
}

export interface GetIndicatorRankParams {
  limit?: number;
  order?: 'asc' | 'desc';
  region?: Region;
  includePercentile?: boolean;
}

export const IndicatorAPI = {
  /**
   * List all available indicators
   */
  list: (params?: ListIndicatorsParams) =>
    httpClient<ApiResponse<Indicator[]>>('/indicators', {
      params: {
        category: params?.category,
        include_description: params?.includeDescription ?? true,
      },
    }),
  
  /**
   * Get ranked list for a specific indicator
   */
  getRank: (type: IndicatorType, params?: GetIndicatorRankParams) =>
    httpClient<ApiResponse<{ indicator: Indicator; rankings: IndicatorRanking[] }>>(
      `/indicators/${type}/rank`,
      {
        params: {
          limit: params?.limit ?? 10,
          order: params?.order ?? 'desc',
          region: params?.region,
          include_percentile: params?.includePercentile ?? true,
        },
      }
    ),
};

// ============================================================================
// CLUSTER API
// ============================================================================

export interface ListClustersParams {
  includeStats?: boolean;
  includeStates?: boolean;
}

export interface GetSimilarStatesParams {
  stateId: string;
  limit?: number;
  includeDistance?: boolean;
}

export const ClusterAPI = {
  /**
   * List all ML-generated clusters
   */
  list: (params?: ListClustersParams) =>
    httpClient<ApiResponse<Cluster[]>>('/clusters', {
      params: {
        include_stats: params?.includeStats ?? true,
        include_states: params?.includeStates ?? false,
      },
    }),
  
  /**
   * Find similar states within a cluster
   */
  getSimilar: (clusterId: string, params: GetSimilarStatesParams) =>
    httpClient<ApiResponse<{
      referenceState: { id: string; name: string };
      cluster: { id: string; name: string };
      similarStates: SimilarState[];
    }>>(`/clusters/${clusterId}/similar`, {
      params: {
        state_id: params.stateId,
        limit: params.limit ?? 5,
        include_distance: params.includeDistance ?? true,
      },
    }),
};

// ============================================================================
// TIMELINE/TRENDS API
// ============================================================================

export interface GetTrendsParams {
  states: string[];
  indicators: string[];
  start: number;
  end: number;
  granularity?: 'yearly' | 'quarterly' | 'monthly';
  aggregation?: 'none' | 'average' | 'weighted_average';
}

export const TimelineAPI = {
  /**
   * Get time series trend data
   */
  getTrends: (params: GetTrendsParams) =>
    httpClient<ApiResponse<TrendsResponse>>('/timeline/trends', {
      params: {
        states: params.states.join(','),
        indicators: params.indicators.join(','),
        start: params.start,
        end: params.end,
        granularity: params.granularity ?? 'yearly',
        aggregation: params.aggregation ?? 'none',
      },
    }),
};

// ============================================================================
// FORECAST API
// ============================================================================

export const ForecastAPI = {
  /**
   * Get forecast data for a state
   */
  get: (stateId: string, years: number[] = [2026, 2027]) =>
    httpClient<ApiResponse<ForecastData[]>>(`/forecasts/${stateId}`, {
      params: { years: years.join(',') },
    }),
  
  /**
   * Get scenario-based forecasts
   */
  getScenario: (scenario: 'base' | 'high_inflation' | 'recession', stateIds?: string[]) =>
    httpClient<ApiResponse<Record<string, ForecastData[]>>>('/forecasts/scenario', {
      params: {
        scenario,
        states: stateIds?.join(','),
      },
    }),
};

// ============================================================================
// ANOMALY API
// ============================================================================

export const AnomalyAPI = {
  /**
   * Get detected anomalies
   */
  list: (severity?: string, stateId?: string) =>
    httpClient<ApiResponse<Anomaly[]>>('/anomalies', {
      params: { severity, state_id: stateId },
    }),
};

interface Anomaly {
  state: string;
  stateCode: string;
  anomalyType: string;
  severity: string;
  severityScore: number;
  indicator: string;
  explanationHypothesis: string;
}

// ============================================================================
// HEALTH CHECK
// ============================================================================

export const HealthAPI = {
  /**
   * Check API health status
   */
  check: () =>
    httpClient<{
      status: 'healthy' | 'degraded' | 'unhealthy';
      version: string;
      timestamp: string;
      services: {
        database: 'up' | 'down';
        cache: 'up' | 'down';
        ml_service: 'up' | 'down';
      };
    }>('/health'),
};

// ============================================================================
// EXPORT
// ============================================================================

export const API = {
  states: StateAPI,
  indicators: IndicatorAPI,
  clusters: ClusterAPI,
  timeline: TimelineAPI,
  forecasts: ForecastAPI,
  anomalies: AnomalyAPI,
  health: HealthAPI,
};

export default API;
