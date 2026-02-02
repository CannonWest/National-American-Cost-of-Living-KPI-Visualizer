# Performance Monitoring Setup
## US Economic Indicators Dashboard - Monitoring & Alerting

**Document Version:** 1.0.0  
**Author:** Agent Delta-27 (Performance Optimizer)  
**Last Updated:** 2024

---

## Table of Contents

1. [Overview](#overview)
2. [Monitoring Stack](#monitoring-stack)
3. [Metrics Collection](#metrics-collection)
4. [Dashboard Configuration](#dashboard-configuration)
5. [Alerting Rules](#alerting-rules)
6. [Health Checks](#health-checks)
7. [Runbook](#runbook)

---

## Overview

This document outlines the complete monitoring setup for tracking performance, availability, and health of the US Economic Indicators Dashboard.

### Monitoring Goals

- **Visibility**: Real-time insight into system performance
- **Proactive**: Detect issues before users are impacted
- **Actionable**: Clear alerts with context and remediation steps
- **Historical**: Track trends and measure improvements

---

## Monitoring Stack

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      DATA SOURCES                           │
├──────────────┬──────────────┬──────────────┬────────────────┤
│  Application │   Database   │    Redis     │     CDN        │
│   (Node.js)  │  (PostgreSQL)│   (Redis)    │ (CloudFlare)   │
└──────┬───────┴──────┬───────┴──────┬───────┴────────┬───────┘
       │              │              │                │
       └──────────────┴──────────────┴────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    METRICS COLLECTION                       │
│              (Prometheus + OpenTelemetry)                   │
└──────────────────────────┬──────────────────────────────────┘
                           │
           ┌───────────────┼───────────────┐
           ▼               ▼               ▼
┌─────────────────┐ ┌─────────────┐ ┌──────────────┐
│   GRAFANA       │ │  ALERTMANAGER│ │   JAEGER     │
│  (Dashboards)   │ │  (Alerts)   │ │ (Tracing)    │
└─────────────────┘ └─────────────┘ └──────────────┘
```

### Components

| Component | Purpose | Version |
|-----------|---------|---------|
| **Prometheus** | Metrics collection & storage | v2.45+ |
| **Grafana** | Visualization & dashboards | v10.0+ |
| **Alertmanager** | Alert routing & management | v0.25+ |
| **Jaeger** | Distributed tracing | v1.45+ |
| **Loki** | Log aggregation | v2.8+ |
| **Node Exporter** | System metrics | v1.6+ |
| **Redis Exporter** | Redis metrics | v1.50+ |
| **Postgres Exporter** | Database metrics | v0.13+ |

---

## Metrics Collection

### Application Metrics (Node.js)

```javascript
// metrics.js - Prometheus client setup
const promClient = require('prom-client');

// Create a Registry
const register = new promClient.Registry();
promClient.collectDefaultMetrics({ register });

// ============================================
// Custom Metrics
// ============================================

// HTTP Request Duration
const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10]
});
register.registerMetric(httpRequestDuration);

// HTTP Request Count
const httpRequestCount = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status_code']
});
register.registerMetric(httpRequestCount);

// Cache Metrics
const cacheHits = new promClient.Counter({
  name: 'cache_hits_total',
  help: 'Total cache hits',
  labelNames: ['cache_type', 'key_pattern']
});
register.registerMetric(cacheHits);

const cacheMisses = new promClient.Counter({
  name: 'cache_misses_total',
  help: 'Total cache misses',
  labelNames: ['cache_type', 'key_pattern']
});
register.registerMetric(cacheMisses);

const cacheHitRate = new promClient.Gauge({
  name: 'cache_hit_rate',
  help: 'Cache hit rate percentage',
  labelNames: ['cache_type']
});
register.registerMetric(cacheHitRate);

// API Response Time
const apiResponseTime = new promClient.Histogram({
  name: 'api_response_time_seconds',
  help: 'API endpoint response time',
  labelNames: ['endpoint', 'method'],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5]
});
register.registerMetric(apiResponseTime);

// Database Query Duration
const dbQueryDuration = new promClient.Histogram({
  name: 'db_query_duration_seconds',
  help: 'Database query duration',
  labelNames: ['query_type', 'table'],
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1]
});
register.registerMetric(dbQueryDuration);

// Active Connections
const activeConnections = new promClient.Gauge({
  name: 'active_connections',
  help: 'Number of active connections',
  labelNames: ['type']  // 'http', 'db', 'redis'
});
register.registerMetric(activeConnections);

// Error Rate
const errorRate = new promClient.Counter({
  name: 'errors_total',
  help: 'Total errors',
  labelNames: ['type', 'endpoint']
});
register.registerMetric(errorRate);

// Business Metrics
const rankingViews = new promClient.Counter({
  name: 'ranking_views_total',
  help: 'Total ranking page views',
  labelNames: ['indicator']
});
register.registerMetric(rankingViews);

const stateViews = new promClient.Counter({
  name: 'state_detail_views_total',
  help: 'Total state detail page views',
  labelNames: ['state_id']
});
register.registerMetric(stateViews);

// Export registry
module.exports = { register, metrics: {
  httpRequestDuration,
  httpRequestCount,
  cacheHits,
  cacheMisses,
  cacheHitRate,
  apiResponseTime,
  dbQueryDuration,
  activeConnections,
  errorRate,
  rankingViews,
  stateViews
}};
```

### Express Middleware for Metrics

```javascript
// middleware/metrics.js
const { metrics } = require('../metrics');

const metricsMiddleware = (req, res, next) => {
  const start = Date.now();
  
  // Record active connection
  metrics.activeConnections.inc({ type: 'http' });
  
  // Override res.end to capture response time
  const originalEnd = res.end;
  res.end = function(...args) {
    const duration = (Date.now() - start) / 1000;
    const route = req.route ? req.route.path : req.path;
    
    // Record metrics
    metrics.httpRequestDuration
      .observe({ method: req.method, route, status_code: res.statusCode }, duration);
    
    metrics.httpRequestCount
      .inc({ method: req.method, route, status_code: res.statusCode });
    
    metrics.activeConnections.dec({ type: 'http' });
    
    originalEnd.apply(this, args);
  };
  
  next();
};

module.exports = metricsMiddleware;
```

### Prometheus Configuration

```yaml
# prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s
  external_labels:
    cluster: 'us-econ-dashboard'
    replica: '{{.ExternalURL}}'

alerting:
  alertmanagers:
    - static_configs:
        - targets: ['alertmanager:9093']

rule_files:
  - '/etc/prometheus/rules/*.yml'

scrape_configs:
  # Application metrics
  - job_name: 'us-econ-api'
    static_configs:
      - targets: ['api:3000']
    metrics_path: '/metrics'
    scrape_interval: 15s
    
  # Node exporter (system metrics)
  - job_name: 'node-exporter'
    static_configs:
      - targets: ['node-exporter:9100']
    scrape_interval: 15s
    
  # Redis exporter
  - job_name: 'redis-exporter'
    static_configs:
      - targets: ['redis-exporter:9121']
    scrape_interval: 15s
    
  # PostgreSQL exporter
  - job_name: 'postgres-exporter'
    static_configs:
      - targets: ['postgres-exporter:9187']
    scrape_interval: 15s
    
  # CloudFlare metrics (via API)
  - job_name: 'cloudflare'
    static_configs:
      - targets: ['cloudflare-exporter:8080']
    scrape_interval: 60s
```

### Recording Rules

```yaml
# rules/performance.yml
groups:
  - name: performance.rules
    rules:
      # Cache hit rate calculation
      - record: cache:hit_rate:ratio
        expr: |
          (
            sum(rate(cache_hits_total[5m])) 
            / 
            (sum(rate(cache_hits_total[5m])) + sum(rate(cache_misses_total[5m])))
          ) * 100
      
      # Average response time by endpoint
      - record: api:response_time:avg5m
        expr: |
          avg(rate(http_request_duration_seconds_sum[5m])) 
          / 
          avg(rate(http_request_duration_seconds_count[5m]))
      
      # Error rate calculation
      - record: api:error_rate:ratio
        expr: |
          (
            sum(rate(http_requests_total{status_code=~"5.."}[5m]))
            /
            sum(rate(http_requests_total[5m]))
          ) * 100
      
      # 95th percentile response time
      - record: api:response_time:p95
        expr: |
          histogram_quantile(0.95, 
            sum(rate(http_request_duration_seconds_bucket[5m])) by (le, route)
          )
      
      # Request rate by endpoint
      - record: api:request_rate:rpm
        expr: |
          sum(rate(http_requests_total[5m])) by (route) * 60
```

---

## Dashboard Configuration

### Grafana Dashboard JSON

```json
{
  "dashboard": {
    "title": "US Economic Dashboard - Performance",
    "tags": ["performance", "api"],
    "timezone": "browser",
    "refresh": "30s",
    
    "panels": [
      {
        "id": 1,
        "title": "Cache Hit Rate",
        "type": "stat",
        "targets": [
          {
            "expr": "cache:hit_rate:ratio",
            "legendFormat": "Hit Rate %"
          }
        ],
        "fieldConfig": {
          "defaults": {
            "unit": "percent",
            "thresholds": {
              "steps": [
                { "color": "red", "value": 0 },
                { "color": "yellow", "value": 75 },
                { "color": "green", "value": 85 }
              ]
            }
          }
        },
        "gridPos": { "h": 4, "w": 6, "x": 0, "y": 0 }
      },
      {
        "id": 2,
        "title": "API Response Time (p95)",
        "type": "stat",
        "targets": [
          {
            "expr": "api:response_time:p95",
            "legendFormat": "{{route}}"
          }
        ],
        "fieldConfig": {
          "defaults": {
            "unit": "s",
            "thresholds": {
              "steps": [
                { "color": "green", "value": 0 },
                { "color": "yellow", "value": 0.5 },
                { "color": "red", "value": 1 }
              ]
            }
          }
        },
        "gridPos": { "h": 4, "w": 6, "x": 6, "y": 0 }
      },
      {
        "id": 3,
        "title": "Error Rate",
        "type": "stat",
        "targets": [
          {
            "expr": "api:error_rate:ratio",
            "legendFormat": "Error %"
          }
        ],
        "fieldConfig": {
          "defaults": {
            "unit": "percent",
            "thresholds": {
              "steps": [
                { "color": "green", "value": 0 },
                { "color": "yellow", "value": 1 },
                { "color": "red", "value": 5 }
              ]
            }
          }
        },
        "gridPos": { "h": 4, "w": 6, "x": 12, "y": 0 }
      },
      {
        "id": 4,
        "title": "Requests per Minute",
        "type": "stat",
        "targets": [
          {
            "expr": "sum(api:request_rate:rpm)",
            "legendFormat": "RPM"
          }
        ],
        "gridPos": { "h": 4, "w": 6, "x": 18, "y": 0 }
      },
      {
        "id": 5,
        "title": "Response Time Distribution",
        "type": "heatmap",
        "targets": [
          {
            "expr": "sum(rate(http_request_duration_seconds_bucket[5m])) by (le)",
            "format": "heatmap"
          }
        ],
        "dataFormat": "tsbuckets",
        "gridPos": { "h": 8, "w": 12, "x": 0, "y": 4 }
      },
      {
        "id": 6,
        "title": "Request Rate by Endpoint",
        "type": "graph",
        "targets": [
          {
            "expr": "sum(rate(http_requests_total[5m])) by (route)",
            "legendFormat": "{{route}}"
          }
        ],
        "gridPos": { "h": 8, "w": 12, "x": 12, "y": 4 }
      },
      {
        "id": 7,
        "title": "Redis Memory Usage",
        "type": "timeseries",
        "targets": [
          {
            "expr": "redis_memory_used_bytes",
            "legendFormat": "Used Memory"
          },
          {
            "expr": "redis_memory_max_bytes",
            "legendFormat": "Max Memory"
          }
        ],
        "gridPos": { "h": 6, "w": 8, "x": 0, "y": 12 }
      },
      {
        "id": 8,
        "title": "Database Connections",
        "type": "timeseries",
        "targets": [
          {
            "expr": "pg_stat_activity_count",
            "legendFormat": "Active Connections"
          }
        ],
        "gridPos": { "h": 6, "w": 8, "x": 8, "y": 12 }
      },
      {
        "id": 9,
        "title": "CDN Cache Hit Rate",
        "type": "timeseries",
        "targets": [
          {
            "expr": "cloudflare_cache_hit_ratio",
            "legendFormat": "Cache Hit %"
          }
        ],
        "gridPos": { "h": 6, "w": 8, "x": 16, "y": 12 }
      }
    ]
  }
}
```

---

## Alerting Rules

### Alertmanager Configuration

```yaml
# alertmanager.yml
global:
  smtp_smarthost: 'smtp.gmail.com:587'
  smtp_from: 'alerts@useconomicindicators.com'
  smtp_auth_username: 'alerts@useconomicindicators.com'
  smtp_auth_password: '{{ .Env.SMTP_PASSWORD }}'
  
  slack_api_url: '{{ .Env.SLACK_WEBHOOK_URL }}'
  pagerduty_url: 'https://events.pagerduty.com/v2/enqueue'

templates:
  - '/etc/alertmanager/templates/*.tmpl'

route:
  receiver: 'default'
  group_by: ['alertname', 'severity']
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  
  routes:
    - match:
        severity: critical
      receiver: 'pagerduty-critical'
      continue: true
      
    - match:
        severity: warning
      receiver: 'slack-warnings'
      
    - match:
        team: performance
      receiver: 'performance-team'

receivers:
  - name: 'default'
    email_configs:
      - to: 'team@useconomicindicators.com'
        subject: 'Alert: {{ .GroupLabels.alertname }}'
        body: |
          {{ range .Alerts }}
          Alert: {{ .Annotations.summary }}
          Description: {{ .Annotations.description }}
          {{ end }}
  
  - name: 'pagerduty-critical'
    pagerduty_configs:
      - service_key: '{{ .Env.PAGERDUTY_KEY }}'
        severity: critical
        description: '{{ .GroupLabels.alertname }}'
  
  - name: 'slack-warnings'
    slack_configs:
      - channel: '#performance-alerts'
        title: 'Performance Alert'
        text: |
          {{ range .Alerts }}
          *{{ .Annotations.summary }}*
          {{ .Annotations.description }}
          {{ end }}
  
  - name: 'performance-team'
    slack_configs:
      - channel: '#performance-team'
        title: 'Performance Issue Detected'
        text: '{{ .CommonAnnotations.description }}'

inhibit_rules:
  - source_match:
      severity: 'critical'
    target_match:
      severity: 'warning'
    equal: ['alertname', 'instance']
```

### Prometheus Alert Rules

```yaml
# rules/alerts.yml
groups:
  - name: performance.alerts
    rules:
      # Cache hit rate alert
      - alert: LowCacheHitRate
        expr: cache:hit_rate:ratio < 75
        for: 5m
        labels:
          severity: warning
          team: performance
        annotations:
          summary: "Cache hit rate is low"
          description: "Cache hit rate is {{ $value }}%, below threshold of 75%"
          runbook_url: "https://wiki.internal/runbooks/low-cache-hit-rate"
      
      # Critical cache hit rate
      - alert: CriticalCacheHitRate
        expr: cache:hit_rate:ratio < 60
        for: 2m
        labels:
          severity: critical
          team: performance
        annotations:
          summary: "Cache hit rate is critically low"
          description: "Cache hit rate is {{ $value }}%, below critical threshold of 60%"
      
      # High response time
      - alert: HighResponseTime
        expr: api:response_time:p95 > 0.5
        for: 5m
        labels:
          severity: warning
          team: performance
        annotations:
          summary: "API response time is high"
          description: "p95 response time for {{ $labels.route }} is {{ $value }}s"
      
      # Critical response time
      - alert: CriticalResponseTime
        expr: api:response_time:p95 > 1
        for: 2m
        labels:
          severity: critical
          team: performance
        annotations:
          summary: "API response time is critically high"
          description: "p95 response time for {{ $labels.route }} is {{ $value }}s"
      
      # Error rate alert
      - alert: HighErrorRate
        expr: api:error_rate:ratio > 5
        for: 2m
        labels:
          severity: critical
          team: performance
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value }}%"
      
      # Redis memory alert
      - alert: RedisMemoryHigh
        expr: (redis_memory_used_bytes / redis_memory_max_bytes) > 0.8
        for: 5m
        labels:
          severity: warning
          team: performance
        annotations:
          summary: "Redis memory usage is high"
          description: "Redis memory usage is {{ $value | humanizePercentage }}"
      
      # Database connection alert
      - alert: DatabaseConnectionsHigh
        expr: pg_stat_activity_count > 80
        for: 5m
        labels:
          severity: warning
          team: performance
        annotations:
          summary: "Database connections are high"
          description: "Active database connections: {{ $value }}"
      
      # CDN cache hit rate
      - alert: LowCDNCacheHitRate
        expr: cloudflare_cache_hit_ratio < 70
        for: 10m
        labels:
          severity: warning
          team: performance
        annotations:
          summary: "CDN cache hit rate is low"
          description: "CDN cache hit rate is {{ $value }}%"

  - name: availability.alerts
    rules:
      # Service down
      - alert: ServiceDown
        expr: up{job="us-econ-api"} == 0
        for: 1m
        labels:
          severity: critical
          team: performance
        annotations:
          summary: "API service is down"
          description: "API service has been down for more than 1 minute"
      
      # High request rate
      - alert: HighRequestRate
        expr: sum(rate(http_requests_total[5m])) > 1000
        for: 5m
        labels:
          severity: warning
          team: performance
        annotations:
          summary: "High request rate"
          description: "Request rate is {{ $value }} req/s"
```

---

## Health Checks

### Health Check Endpoints

```javascript
// routes/health.js
const express = require('express');
const router = express.Router();
const redis = require('../config/redis');
const db = require('../config/database');

// Basic health check
router.get('/health', async (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.APP_VERSION || '1.0.0'
  });
});

// Detailed health check
router.get('/health/detailed', async (req, res) => {
  const checks = {
    timestamp: new Date().toISOString(),
    version: process.env.APP_VERSION || '1.0.0',
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    checks: {}
  };
  
  // Database check
  try {
    await db.query('SELECT 1');
    checks.checks.database = { status: 'healthy', responseTime: 'ok' };
  } catch (error) {
    checks.checks.database = { status: 'unhealthy', error: error.message };
  }
  
  // Redis check
  try {
    await redis.ping();
    const info = await redis.info();
    checks.checks.redis = { 
      status: 'healthy', 
      memory: info.used_memory_human 
    };
  } catch (error) {
    checks.checks.redis = { status: 'unhealthy', error: error.message };
  }
  
  // Determine overall status
  const allHealthy = Object.values(checks.checks)
    .every(check => check.status === 'healthy');
  
  checks.status = allHealthy ? 'healthy' : 'degraded';
  
  res.status(allHealthy ? 200 : 503).json(checks);
});

// Readiness check
router.get('/health/ready', async (req, res) => {
  try {
    await Promise.all([
      db.query('SELECT 1'),
      redis.ping()
    ]);
    res.status(200).json({ ready: true });
  } catch (error) {
    res.status(503).json({ ready: false, error: error.message });
  }
});

// Liveness check
router.get('/health/live', (req, res) => {
  res.status(200).json({ alive: true });
});

// Cache health check
router.get('/health/cache', async (req, res) => {
  try {
    const info = await redis.info('stats');
    const hitRate = (info.keyspace_hits / (info.keyspace_hits + info.keyspace_misses)) * 100;
    
    res.status(200).json({
      status: 'healthy',
      hitRate: hitRate.toFixed(2),
      connectedClients: info.connected_clients,
      usedMemory: info.used_memory_human,
      uptime: info.uptime_in_seconds
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

module.exports = router;
```

### Kubernetes Health Probes

```yaml
# deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: us-econ-api
spec:
  replicas: 3
  template:
    spec:
      containers:
        - name: api
          image: useconomicindicators/api:latest
          ports:
            - containerPort: 3000
          
          livenessProbe:
            httpGet:
              path: /health/live
              port: 3000
            initialDelaySeconds: 10
            periodSeconds: 10
            timeoutSeconds: 5
            failureThreshold: 3
          
          readinessProbe:
            httpGet:
              path: /health/ready
              port: 3000
            initialDelaySeconds: 5
            periodSeconds: 5
            timeoutSeconds: 3
            failureThreshold: 2
          
          startupProbe:
            httpGet:
              path: /health
              port: 3000
            initialDelaySeconds: 5
            periodSeconds: 5
            timeoutSeconds: 3
            failureThreshold: 10
          
          resources:
            requests:
              memory: "256Mi"
              cpu: "250m"
            limits:
              memory: "512Mi"
              cpu: "500m"
```

---

## Runbook

### Common Issues & Resolution

#### 1. Low Cache Hit Rate

**Symptoms**: Cache hit rate drops below 75%

**Diagnosis**:
```bash
# Check cache statistics
redis-cli INFO stats

# Monitor cache operations
redis-cli MONITOR | grep -E "(GET|SET)"

# Check for hot keys
redis-cli --hotkeys
```

**Resolution**:
1. Review TTL settings - may be too short
2. Check for cache invalidation storms
3. Verify cache warming is working
4. Consider increasing cache size

#### 2. High Response Times

**Symptoms**: p95 response time > 500ms

**Diagnosis**:
```bash
# Check slow queries in database
SELECT * FROM pg_stat_statements 
ORDER BY mean_time DESC 
LIMIT 10;

# Check Redis latency
redis-cli --latency

# Analyze API logs
grep "response_time" /var/log/api.log | tail -100
```

**Resolution**:
1. Identify slow endpoints from logs
2. Add database indexes if needed
3. Increase cache TTL for affected data
4. Scale application instances

#### 3. High Error Rate

**Symptoms**: Error rate > 5%

**Diagnosis**:
```bash
# Check error logs
tail -f /var/log/api/error.log

# Check database connections
psql -c "SELECT count(*) FROM pg_stat_activity;"

# Check Redis connections
redis-cli CLIENT LIST | wc -l
```

**Resolution**:
1. Restart affected services
2. Check database connection pool
3. Verify Redis is not at memory limit
4. Rollback recent deployments if needed

#### 4. Redis Memory Issues

**Symptoms**: Redis memory usage > 80%

**Diagnosis**:
```bash
# Check memory usage
redis-cli INFO memory

# Find largest keys
redis-cli --bigkeys

# Check memory by key pattern
redis-cli EVAL "
  local keys = redis.call('keys', ARGV[1])
  local total = 0
  for _, key in ipairs(keys) do
    total = total + redis.call('memory', 'usage', key)
  end
  return total
" 0 "rankings:*"
```

**Resolution**:
1. Reduce TTL for non-critical data
2. Implement LRU eviction policy
3. Scale Redis to larger instance
4. Archive old data

---

## Related Documents

- [Cache Strategy](./cache-strategy.md)
- [Performance Budget](./performance-budget.md)
- [Frontend Optimization](./frontend-optimization.md)
- [Redis Configuration](./redis-config.js)
