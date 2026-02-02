# Load Testing Suite for Rankings Platform

Comprehensive load testing suite for the Rankings Platform with support for k6, Artillery, and custom Python load generators.

## Overview

This load testing suite provides:
- **10,000 concurrent user simulation** for rankings page
- **API endpoint stress testing** up to 3,000 RPS
- **Database query performance** validation
- **Clustering algorithm performance** testing
- **Breaking point detection** and bottleneck analysis

## Directory Structure

```
zeta34_load_tests/
├── k6/                          # k6 JavaScript test scripts
│   ├── rankings_load_test.js    # Main rankings page load test
│   ├── database_load_test.js    # Database query performance test
│   └── clustering_load_test.js  # Clustering algorithm test
├── artillery/                   # Artillery YAML configurations
│   ├── rankings-test.yml        # Rankings page test config
│   ├── api-stress-test.yml      # API stress test config
│   ├── database-test.yml        # Database test config
│   ├── clustering-test.yml      # Clustering test config
│   └── functions.js             # Helper functions
├── python/                      # Python load generators
│   ├── load_generator.py        # Main load generator
│   ├── stress_tester.py         # Advanced stress testing
│   └── metrics_collector.py     # Metrics collection
├── results/                     # Expected results and analysis
│   ├── benchmarks.json          # Performance benchmarks
│   ├── expected_results.json    # Expected test results
│   ├── bottleneck_analysis.md   # Bottleneck analysis
│   └── optimization_recommendations.md
└── README.md                    # This file
```

## Quick Start

### Prerequisites

- **k6**: `brew install k6` (macOS) or see [k6 installation](https://k6.io/docs/get-started/installation/)
- **Artillery**: `npm install -g artillery`
- **Python 3.8+**: with `aiohttp` and `psutil` packages

```bash
# Install Python dependencies
pip install aiohttp psutil
```

### Running Tests

#### k6 Tests

```bash
# Run rankings page load test (10,000 users)
cd k6
k6 run rankings_load_test.js

# Run with custom base URL
k6 run -e BASE_URL=https://your-api.com rankings_load_test.js

# Run database load test
k6 run database_load_test.js

# Run clustering algorithm test
k6 run clustering_load_test.js

# Run with cloud execution (k6 Cloud)
k6 cloud rankings_load_test.js
```

#### Artillery Tests

```bash
# Run rankings page test
cd artillery
artillery run rankings-test.yml

# Run with custom target
artillery run -t https://your-api.com rankings-test.yml

# Run with output report
artillery run --output report.json rankings-test.yml
artillery report report.json

# Run API stress test
artillery run api-stress-test.yml

# Run database test
artillery run database-test.yml

# Run clustering test
artillery run clustering-test.yml
```

#### Python Load Generator

```bash
# Run rankings page load test
cd python
python load_generator.py --scenario rankings --users 10000 --duration 1800

# Run API stress test
python load_generator.py --scenario api --rps 3000 --duration 600

# Run database test
python load_generator.py --scenario database --users 2000 --duration 900

# Run clustering test
python load_generator.py --scenario clustering --users 500 --duration 1800

# Custom base URL
python load_generator.py --scenario rankings --users 1000 --base-url https://your-api.com
```

#### Python Stress Tester

```bash
# Breaking point detection
python stress_tester.py --mode breaking-point --start-users 100 --max-users 50000

# Memory leak detection (60 minutes)
python stress_tester.py --mode memory-leak --duration 3600

# Connection pool stress test
python stress_tester.py --mode connection-pool --max-connections 1000

# Cache performance test
python stress_tester.py --mode cache --duration 300
```

#### Metrics Collector

```bash
# Real-time metrics collection
python metrics_collector.py --real-time --interval 10

# Export metrics to file
python metrics_collector.py --output my-metrics.json --window-size 60
```

## Performance Targets

### Response Time Targets

| Metric | P50 | P95 | P99 | Critical |
|--------|-----|-----|-----|----------|
| Page Load | 500ms | 2000ms | 3000ms | 5000ms |
| API Response | 100ms | 500ms | 1000ms | 3000ms |
| DB Simple Query | 5ms | 10ms | 20ms | 100ms |
| DB Complex Query | 50ms | 100ms | 200ms | 1000ms |
| Clustering (Small) | 50ms | 100ms | 200ms | 500ms |
| Clustering (Medium) | 250ms | 500ms | 1000ms | 3000ms |
| Clustering (Large) | 1000ms | 2000ms | 5000ms | 10000ms |

### Throughput Targets

| Load Level | RPS | Concurrent Users |
|------------|-----|------------------|
| Normal | 1000 | 1000 |
| High | 2000 | 5000 |
| Peak | 3000 | 10000 |
| Maximum | 5000 | 20000 |

### Error Rate Targets

| Level | Target | Warning | Critical |
|-------|--------|---------|----------|
| Error Rate | 0.1% | 1.0% | 5.0% |

## Test Scenarios

### 1. Rankings Page Load Test

**Duration:** 60 minutes  
**Users:** Up to 10,000 concurrent  
**Endpoints Tested:**
- GET /v1/rankings
- GET /v1/rankings/university/{id}
- GET /v1/rankings/subject/{id}
- GET /v1/rankings/search
- GET /v1/rankings/compare
- GET /v1/rankings/university/{id}/history

**Ramp-up Pattern:**
```
0-5 min:    0 → 1,000 users
5-10 min:   1,000 → 5,000 users
10-20 min:  5,000 → 10,000 users
20-30 min:  10,000 users sustained
30-35 min:  10,000 → 5,000 users
35-40 min:  5,000 → 0 users
```

### 2. API Stress Test

**Duration:** 30 minutes  
**Target RPS:** Up to 3,000  
**Endpoints Tested:**
- GET /health
- GET /v1/rankings
- GET /v1/rankings/university/{id}
- GET /v1/rankings/subject/{id}

**Load Pattern:**
```
0-5 min:    500 RPS
5-10 min:   1,000 RPS
10-20 min:  2,000 RPS
20-25 min:  3,000 RPS
25-30 min:  1,000 RPS (cool down)
```

### 3. Database Query Performance Test

**Duration:** 45 minutes  
**Concurrent Users:** 2,000  
**Query Types:**
- Simple SELECT (40%)
- Index Lookup (20%)
- Complex JOIN (15%)
- Aggregation (10%)
- Full-text Search (8%)
- Write Operations (5%)
- Cache Test (2%)

### 4. Clustering Algorithm Test

**Duration:** 60 minutes  
**Algorithms Tested:**
- K-Means (30%)
- Hierarchical (25%)
- DBSCAN (15%)
- Spectral (10%)
- Gaussian Mixture Model (10%)

**Dataset Sizes:**
- Small: 1,000 records
- Medium: 10,000 records
- Large: 50,000 records

## Stress Testing

### Breaking Point Detection

Finds the maximum load the system can handle before performance degrades:

```bash
python stress_tester.py --mode breaking-point \
  --start-users 100 \
  --max-users 50000 \
  --step 100 \
  --step-duration 60
```

**Indicators:**
- Error rate exceeds 5%
- Latency increases 3x from baseline
- Connection pool exhaustion
- Memory usage exceeds limits

### Memory Leak Detection

Detects memory leaks over extended periods:

```bash
python stress_tester.py --mode memory-leak --duration 3600
```

**Thresholds:**
- Memory growth > 100MB over test period
- Sample interval: 60 seconds

### Connection Pool Stress

Tests connection pool limits:

```bash
python stress_tester.py --mode connection-pool --max-connections 1000
```

**Configuration:**
- Max connections: 1,000
- Concurrent requests: 2x pool size
- Duration: 5 minutes

## Interpreting Results

### Success Criteria

A test is considered **PASS** when:
- P95 response time < target
- P99 response time < target
- Error rate < 1%
- No connection pool exhaustion
- No memory leaks detected

### Warning Indicators

- P95 response time > target but < 2x target
- Error rate between 1% and 5%
- Connection pool utilization > 80%
- Memory growth > 50MB over test period

### Critical Issues

- P95 response time > 2x target
- Error rate > 5%
- Connection pool exhaustion
- Memory leak detected
- Service unavailable errors

## Customization

### Custom Test Data

Create CSV files in `data/` directory:

```csv
# universities.csv
university_id,university_name,country
stanford,Stanford University,USA
mit,MIT,USA
harvard,Harvard University,USA
```

```csv
# subjects.csv
subject_id,subject_name
cs,Computer Science
engineering,Engineering
business,Business
```

### Custom Scenarios

Add new scenarios to k6 scripts:

```javascript
// Add to rankings_load_test.js
group('Custom Scenario', () => {
  const response = http.get(`${BASE_URL}/v1/custom-endpoint`);
  check(response, {
    'custom status is 200': (r) => r.status === 200,
    'custom response time < 500ms': (r) => r.timings.duration < 500,
  });
});
```

## CI/CD Integration

### GitHub Actions

```yaml
# .github/workflows/load-test.yml
name: Load Test

on:
  schedule:
    - cron: '0 2 * * *'  # Daily at 2 AM

jobs:
  load-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup k6
        uses: grafana/setup-k6@v1
        
      - name: Run k6 tests
        run: k6 run k6/rankings_load_test.js
        
      - name: Upload results
        uses: actions/upload-artifact@v3
        with:
          name: k6-results
          path: results/
```

### Jenkins

```groovy
// Jenkinsfile
pipeline {
    agent any
    
    stages {
        stage('Load Test') {
            steps {
                sh 'artillery run artillery/rankings-test.yml'
            }
        }
    }
    
    post {
        always {
            publishHTML([
                reportDir: 'report',
                reportFiles: 'report.html',
                reportName: 'Load Test Report'
            ])
        }
    }
}
```

## Troubleshooting

### Common Issues

#### k6 Connection Errors
```
ERRO[0001] dial tcp: lookup api.example.com: no such host
```
**Solution:** Check BASE_URL environment variable

#### Artillery Timeout
```
Request timeout after 10s
```
**Solution:** Increase timeout in config: `timeout: 30`

#### Python Async Errors
```
RuntimeError: Event loop is closed
```
**Solution:** Use `asyncio.run()` properly or upgrade Python

### Performance Tuning

#### k6
```javascript
// Increase virtual users per CPU
export const options = {
  vus: 10000,
  duration: '30m',
  // Use more CPUs
  systemTags: { name: '...' },
};
```

#### Artillery
```yaml
config:
  # Increase workers
  pool: 50
  # Increase timeout
  timeout: 30
```

#### Python
```python
# Increase connection pool size
connector = aiohttp.TCPConnector(limit=1000)
session = aiohttp.ClientSession(connector=connector)
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Add your test scenarios
4. Update documentation
5. Submit a pull request

## License

MIT License - See LICENSE file for details

## Support

For issues and questions:
- Create an issue in the repository
- Contact the development team
- Check the troubleshooting section

## Resources

- [k6 Documentation](https://k6.io/docs/)
- [Artillery Documentation](https://www.artillery.io/docs)
- [Python asyncio](https://docs.python.org/3/library/asyncio.html)
- [Performance Testing Best Practices](https://example.com/best-practices)
