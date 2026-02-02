/**
 * k6 Database Load Test Script
 * Target: Database query performance under load
 * 
 * Performance Targets:
 * - Simple queries: < 10ms (p95)
 * - Complex queries: < 100ms (p95)
 * - Aggregation queries: < 200ms (p95)
 * - Connection pool: No exhaustion
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// Custom metrics
const dbQueryTime = new Trend('db_query_time');
const dbConnectionErrors = new Counter('db_connection_errors');
const dbTimeoutErrors = new Counter('db_timeout_errors');
const cacheHitRate = new Rate('cache_hit_rate');

export const options = {
  scenarios: {
    // Database query load test
    db_queries: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 100 },
        { duration: '3m', target: 500 },
        { duration: '5m', target: 1000 },
        { duration: '10m', target: 2000 },
        { duration: '5m', target: 1000 },
        { duration: '3m', target: 500 },
        { duration: '2m', target: 0 },
      ],
    },
    
    // Connection pool stress test
    connection_pool: {
      executor: 'constant-arrival-rate',
      rate: 500,
      timeUnit: '1s',
      duration: '10m',
      preAllocatedVUs: 200,
      maxVUs: 1000,
      startTime: '15m',
    },
    
    // Cache performance test
    cache_test: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '5m', target: 500 },
        { duration: '10m', target: 1000 },
        { duration: '5m', target: 500 },
      ],
      startTime: '30m',
    },
  },
  
  thresholds: {
    db_query_time: ['p(95)<100', 'p(99)<200'],
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
    db_connection_errors: ['count<10'],
    db_timeout_errors: ['count<5'],
    cache_hit_rate: ['rate>0.8'], // 80% cache hit rate target
  },
};

const BASE_URL = __ENV.BASE_URL || 'https://api.rankings.example.com';

// Query types to test
const QUERY_TYPES = [
  'simple_select',
  'complex_join',
  'aggregation',
  'full_text_search',
  'time_series',
];

export default function () {
  group('Database Query Performance Tests', () => {
    // Test 1: Simple SELECT queries
    group('Simple SELECT Queries', () => {
      const queryStart = Date.now();
      
      const response = http.get(
        `${BASE_URL}/v1/db-test/simple-select?limit=100`,
        { tags: { query_type: 'simple_select' } }
      );
      
      const duration = Date.now() - queryStart;
      dbQueryTime.add(duration);
      
      check(response, {
        'simple select status is 200': (r) => r.status === 200,
        'simple select < 10ms': (r) => duration < 10,
      });
      
      if (response.status === 503) {
        dbConnectionErrors.add(1);
      }
      if (response.status === 504) {
        dbTimeoutErrors.add(1);
      }
    });
    
    sleep(0.1);
    
    // Test 2: Complex JOIN queries
    group('Complex JOIN Queries', () => {
      const queryStart = Date.now();
      
      const response = http.get(
        `${BASE_URL}/v1/db-test/complex-join?tables=rankings,universities,metrics`,
        { tags: { query_type: 'complex_join' } }
      );
      
      const duration = Date.now() - queryStart;
      dbQueryTime.add(duration);
      
      check(response, {
        'complex join status is 200': (r) => r.status === 200,
        'complex join < 100ms': (r) => duration < 100,
      });
    });
    
    sleep(0.1);
    
    // Test 3: Aggregation queries
    group('Aggregation Queries', () => {
      const queryStart = Date.now();
      
      const response = http.get(
        `${BASE_URL}/v1/db-test/aggregation?groupBy=country,year`,
        { tags: { query_type: 'aggregation' } }
      );
      
      const duration = Date.now() - queryStart;
      dbQueryTime.add(duration);
      
      check(response, {
        'aggregation status is 200': (r) => r.status === 200,
        'aggregation < 200ms': (r) => duration < 200,
      });
    });
    
    sleep(0.1);
    
    // Test 4: Full-text search queries
    group('Full-Text Search Queries', () => {
      const searchTerms = ['stanford', 'computer science', 'engineering', 'research'];
      const term = searchTerms[Math.floor(Math.random() * searchTerms.length)];
      
      const queryStart = Date.now();
      
      const response = http.get(
        `${BASE_URL}/v1/db-test/search?q=${encodeURIComponent(term)}`,
        { tags: { query_type: 'full_text_search' } }
      );
      
      const duration = Date.now() - queryStart;
      dbQueryTime.add(duration);
      
      check(response, {
        'search status is 200': (r) => r.status === 200,
        'search < 100ms': (r) => duration < 100,
      });
    });
    
    sleep(0.1);
    
    // Test 5: Time-series queries
    group('Time-Series Queries', () => {
      const queryStart = Date.now();
      
      const response = http.get(
        `${BASE_URL}/v1/db-test/time-series?metric=ranking&years=5`,
        { tags: { query_type: 'time_series' } }
      );
      
      const duration = Date.now() - queryStart;
      dbQueryTime.add(duration);
      
      check(response, {
        'time-series status is 200': (r) => r.status === 200,
        'time-series < 150ms': (r) => duration < 150,
      });
    });
    
    sleep(0.1);
    
    // Test 6: Cache performance
    group('Cache Performance', () => {
      const cacheKey = `ranking_${Math.floor(Math.random() * 1000)}`;
      
      const response = http.get(
        `${BASE_URL}/v1/cache-test?key=${cacheKey}`,
        { tags: { query_type: 'cache_test' } }
      );
      
      if (response.status === 200) {
        const json = response.json();
        if (json && json.cacheHit !== undefined) {
          cacheHitRate.add(json.cacheHit);
        }
      }
      
      check(response, {
        'cache test status is 200': (r) => r.status === 200,
      });
    });
    
    sleep(0.1);
    
    // Test 7: Write operations (INSERT/UPDATE)
    group('Write Operations', () => {
      const queryStart = Date.now();
      
      const payload = JSON.stringify({
        universityId: `uni_${Math.floor(Math.random() * 1000)}`,
        metric: 'test_metric',
        value: Math.random() * 100,
        timestamp: Date.now(),
      });
      
      const response = http.post(
        `${BASE_URL}/v1/db-test/write`,
        payload,
        {
          headers: { 'Content-Type': 'application/json' },
          tags: { query_type: 'write_operation' },
        }
      );
      
      const duration = Date.now() - queryStart;
      dbQueryTime.add(duration);
      
      check(response, {
        'write status is 200 or 201': (r) => r.status === 200 || r.status === 201,
        'write < 50ms': (r) => duration < 50,
      });
    });
  });
  
  sleep(Math.random() * 0.5);
}

export function setup() {
  console.log('Starting database load test...');
  console.log('Testing database query performance under load');
  console.log('Targets:');
  console.log('  - Simple queries: < 10ms (p95)');
  console.log('  - Complex queries: < 100ms (p95)');
  console.log('  - Aggregation queries: < 200ms (p95)');
  console.log('  - Cache hit rate: > 80%');
  
  return { startTime: Date.now() };
}

export function teardown(data) {
  const duration = (Date.now() - data.startTime) / 1000 / 60;
  console.log(`Database load test completed. Duration: ${duration.toFixed(2)} minutes`);
}
