# Cache Strategy Documentation
## US Economic Indicators Dashboard - Performance Optimization

**Document Version:** 1.0.0  
**Author:** Agent Delta-27 (Performance Optimizer)  
**Last Updated:** 2024

---

## Table of Contents

1. [Overview](#overview)
2. [Cache Architecture](#cache-architecture)
3. [TTL Configuration](#ttl-configuration)
4. [Cache Key Patterns](#cache-key-patterns)
5. [Invalidation Strategy](#invalidation-strategy)
6. [Performance Targets](#performance-targets)
7. [Monitoring & Alerts](#monitoring--alerts)

---

## Overview

This document outlines the caching strategy for the US Economic Indicators Dashboard to achieve sub-2-second load times for rankings and optimal performance across all data views.

### Cache Layers

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT-SIDE CACHE                        │
│         (Browser Cache, Service Worker, LocalStorage)       │
├─────────────────────────────────────────────────────────────┤
│                    CDN CACHE                                │
│              (Static Assets, API Responses)                 │
├─────────────────────────────────────────────────────────────┤
│                    APPLICATION CACHE                        │
│                    (Redis - Primary)                        │
├─────────────────────────────────────────────────────────────┤
│                    DATABASE CACHE                           │
│              (Query Cache, Connection Pool)                 │
└─────────────────────────────────────────────────────────────┘
```

---

## Cache Architecture

### Multi-Layer Caching Strategy

#### Layer 1: Client-Side Cache
- **Browser Cache**: Static assets with far-future expiry
- **Service Worker**: Offline capability and asset caching
- **LocalStorage**: User preferences and recent searches
- **SessionStorage**: Temporary session data

#### Layer 2: CDN Cache
- **Static Assets**: CSS, JS, images (24h - 7d TTL)
- **API Responses**: Cacheable GET requests (1h - 24h TTL)
- **Edge Locations**: 50+ global PoPs

#### Layer 3: Application Cache (Redis)
- **Primary Cache**: All API response data
- **Session Store**: User sessions and authentication
- **Rate Limiting**: API throttling
- **Pub/Sub**: Real-time updates

#### Layer 4: Database Cache
- **Query Cache**: Frequently executed queries
- **Connection Pool**: Reusable database connections
- **Buffer Pool**: InnoDB buffer pool for MySQL

---

## TTL Configuration

### Time-To-Live Settings by Data Type

| Data Type | Default TTL | Rationale |
|-----------|-------------|-----------|
| **Rankings** | 1 hour (3600s) | Balance between freshness and performance |
| **State Details** | 30 minutes (1800s) | Moderate change frequency |
| **Historical Data** | 24 hours (86400s) | Immutable historical records |
| **Clusters** | 2 hours (7200s) | Computation-heavy results |
| **Metadata** | 24 hours (86400s) | Rarely changes |
| **Search Results** | 10 minutes (600s) | Dynamic user queries |
| **User Preferences** | 1 hour (3600s) | Session-based |

### Detailed TTL Matrix

```javascript
// Rankings TTL by Indicator
{
  gdp: 3600,           // 1 hour - annual updates
  unemployment: 1800,  // 30 min - monthly updates
  inflation: 1800,     // 30 min - monthly updates
  population: 7200,    // 2 hours - annual census
  education: 7200,     // 2 hours - annual updates
  healthcare: 3600,    // 1 hour - periodic updates
}

// State Details TTL by Section
{
  overview: 1800,      // 30 min
  demographics: 3600,  // 1 hour
  economy: 1800,       // 30 min
  social: 3600,        // 1 hour
}

// Historical Data TTL by Period
{
  yearly: 86400,       // 24 hours
  quarterly: 43200,    // 12 hours
  monthly: 21600,      // 6 hours
  trends: 86400,       // 24 hours
}

// Cluster TTL by Method
{
  economic: 7200,      // 2 hours
  demographic: 7200,   // 2 hours
  regional: 10800,     // 3 hours - more stable
  similarity: 3600,    // 1 hour - may change
}
```

---

## Cache Key Patterns

### Naming Convention

```
{category}:{subcategory}:{identifier}:{parameters}
```

### Key Pattern Reference

#### Rankings Keys
```
rankings:{indicator}:{year}:{sort}           // rankings:gdp:2024:desc
rankings:category:{category}:{year}          // rankings:category:economic:2024
rankings:top:{n}:{indicator}:{year}          // rankings:top:10:gdp:2024
rankings:bottom:{n}:{indicator}:{year}       // rankings:bottom:5:unemployment:2024
rankings:compare:{indicator}:{year}:{states} // rankings:compare:gdp:2024:CA,TX,NY
rankings:delta:{indicator}:{year1}:{year2}   // rankings:delta:gdp:2023:2024
```

#### State Keys
```
state:{stateId}:overview                     // state:CA:overview
state:{stateId}:indicators:{year}            // state:CA:indicators:2024
state:{stateId}:history:{indicator}          // state:CA:history:gdp
state:{stateId}:rank:{indicator}:{year}      // state:CA:rank:gdp:2024
state:{stateId}:neighbors                    // state:CA:neighbors
state:{stateId}:similar:{criteria}           // state:CA:similar:economic
```

#### Historical Keys
```
historical:ts:{indicator}:{stateId}:{start}:{end}  // historical:ts:gdp:CA:2020:2024
historical:national:{indicator}:{year}             // historical:national:gdp:2024
historical:agg:{indicator}:{year}:{aggregation}    // historical:agg:gdp:2024:avg
historical:trends:{indicator}:{period}             // historical:trends:gdp:5y
```

#### Cluster Keys
```
clusters:{method}:{year}:{features}          // clusters:kmeans:2024:gdp,unemployment
clusters:members:{clusterId}:{year}          // clusters:members:1:2024
clusters:centroid:{clusterId}:{year}         // clusters:centroid:1:2024
clusters:silhouette:{method}:{year}          // clusters:silhouette:kmeans:2024
clusters:dendrogram:{year}:{linkage}         // clusters:dendrogram:2024:ward
```

#### Metadata Keys
```
meta:indicators                              // meta:indicators
meta:indicator:{indicatorId}                 // meta:indicator:gdp
meta:states                                  // meta:states
meta:state:{stateId}                         // meta:state:CA
meta:categories                              // meta:categories
meta:years                                   // meta:years
meta:sources                                 // meta:sources
```

---

## Invalidation Strategy

### Cache Invalidation Patterns

#### 1. Time-Based Invalidation (Primary)
- Automatic expiration based on TTL settings
- No manual intervention required
- Predictable cache lifetime

#### 2. Event-Based Invalidation
```javascript
// On data update
await cache.invalidatePattern('rankings:gdp:*');

// On new data import
await cache.invalidatePattern('historical:*:2024*');

// On cluster recalculation
await cache.invalidatePattern('clusters:*');
```

#### 3. Manual Invalidation
```javascript
// Admin-triggered cache clear
POST /api/admin/cache/clear
{
  "pattern": "rankings:*",
  "reason": "Data correction applied"
}
```

### Invalidation Triggers

| Event | Invalidation Pattern | Scope |
|-------|---------------------|-------|
| New GDP data | `rankings:gdp:*` | GDP rankings only |
| State boundary change | `state:{stateId}:*` | Single state |
| Annual data release | `*:*:2024*` | Entire year |
| Cluster recalculation | `clusters:*` | All clusters |
| Metadata update | `meta:*` | All metadata |

### Cache Warming Strategy

```javascript
// Pre-populate cache after invalidation
async function warmCache() {
  // Warm rankings cache
  const indicators = ['gdp', 'unemployment', 'inflation'];
  const years = [2022, 2023, 2024];
  
  for (const indicator of indicators) {
    for (const year of years) {
      await cache.getRankings(indicator, year);
    }
  }
  
  // Warm state overview cache
  const states = await getAllStates();
  for (const state of states) {
    await cache.getStateDetails(state.id, 'overview');
  }
}
```

---

## Performance Targets

### Response Time SLAs

| Endpoint Type | Target | Maximum | Measurement |
|--------------|--------|---------|-------------|
| Rankings (cached) | < 100ms | < 200ms | p95 |
| Rankings (uncached) | < 500ms | < 1000ms | p95 |
| State Details | < 200ms | < 500ms | p95 |
| Historical Data | < 300ms | < 800ms | p95 |
| Clusters | < 500ms | < 1500ms | p95 |
| Search | < 200ms | < 500ms | p95 |

### Cache Hit Rate Targets

| Cache Layer | Target Hit Rate | Minimum |
|------------|-----------------|---------|
| Client Cache | 80% | 70% |
| CDN Cache | 90% | 85% |
| Redis Cache | 85% | 75% |
| Database Query Cache | 70% | 60% |
| **Overall** | **85%** | **75%** |

### Load Time Targets

| Page/Feature | Target | Maximum |
|-------------|--------|---------|
| Rankings Page | < 1.5s | < 2s |
| State Detail Page | < 2s | < 3s |
| Historical Charts | < 2s | < 3s |
| Cluster Visualization | < 2.5s | < 4s |
| Search Results | < 1s | < 2s |
| Initial Page Load | < 2s | < 3s |

---

## Monitoring & Alerts

### Key Metrics

#### Cache Performance Metrics
```javascript
// Track these metrics
const metrics = {
  // Hit Rates
  redisHitRate: (redisHits / (redisHits + redisMisses)) * 100,
  
  // Response Times
  avgResponseTime: totalResponseTime / requestCount,
  p95ResponseTime: percentile(responseTimes, 95),
  p99ResponseTime: percentile(responseTimes, 99),
  
  // Throughput
  requestsPerSecond: requestCount / timeWindow,
  cacheOperationsPerSecond: cacheOps / timeWindow,
  
  // Errors
  cacheErrorRate: (cacheErrors / cacheOperations) * 100,
  
  // Memory
  redisMemoryUsage: redisInfo.used_memory,
  redisMemoryFragmentation: redisInfo.mem_fragmentation_ratio
};
```

### Alert Thresholds

| Metric | Warning | Critical | Action |
|--------|---------|----------|--------|
| Cache Hit Rate | < 80% | < 70% | Investigate cache config |
| Response Time (p95) | > 500ms | > 1000ms | Scale resources |
| Redis Memory | > 80% | > 90% | Scale Redis or increase TTL |
| Error Rate | > 1% | > 5% | Check Redis health |
| Connection Pool | > 80% | > 95% | Increase pool size |

### Monitoring Dashboard

```yaml
# Grafana Dashboard Panels
panels:
  - title: "Cache Hit Rate"
    type: graph
    targets:
      - metric: redis_keyspace_hits
      - metric: redis_keyspace_misses
    
  - title: "Response Time Distribution"
    type: heatmap
    targets:
      - metric: api_response_time_bucket
    
  - title: "Redis Memory Usage"
    type: gauge
    targets:
      - metric: redis_memory_used_bytes
    
  - title: "Top Cache Keys"
    type: table
    targets:
      - metric: cache_key_access_count
```

### Health Check Endpoints

```javascript
// Cache health check
GET /api/health/cache
{
  "status": "healthy",
  "redis": {
    "connected": true,
    "memoryUsage": "2.1GB",
    "hitRate": 87.5,
    "uptime": "15d 3h 22m"
  },
  "hitRate": {
    "current": 87.5,
    "target": 85,
    "status": "good"
  }
}
```

---

## Best Practices

### 1. Cache Key Design
- Use consistent naming conventions
- Include version in key for schema changes
- Keep keys under 250 characters
- Avoid special characters except `:` and `-`

### 2. TTL Selection
- Start conservative (shorter TTL)
- Monitor hit rates and adjust
- Use longer TTL for stable data
- Use shorter TTL for volatile data

### 3. Invalidation
- Prefer time-based over manual
- Use pattern invalidation sparingly
- Implement cache warming after bulk invalidation
- Log all invalidation events

### 4. Error Handling
- Graceful degradation on cache miss
- Circuit breaker for cache failures
- Fallback to database on Redis failure
- Never fail the request due to cache errors

### 5. Security
- Sanitize all cache key inputs
- Use separate Redis instances for sensitive data
- Enable Redis AUTH in production
- Encrypt sensitive cached data

---

## Implementation Checklist

- [ ] Redis server provisioned and configured
- [ ] Connection pooling implemented
- [ ] Cache key patterns defined
- [ ] TTL values configured
- [ ] Invalidation strategy implemented
- [ ] Cache warming jobs created
- [ ] Monitoring dashboards set up
- [ ] Alert rules configured
- [ ] Health checks implemented
- [ ] Load testing completed
- [ ] Documentation updated
- [ ] Runbook created

---

## Related Documents

- [Performance Budget](./performance-budget.md)
- [Monitoring Setup](./monitoring-setup.md)
- [Redis Configuration](./redis-config.js)
