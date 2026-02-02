/**
 * k6 Load Test Script - Rankings Page Performance
 * Target: 10,000 concurrent users viewing rankings
 * 
 * Performance Targets:
 * - Page load time < 2 seconds (p95)
 * - API response time < 500ms (p95)
 * - 99th percentile latency < 3 seconds
 * - Error rate < 1%
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter, Gauge } from 'k6/metrics';

// Custom metrics
const apiResponseTime = new Trend('api_response_time');
const pageLoadTime = new Trend('page_load_time');
const errorRate = new Rate('error_rate');
const activeUsers = new Gauge('active_users');
const dbQueryTime = new Trend('db_query_time');
const clusteringTime = new Trend('clustering_time');

// Test configuration
export const options = {
  scenarios: {
    // Scenario 1: Gradual ramp-up to 10,000 users
    ramp_up: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '5m', target: 1000 },   // Ramp to 1,000 users
        { duration: '5m', target: 5000 },   // Ramp to 5,000 users
        { duration: '10m', target: 10000 }, // Ramp to 10,000 users
        { duration: '10m', target: 10000 }, // Hold at 10,000 users
        { duration: '5m', target: 5000 },   // Ramp down
        { duration: '5m', target: 0 },      // Cool down
      ],
      gracefulRampDown: '30s',
    },
    
    // Scenario 2: Spike test - sudden traffic surge
    spike_test: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 1000 },   // Normal load
        { duration: '30s', target: 15000 }, // Spike to 15,000 users
        { duration: '5m', target: 15000 },  // Hold spike
        { duration: '30s', target: 1000 },  // Return to normal
        { duration: '2m', target: 1000 },   // Stabilize
      ],
      startTime: '35m', // Start after ramp_up completes
    },
    
    // Scenario 3: Constant load test
    constant_load: {
      executor: 'constant-vus',
      vus: 5000,
      duration: '15m',
      startTime: '45m',
    },
    
    // Scenario 4: API endpoint stress test
    api_stress: {
      executor: 'ramping-arrival-rate',
      startRate: 100,
      timeUnit: '1s',
      stages: [
        { duration: '5m', target: 500 },   // 500 req/s
        { duration: '5m', target: 1000 },  // 1,000 req/s
        { duration: '10m', target: 2000 }, // 2,000 req/s
        { duration: '5m', target: 3000 },  // 3,000 req/s peak
        { duration: '5m', target: 1000 },  // Cool down
      ],
      preAllocatedVUs: 500,
      maxVUs: 10000,
      startTime: '65m',
    },
  },
  
  thresholds: {
    // Performance thresholds
    http_req_duration: ['p(95)<2000', 'p(99)<3000'], // 95% < 2s, 99% < 3s
    http_req_duration{status:200}: ['p(95)<500'],     // API 95% < 500ms
    http_req_failed: ['rate<0.01'],                    // Error rate < 1%
    
    // Custom metric thresholds
    api_response_time: ['p(95)<500', 'p(99)<1000'],
    page_load_time: ['p(95)<2000', 'p(99)<3000'],
    db_query_time: ['p(95)<100', 'p(99)<200'],
    clustering_time: ['p(95)<500', 'p(99)<1000'],
    error_rate: ['rate<0.01'],
  },
  
  // Cloud execution settings
  cloud: {
    distribution: {
      'amazon:us:ashburn': { loadZone: 'amazon:us:ashburn', percent: 50 },
      'amazon:eu:frankfurt': { loadZone: 'amazon:eu:frankfurt', percent: 30 },
      'amazon:ap:sydney': { loadZone: 'amazon:ap:sydney', percent: 20 },
    },
  },
};

// Base URL configuration
const BASE_URL = __ENV.BASE_URL || 'https://api.rankings.example.com';
const API_VERSION = __ENV.API_VERSION || 'v1';

// Test data - university IDs for realistic requests
const UNIVERSITY_IDS = [
  'stanford', 'mit', 'harvard', 'oxford', 'cambridge',
  'caltech', 'eth-zurich', 'imperial', 'uchicago', 'ucl'
];

const RANKING_TYPES = ['overall', 'subject', 'regional', 'research', 'teaching'];
const SUBJECTS = ['cs', 'engineering', 'business', 'medicine', 'physics'];
const YEARS = [2024, 2023, 2022];

// Helper function to get random item from array
function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Helper function to generate random user session
function generateSession() {
  return {
    userId: `user_${Math.random().toString(36).substring(7)}`,
    sessionId: `sess_${Date.now()}_${Math.random().toString(36).substring(7)}`,
  };
}

// Main test function
export default function () {
  const session = generateSession();
  activeUsers.add(1);
  
  group('Rankings Page Load Test', () => {
    const pageLoadStart = Date.now();
    
    // Test 1: Get main rankings page
    group('Main Rankings Page', () => {
      const response = http.get(`${BASE_URL}/${API_VERSION}/rankings`, {
        headers: {
          'Accept': 'application/json',
          'X-User-ID': session.userId,
          'X-Session-ID': session.sessionId,
        },
        tags: { endpoint: 'rankings_list' },
      });
      
      const success = check(response, {
        'rankings page status is 200': (r) => r.status === 200,
        'rankings page loads within 2s': (r) => r.timings.duration < 2000,
        'rankings page has data': (r) => r.json() && r.json().length > 0,
      });
      
      errorRate.add(!success);
      pageLoadTime.add(Date.now() - pageLoadStart);
    });
    
    sleep(Math.random() * 2 + 1); // Think time: 1-3 seconds
    
    // Test 2: Get specific university ranking
    group('University Detail Page', () => {
      const uniId = randomItem(UNIVERSITY_IDS);
      const apiStart = Date.now();
      
      const response = http.get(
        `${BASE_URL}/${API_VERSION}/rankings/university/${uniId}`,
        {
          headers: {
            'Accept': 'application/json',
            'X-User-ID': session.userId,
          },
          tags: { endpoint: 'university_detail' },
        }
      );
      
      const success = check(response, {
        'university detail status is 200': (r) => r.status === 200,
        'university detail API < 500ms': (r) => r.timings.duration < 500,
        'university has ranking data': (r) => {
          try {
            const json = r.json();
            return json && json.ranking !== undefined;
          } catch (e) {
            return false;
          }
        },
      });
      
      errorRate.add(!success);
      apiResponseTime.add(Date.now() - apiStart);
    });
    
    sleep(Math.random() * 2 + 1);
    
    // Test 3: Get subject-specific rankings
    group('Subject Rankings', () => {
      const subject = randomItem(SUBJECTS);
      const year = randomItem(YEARS);
      const apiStart = Date.now();
      
      const response = http.get(
        `${BASE_URL}/${API_VERSION}/rankings/subject/${subject}?year=${year}`,
        {
          headers: { 'Accept': 'application/json' },
          tags: { endpoint: 'subject_rankings' },
        }
      );
      
      const success = check(response, {
        'subject rankings status is 200': (r) => r.status === 200,
        'subject rankings API < 500ms': (r) => r.timings.duration < 500,
      });
      
      errorRate.add(!success);
      apiResponseTime.add(Date.now() - apiStart);
    });
    
    sleep(Math.random() * 2 + 1);
    
    // Test 4: Get regional rankings
    group('Regional Rankings', () => {
      const regions = ['north-america', 'europe', 'asia', 'oceania'];
      const region = randomItem(regions);
      const apiStart = Date.now();
      
      const response = http.get(
        `${BASE_URL}/${API_VERSION}/rankings/region/${region}`,
        {
          headers: { 'Accept': 'application/json' },
          tags: { endpoint: 'regional_rankings' },
        }
      );
      
      const success = check(response, {
        'regional rankings status is 200': (r) => r.status === 200,
        'regional rankings API < 500ms': (r) => r.timings.duration < 500,
      });
      
      errorRate.add(!success);
      apiResponseTime.add(Date.now() - apiStart);
    });
    
    sleep(Math.random() * 2 + 1);
    
    // Test 5: Search rankings
    group('Search Rankings', () => {
      const searchTerms = ['stanford', 'mit', 'harvard', 'computer', 'engineering'];
      const term = randomItem(searchTerms);
      const apiStart = Date.now();
      
      const response = http.get(
        `${BASE_URL}/${API_VERSION}/rankings/search?q=${encodeURIComponent(term)}`,
        {
          headers: { 'Accept': 'application/json' },
          tags: { endpoint: 'search_rankings' },
        }
      );
      
      const success = check(response, {
        'search rankings status is 200': (r) => r.status === 200,
        'search rankings API < 500ms': (r) => r.timings.duration < 500,
      });
      
      errorRate.add(!success);
      apiResponseTime.add(Date.now() - apiStart);
    });
    
    sleep(Math.random() * 2 + 1);
    
    // Test 6: Compare universities
    group('Compare Universities', () => {
      const uni1 = randomItem(UNIVERSITY_IDS);
      const uni2 = randomItem(UNIVERSITY_IDS);
      const apiStart = Date.now();
      
      const response = http.get(
        `${BASE_URL}/${API_VERSION}/rankings/compare?unis=${uni1},${uni2}`,
        {
          headers: { 'Accept': 'application/json' },
          tags: { endpoint: 'compare_universities' },
        }
      );
      
      const success = check(response, {
        'compare status is 200': (r) => r.status === 200,
        'compare API < 500ms': (r) => r.timings.duration < 500,
      });
      
      errorRate.add(!success);
      apiResponseTime.add(Date.now() - apiStart);
    });
    
    sleep(Math.random() * 2 + 1);
    
    // Test 7: Get historical rankings data
    group('Historical Rankings', () => {
      const uniId = randomItem(UNIVERSITY_IDS);
      const apiStart = Date.now();
      
      const response = http.get(
        `${BASE_URL}/${API_VERSION}/rankings/university/${uniId}/history`,
        {
          headers: { 'Accept': 'application/json' },
          tags: { endpoint: 'historical_rankings' },
        }
      );
      
      const success = check(response, {
        'historical rankings status is 200': (r) => r.status === 200,
        'historical rankings API < 500ms': (r) => r.timings.duration < 500,
      });
      
      errorRate.add(!success);
      apiResponseTime.add(Date.now() - apiStart);
    });
  });
  
  activeUsers.add(-1);
}

// Setup function - runs once before test
export function setup() {
  console.log('Starting load test...');
  console.log(`Target URL: ${BASE_URL}`);
  console.log('Performance Targets:');
  console.log('  - Page load time (p95): < 2 seconds');
  console.log('  - API response time (p95): < 500ms');
  console.log('  - Database query time (p95): < 100ms');
  console.log('  - Clustering time (p95): < 500ms');
  console.log('  - Error rate: < 1%');
  
  // Health check
  const healthCheck = http.get(`${BASE_URL}/health`);
  if (healthCheck.status !== 200) {
    console.error('Health check failed! Aborting test.');
    return { abort: true };
  }
  
  return { startTime: Date.now() };
}

// Teardown function - runs once after test
export function teardown(data) {
  const duration = (Date.now() - data.startTime) / 1000 / 60;
  console.log(`\nLoad test completed. Duration: ${duration.toFixed(2)} minutes`);
}
