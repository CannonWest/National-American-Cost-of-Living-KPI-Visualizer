# Performance Optimization Recommendations

## Overview

This document provides detailed recommendations for optimizing the Rankings Platform based on load testing results and bottleneck analysis.

## 1. Search Performance Optimization

### Current State
- P95 response time: 1800ms
- Error rate: 1.2%
- Full-text search is the slowest endpoint

### Recommendations

#### 1.1 Implement Elasticsearch (Priority: High)

**Description:**
Replace database full-text search with Elasticsearch for better performance.

**Implementation:**
```yaml
# docker-compose.elasticsearch.yml
version: '3.8'
services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.11.0
    environment:
      - discovery.type=single-node
      - xpack.security.enabled=false
      - "ES_JAVA_OPTS=-Xms2g -Xmx2g"
    ports:
      - "9200:9200"
    volumes:
      - es_data:/usr/share/elasticsearch/data
  
  kibana:
    image: docker.elastic.co/kibana/kibana:8.11.0
    ports:
      - "5601:5601"
    depends_on:
      - elasticsearch
```

**Expected Improvement:**
- P95 response time: 1800ms → 200ms (9x improvement)
- Error rate: 1.2% → 0.1%

**Effort:** 2-3 weeks
**Impact:** High

#### 1.2 Add Search Result Caching (Priority: High)

**Description:**
Cache search results with appropriate TTL to reduce database load.

**Implementation:**
```python
# search_cache.py
import redis
from functools import wraps

cache = redis.Redis(host='localhost', port=6379, db=0)

def cache_search_results(ttl=300):  # 5 minutes
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            cache_key = f"search:{hash(str(args) + str(kwargs))}"
            
            # Try cache first
            cached = cache.get(cache_key)
            if cached:
                return json.loads(cached)
            
            # Execute search
            result = await func(*args, **kwargs)
            
            # Cache result
            cache.setex(cache_key, ttl, json.dumps(result))
            
            return result
        return wrapper
    return decorator

@app.get("/v1/rankings/search")
@cache_search_results(ttl=300)
async def search_rankings(q: str, limit: int = 50):
    # Search implementation
    pass
```

**Expected Improvement:**
- Cache hit rate: 60-70%
- Database load reduction: 40-50%

**Effort:** 1 week
**Impact:** High

#### 1.3 Database Index Optimization (Priority: Medium)

**Description:**
Create optimized indexes for search queries.

**Implementation:**
```sql
-- Create composite index for search
CREATE INDEX CONCURRENTLY idx_universities_search 
ON universities USING gin(to_tsvector('english', name || ' ' || coalesce(description, '')));

-- Create index for common filters
CREATE INDEX CONCURRENTLY idx_rankings_search_composite 
ON rankings (year, country, subject) INCLUDE (university_id, ranking, score);

-- Analyze tables after index creation
ANALYZE universities;
ANALYZE rankings;
```

**Expected Improvement:**
- Query time reduction: 30-50%

**Effort:** 3-5 days
**Impact:** Medium

---

## 2. Database Connection Pool Optimization

### Current State
- Max connections: 100
- Average active: 45
- Wait queue: 2 at high load

### Recommendations

#### 2.1 Increase Pool Size (Priority: Medium)

**Implementation:**
```python
# database.py
from sqlalchemy import create_engine
from sqlalchemy.pool import QueuePool

engine = create_engine(
    DATABASE_URL,
    poolclass=QueuePool,
    pool_size=20,           # Increased from 10
    max_overflow=30,        # Increased from 10
    pool_timeout=30,        # Seconds to wait for connection
    pool_recycle=1800,      # Recycle connections after 30 min
    pool_pre_ping=True,     # Verify connections before use
)
```

**Expected Improvement:**
- Connection wait time: 50% reduction
- Better handling of traffic spikes

**Effort:** 1 day
**Impact:** Medium

#### 2.2 Implement Connection Pool Monitoring (Priority: Medium)

**Implementation:**
```python
# pool_monitoring.py
from sqlalchemy import event
import logging

logger = logging.getLogger(__name__)

@event.listens_for(engine, "checkout")
def on_checkout(dbapi_conn, connection_record, connection_proxy):
    logger.debug("Connection checked out from pool")

@event.listens_for(engine, "checkin")
def on_checkin(dbapi_conn, connection_record):
    logger.debug("Connection returned to pool")

@event.listens_for(engine, "connect")
def on_connect(dbapi_conn, connection_record):
    logger.info("New database connection created")

# Health check endpoint
@app.get("/health/db-pool")
async def db_pool_health():
    pool = engine.pool
    return {
        "size": pool.size(),
        "checked_in": pool.checkedin(),
        "checked_out": pool.checkedout(),
        "overflow": pool.overflow(),
        "status": "healthy" if pool.overflow() < 10 else "warning"
    }
```

**Expected Improvement:**
- Better visibility into connection usage
- Early warning of pool exhaustion

**Effort:** 2-3 days
**Impact:** Medium

---

## 3. Clustering Algorithm Optimization

### Current State
- Spectral clustering: P95 2500ms
- GMM clustering: P95 2800ms
- Peak memory: 1800MB

### Recommendations

#### 3.1 Async Job Queue (Priority: High)

**Implementation:**
```python
# clustering_jobs.py
from celery import Celery
import numpy as np
from sklearn.cluster import KMeans, DBSCAN

 celery = Celery('clustering', broker='redis://localhost:6379/0')

@celery.task(bind=True, max_retries=3)
def run_clustering_task(self, algorithm, data, params):
    """Run clustering algorithm asynchronously"""
    try:
        if algorithm == 'kmeans':
            model = KMeans(n_clusters=params['n_clusters'])
        elif algorithm == 'dbscan':
            model = DBSCAN(eps=params['eps'], min_samples=params['min_samples'])
        
        labels = model.fit_predict(data)
        
        return {
            'status': 'success',
            'labels': labels.tolist(),
            'algorithm': algorithm,
        }
    except Exception as exc:
        self.retry(exc=exc, countdown=60)

# API endpoint
@app.post("/v1/clustering/async")
async def start_clustering(request: ClusteringRequest):
    task = run_clustering_task.delay(
        algorithm=request.algorithm,
        data=request.data,
        params=request.params
    )
    return {"task_id": task.id, "status": "pending"}

@app.get("/v1/clustering/results/{task_id}")
async def get_clustering_results(task_id: str):
    task = run_clustering_task.AsyncResult(task_id)
    return {
        "task_id": task_id,
        "status": task.status,
        "result": task.result if task.ready() else None
    }
```

**Expected Improvement:**
- API response time: < 100ms (immediate response)
- Background processing: handles large datasets
- No blocking of web workers

**Effort:** 2-3 weeks
**Impact:** High

#### 3.2 Resource Limits (Priority: Medium)

**Implementation:**
```python
# resource_limits.py
import resource
import signal
from contextlib import contextmanager

class TimeoutException(Exception):
    pass

@contextmanager
def time_limit(seconds):
    def signal_handler(signum, frame):
        raise TimeoutException("Clustering timed out")
    
    signal.signal(signal.SIGALRM, signal_handler)
    signal.alarm(seconds)
    try:
        yield
    finally:
        signal.alarm(0)

def run_clustering_with_limits(algorithm, data, params):
    # Set memory limit (512MB)
    resource.setrlimit(
        resource.RLIMIT_AS, 
        (512 * 1024 * 1024, 512 * 1024 * 1024)
    )
    
    # Set time limit (30 seconds)
    with time_limit(30):
        return algorithm.fit_predict(data)
```

**Expected Improvement:**
- Prevents runaway jobs
- Better resource isolation

**Effort:** 1 week
**Impact:** Medium

---

## 4. Caching Optimization

### Current State
- Cache hit rate: 85%
- Target: 80%
- Room for improvement

### Recommendations

#### 4.1 Multi-Level Caching (Priority: Medium)

**Implementation:**
```python
# multi_level_cache.py
import redis
from functools import wraps
import hashlib
import json

class MultiLevelCache:
    def __init__(self):
        self.l1_cache = {}  # In-memory (LRU)
        self.l2_cache = redis.Redis(host='localhost', port=6379, db=0)
        self.l1_ttl = 60    # 1 minute
        self.l2_ttl = 300   # 5 minutes
    
    def get(self, key):
        # Try L1 cache first
        if key in self.l1_cache:
            return self.l1_cache[key]['value']
        
        # Try L2 cache
        value = self.l2_cache.get(key)
        if value:
            # Promote to L1
            self.l1_cache[key] = {
                'value': json.loads(value),
                'expires': time.time() + self.l1_ttl
            }
            return json.loads(value)
        
        return None
    
    def set(self, key, value):
        # Set in both caches
        self.l1_cache[key] = {
            'value': value,
            'expires': time.time() + self.l1_ttl
        }
        self.l2_cache.setex(key, self.l2_ttl, json.dumps(value))

cache = MultiLevelCache()

@app.get("/v1/rankings")
async def get_rankings():
    cache_key = "rankings:all"
    
    # Try cache
    cached = cache.get(cache_key)
    if cached:
        return cached
    
    # Fetch from database
    rankings = await fetch_rankings_from_db()
    
    # Cache result
    cache.set(cache_key, rankings)
    
    return rankings
```

**Expected Improvement:**
- Cache hit rate: 85% → 95%
- Response time: 30% improvement

**Effort:** 1-2 weeks
**Impact:** Medium

#### 4.2 Cache Warming (Priority: Low)

**Implementation:**
```python
# cache_warmer.py
from apscheduler.schedulers.background import BackgroundScheduler

scheduler = BackgroundScheduler()

@scheduler.scheduled_job('interval', minutes=5)
def warm_rankings_cache():
    """Pre-populate frequently accessed data"""
    popular_queries = [
        '/v1/rankings',
        '/v1/rankings?year=2024',
        '/v1/rankings/university/stanford',
        '/v1/rankings/university/mit',
    ]
    
    for query in popular_queries:
        try:
            result = fetch_and_cache(query)
            logger.info(f"Warmed cache for {query}")
        except Exception as e:
            logger.error(f"Failed to warm cache for {query}: {e}")

scheduler.start()
```

**Expected Improvement:**
- Reduced cold start latency
- Better user experience

**Effort:** 3-5 days
**Impact:** Low

---

## 5. Horizontal Scaling

### Current State
- Single-node deployment
- Limited to vertical scaling

### Recommendations

#### 5.1 Load Balancer Configuration (Priority: High)

**Implementation:**
```yaml
# docker-compose.scale.yml
version: '3.8'
services:
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
    depends_on:
      - api-1
      - api-2
      - api-3
  
  api-1:
    build: .
    environment:
      - NODE_ID=1
    
  api-2:
    build: .
    environment:
      - NODE_ID=2
    
  api-3:
    build: .
    environment:
      - NODE_ID=3
```

```nginx
# nginx.conf
upstream api_backend {
    least_conn;
    server api-1:8000;
    server api-2:8000;
    server api-3:8000;
    keepalive 32;
}

server {
    listen 80;
    
    location / {
        proxy_pass http://api_backend;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
    }
    
    location /health {
        access_log off;
        return 200 "healthy\n";
    }
}
```

**Expected Improvement:**
- Capacity: 3x increase
- High availability
- Better fault tolerance

**Effort:** 2-3 weeks
**Impact:** High

---

## 6. Monitoring and Alerting

### Implementation

```yaml
# prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'rankings-api'
    static_configs:
      - targets: ['api:8000']
    metrics_path: /metrics
  
  - job_name: 'node-exporter'
    static_configs:
      - targets: ['node-exporter:9100']

# alerting_rules.yml
groups:
  - name: rankings_alerts
    rules:
      - alert: HighLatency
        expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 2
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High latency detected"
      
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.01
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High error rate detected"
```

**Expected Improvement:**
- Proactive issue detection
- Faster incident response
- Better visibility

**Effort:** 1-2 weeks
**Impact:** High

---

## Implementation Priority Matrix

| Recommendation | Effort | Impact | Priority | Timeline |
|----------------|--------|--------|----------|----------|
| Elasticsearch | High | High | P1 | 2-3 weeks |
| Search caching | Low | High | P1 | 1 week |
| Async clustering | High | High | P1 | 2-3 weeks |
| Connection pool | Low | Medium | P2 | 1 day |
| Multi-level cache | Medium | Medium | P2 | 1-2 weeks |
| DB indexes | Medium | Medium | P2 | 3-5 days |
| Load balancer | High | High | P2 | 2-3 weeks |
| Monitoring | Medium | High | P2 | 1-2 weeks |
| Cache warming | Low | Low | P3 | 3-5 days |
| Resource limits | Medium | Medium | P3 | 1 week |

---

## Expected Overall Improvements

After implementing all recommendations:

| Metric | Current | Target | Improvement |
|--------|---------|--------|-------------|
| P95 Response Time | 2000ms | 500ms | 4x faster |
| P99 Response Time | 3000ms | 1000ms | 3x faster |
| Error Rate | 1.0% | 0.1% | 10x better |
| Throughput | 2000 RPS | 5000 RPS | 2.5x higher |
| Cache Hit Rate | 85% | 95% | 10% better |
| Max Concurrent Users | 10,000 | 25,000 | 2.5x higher |
