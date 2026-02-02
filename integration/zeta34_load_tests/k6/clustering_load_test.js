/**
 * k6 Clustering Algorithm Load Test Script
 * Target: Clustering algorithm performance with full dataset
 * 
 * Performance Targets:
 * - Small dataset (< 1000 records): < 100ms
 * - Medium dataset (1000-10000 records): < 500ms
 * - Large dataset (10000+ records): < 2000ms
 * - Memory usage: < 2GB
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Gauge } from 'k6/metrics';

// Custom metrics
const clusteringTime = new Trend('clustering_time');
const clusteringMemory = new Gauge('clustering_memory_mb');
const clusteringAccuracy = new Gauge('clustering_accuracy');
const algorithmErrors = new Counter('algorithm_errors');

export const options = {
  scenarios: {
    // Small dataset clustering test
    small_dataset: {
      executor: 'constant-vus',
      vus: 100,
      duration: '5m',
    },
    
    // Medium dataset clustering test
    medium_dataset: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 50 },
        { duration: '5m', target: 100 },
        { duration: '5m', target: 200 },
        { duration: '3m', target: 100 },
        { duration: '2m', target: 0 },
      ],
      startTime: '5m',
    },
    
    // Large dataset clustering test
    large_dataset: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '5m', target: 50 },
        { duration: '10m', target: 100 },
        { duration: '5m', target: 50 },
      ],
      startTime: '20m',
    },
    
    // Concurrent clustering requests
    concurrent_clustering: {
      executor: 'constant-arrival-rate',
      rate: 50,
      timeUnit: '1s',
      duration: '10m',
      preAllocatedVUs: 100,
      maxVUs: 500,
      startTime: '40m',
    },
  },
  
  thresholds: {
    clustering_time: ['p(95)<2000', 'p(99)<5000'],
    http_req_duration: ['p(95)<3000'],
    http_req_failed: ['rate<0.05'],
    clustering_memory_mb: ['value<2048'], // 2GB max
    algorithm_errors: ['count<10'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'https://api.rankings.example.com';

// Clustering algorithms to test
const ALGORITHMS = ['kmeans', 'hierarchical', 'dbscan', 'spectral', 'gmm'];

// Dataset sizes
const DATASET_SIZES = ['small', 'medium', 'large', 'full'];

// Feature sets for clustering
const FEATURE_SETS = [
  'ranking_metrics',
  'research_output',
  'teaching_quality',
  'international_outlook',
  'industry_income',
  'all_features',
];

export default function () {
  group('Clustering Algorithm Performance Tests', () => {
    // Test 1: K-Means Clustering
    group('K-Means Clustering', () => {
      const datasetSize = DATASET_SIZES[Math.floor(Math.random() * DATASET_SIZES.length)];
      const nClusters = Math.floor(Math.random() * 8) + 3; // 3-10 clusters
      
      const startTime = Date.now();
      
      const response = http.post(
        `${BASE_URL}/v1/clustering/kmeans`,
        JSON.stringify({
          datasetSize: datasetSize,
          nClusters: nClusters,
          features: ['ranking', 'research_score', 'teaching_score'],
          maxIterations: 100,
        }),
        {
          headers: { 'Content-Type': 'application/json' },
          tags: { algorithm: 'kmeans', dataset_size: datasetSize },
        }
      );
      
      const duration = Date.now() - startTime;
      clusteringTime.add(duration);
      
      const success = check(response, {
        'kmeans status is 200': (r) => r.status === 200,
        'kmeans completes within timeout': (r) => duration < 5000,
      });
      
      if (!success) {
        algorithmErrors.add(1);
      }
      
      if (response.status === 200) {
        const json = response.json();
        if (json && json.memoryUsageMB) {
          clusteringMemory.add(json.memoryUsageMB);
        }
        if (json && json.silhouetteScore) {
          clusteringAccuracy.add(json.silhouetteScore);
        }
      }
    });
    
    sleep(Math.random() * 2 + 1);
    
    // Test 2: Hierarchical Clustering
    group('Hierarchical Clustering', () => {
      const datasetSize = 'medium';
      const linkage = ['ward', 'complete', 'average'][Math.floor(Math.random() * 3)];
      
      const startTime = Date.now();
      
      const response = http.post(
        `${BASE_URL}/v1/clustering/hierarchical`,
        JSON.stringify({
          datasetSize: datasetSize,
          linkage: linkage,
          features: ['all_features'],
          maxClusters: 10,
        }),
        {
          headers: { 'Content-Type': 'application/json' },
          tags: { algorithm: 'hierarchical', dataset_size: datasetSize },
        }
      );
      
      const duration = Date.now() - startTime;
      clusteringTime.add(duration);
      
      const success = check(response, {
        'hierarchical status is 200': (r) => r.status === 200,
        'hierarchical < 2000ms': (r) => duration < 2000,
      });
      
      if (!success) {
        algorithmErrors.add(1);
      }
    });
    
    sleep(Math.random() * 2 + 1);
    
    // Test 3: DBSCAN Clustering
    group('DBSCAN Clustering', () => {
      const datasetSize = 'small';
      const eps = 0.3 + Math.random() * 0.4; // 0.3-0.7
      const minSamples = Math.floor(Math.random() * 8) + 3; // 3-10
      
      const startTime = Date.now();
      
      const response = http.post(
        `${BASE_URL}/v1/clustering/dbscan`,
        JSON.stringify({
          datasetSize: datasetSize,
          eps: eps,
          minSamples: minSamples,
          features: ['ranking', 'research_score'],
        }),
        {
          headers: { 'Content-Type': 'application/json' },
          tags: { algorithm: 'dbscan', dataset_size: datasetSize },
        }
      );
      
      const duration = Date.now() - startTime;
      clusteringTime.add(duration);
      
      const success = check(response, {
        'dbscan status is 200': (r) => r.status === 200,
        'dbscan < 1000ms': (r) => duration < 1000,
      });
      
      if (!success) {
        algorithmErrors.add(1);
      }
    });
    
    sleep(Math.random() * 2 + 1);
    
    // Test 4: Spectral Clustering
    group('Spectral Clustering', () => {
      const datasetSize = 'small';
      const nClusters = 5;
      
      const startTime = Date.now();
      
      const response = http.post(
        `${BASE_URL}/v1/clustering/spectral`,
        JSON.stringify({
          datasetSize: datasetSize,
          nClusters: nClusters,
          features: ['ranking', 'research_score', 'teaching_score'],
          affinity: 'rbf',
        }),
        {
          headers: { 'Content-Type': 'application/json' },
          tags: { algorithm: 'spectral', dataset_size: datasetSize },
        }
      );
      
      const duration = Date.now() - startTime;
      clusteringTime.add(duration);
      
      const success = check(response, {
        'spectral status is 200': (r) => r.status === 200,
        'spectral < 3000ms': (r) => duration < 3000,
      });
      
      if (!success) {
        algorithmErrors.add(1);
      }
    });
    
    sleep(Math.random() * 2 + 1);
    
    // Test 5: Gaussian Mixture Model
    group('Gaussian Mixture Model', () => {
      const datasetSize = 'medium';
      const nComponents = Math.floor(Math.random() * 5) + 3; // 3-7 components
      
      const startTime = Date.now();
      
      const response = http.post(
        `${BASE_URL}/v1/clustering/gmm`,
        JSON.stringify({
          datasetSize: datasetSize,
          nComponents: nComponents,
          features: ['all_features'],
          covarianceType: 'full',
        }),
        {
          headers: { 'Content-Type': 'application/json' },
          tags: { algorithm: 'gmm', dataset_size: datasetSize },
        }
      );
      
      const duration = Date.now() - startTime;
      clusteringTime.add(duration);
      
      const success = check(response, {
        'gmm status is 200': (r) => r.status === 200,
        'gmm < 2000ms': (r) => duration < 2000,
      });
      
      if (!success) {
        algorithmErrors.add(1);
      }
    });
    
    sleep(Math.random() * 2 + 1);
    
    // Test 6: Get clustering results
    group('Get Clustering Results', () => {
      const jobId = `cluster_${Math.floor(Math.random() * 10000)}`;
      
      const startTime = Date.now();
      
      const response = http.get(
        `${BASE_URL}/v1/clustering/results/${jobId}`,
        { tags: { operation: 'get_results' } }
      );
      
      const duration = Date.now() - startTime;
      clusteringTime.add(duration);
      
      check(response, {
        'get results status is 200 or 202': (r) => r.status === 200 || r.status === 202,
        'get results < 500ms': (r) => duration < 500,
      });
    });
    
    sleep(Math.random() * 2 + 1);
    
    // Test 7: Compare clustering algorithms
    group('Compare Clustering Algorithms', () => {
      const startTime = Date.now();
      
      const response = http.post(
        `${BASE_URL}/v1/clustering/compare`,
        JSON.stringify({
          datasetSize: 'small',
          algorithms: ['kmeans', 'hierarchical', 'dbscan'],
          features: ['ranking', 'research_score'],
          metrics: ['silhouette', 'calinski_harabasz', 'davies_bouldin'],
        }),
        {
          headers: { 'Content-Type': 'application/json' },
          tags: { operation: 'compare_algorithms' },
        }
      );
      
      const duration = Date.now() - startTime;
      clusteringTime.add(duration);
      
      check(response, {
        'compare status is 200': (r) => r.status === 200,
        'compare < 5000ms': (r) => duration < 5000,
      });
    });
  });
  
  sleep(Math.random() * 3 + 2);
}

export function setup() {
  console.log('Starting clustering algorithm load test...');
  console.log('Testing clustering performance with various dataset sizes');
  console.log('Performance Targets:');
  console.log('  - Small dataset (< 1000 records): < 100ms (p95)');
  console.log('  - Medium dataset (1000-10000 records): < 500ms (p95)');
  console.log('  - Large dataset (10000+ records): < 2000ms (p95)');
  console.log('  - Memory usage: < 2GB');
  
  return { startTime: Date.now() };
}

export function teardown(data) {
  const duration = (Date.now() - data.startTime) / 1000 / 60;
  console.log(`Clustering load test completed. Duration: ${duration.toFixed(2)} minutes`);
}
