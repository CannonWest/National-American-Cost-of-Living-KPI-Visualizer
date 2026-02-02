# Performance Budget
## US Economic Indicators Dashboard - Performance Targets & Limits

**Document Version:** 1.0.0  
**Author:** Agent Delta-27 (Performance Optimizer)  
**Last Updated:** 2024

---

## Table of Contents

1. [Overview](#overview)
2. [Page Budgets](#page-budgets)
3. [Resource Budgets](#resource-budgets)
4. [API Response Budgets](#api-response-budgets)
5. [Core Web Vitals Targets](#core-web-vitals-targets)
6. [Monitoring & Enforcement](#monitoring--enforcement)

---

## Overview

This document defines the performance budgets for the US Economic Indicators Dashboard. Performance budgets are critical for maintaining fast load times and excellent user experience.

### Budget Philosophy

- **Enforceable**: Budgets must be measurable and enforceable in CI/CD
- **Realistic**: Based on actual user needs and device capabilities
- **Flexible**: Allow temporary exceedances with approval
- **Reviewed**: Regularly updated based on performance data

---

## Page Budgets

### Load Time Targets by Page

| Page | Target | Maximum | Priority |
|------|--------|---------|----------|
| **Homepage** | < 1.5s | < 2.5s | Critical |
| **Rankings Page** | < 1.5s | < 2s | Critical |
| **State Detail Page** | < 2s | < 3s | High |
| **Historical Charts** | < 2s | < 3s | High |
| **Cluster Visualization** | < 2.5s | < 4s | Medium |
| **Search Results** | < 1s | < 2s | High |
| **About/Static Pages** | < 1s | < 2s | Low |

### Page Size Budgets

| Page | JS Budget | CSS Budget | Images | Total |
|------|-----------|------------|--------|-------|
| **Homepage** | 150 KB | 30 KB | 100 KB | 280 KB |
| **Rankings** | 200 KB | 40 KB | 50 KB | 290 KB |
| **State Detail** | 250 KB | 50 KB | 150 KB | 450 KB |
| **Historical** | 300 KB | 40 KB | 80 KB | 420 KB |
| **Clusters** | 350 KB | 50 KB | 100 KB | 500 KB |
| **Search** | 180 KB | 30 KB | 20 KB | 230 KB |

### Time to Interactive (TTI) Budgets

```javascript
// Performance budget configuration
const pageBudgets = {
  homepage: {
    tti: 2000,        // 2 seconds
    fcp: 1000,        // 1 second
    lcp: 1500,        // 1.5 seconds
    cls: 0.1,         // layout shift
    tbt: 200,         // total blocking time (ms)
    resources: {
      javascript: 150 * 1024,   // 150 KB
      css: 30 * 1024,           // 30 KB
      images: 100 * 1024,       // 100 KB
      fonts: 50 * 1024,         // 50 KB
      total: 330 * 1024         // 330 KB
    }
  },
  
  rankings: {
    tti: 2000,
    fcp: 1000,
    lcp: 1500,
    cls: 0.1,
    tbt: 200,
    resources: {
      javascript: 200 * 1024,
      css: 40 * 1024,
      images: 50 * 1024,
      fonts: 50 * 1024,
      total: 340 * 1024
    }
  },
  
  stateDetail: {
    tti: 2500,
    fcp: 1200,
    lcp: 2000,
    cls: 0.1,
    tbt: 300,
    resources: {
      javascript: 250 * 1024,
      css: 50 * 1024,
      images: 150 * 1024,
      fonts: 50 * 1024,
      total: 500 * 1024
    }
  },
  
  historical: {
    tti: 2500,
    fcp: 1200,
    lcp: 2000,
    cls: 0.1,
    tbt: 300,
    resources: {
      javascript: 300 * 1024,
      css: 40 * 1024,
      images: 80 * 1024,
      fonts: 50 * 1024,
      total: 470 * 1024
    }
  },
  
  clusters: {
    tti: 3000,
    fcp: 1500,
    lcp: 2500,
    cls: 0.15,
    tbt: 400,
    resources: {
      javascript: 350 * 1024,
      css: 50 * 1024,
      images: 100 * 1024,
      fonts: 50 * 1024,
      total: 550 * 1024
    }
  },
  
  search: {
    tti: 1800,
    fcp: 800,
    lcp: 1200,
    cls: 0.05,
    tbt: 150,
    resources: {
      javascript: 180 * 1024,
      css: 30 * 1024,
      images: 20 * 1024,
      fonts: 50 * 1024,
      total: 280 * 1024
    }
  }
};
```

---

## Resource Budgets

### JavaScript Budgets

| Bundle | Size (Gzipped) | Size (Brotli) | Priority |
|--------|---------------|---------------|----------|
| **Initial Bundle** | < 100 KB | < 80 KB | Critical |
| **React Vendor** | < 50 KB | < 40 KB | Critical |
| **Chart Vendor** | < 80 KB | < 65 KB | High |
| **Map Vendor** | < 100 KB | < 80 KB | Medium |
| **UI Vendor** | < 60 KB | < 50 KB | High |
| **Common Utils** | < 40 KB | < 35 KB | High |
| **Lazy-loaded Chunks** | < 150 KB each | < 120 KB each | Medium |

### CSS Budgets

| File | Size (Gzipped) | Size (Brotli) | Notes |
|------|---------------|---------------|-------|
| **Critical CSS** | < 15 KB | < 12 KB | Inline in HTML |
| **Main Styles** | < 30 KB | < 25 KB | Loaded async |
| **Component Styles** | < 20 KB | < 16 KB | Lazy loaded |
| **Print Styles** | < 5 KB | < 4 KB | Separate file |

### Image Budgets

| Image Type | Max Size | Format | Notes |
|------------|----------|--------|-------|
| **Hero Images** | < 100 KB | WebP | Lazy load below fold |
| **Chart Thumbnails** | < 20 KB | WebP | Preload critical |
| **State Flags** | < 5 KB each | SVG | Cache aggressively |
| **Icons** | < 2 KB each | SVG Sprite | Inline critical |
| **Map Tiles** | < 50 KB each | WebP | CDN cached |
| **User Avatars** | < 10 KB each | WebP | Lazy load |

### Font Budgets

| Font | Weights | Size (Woff2) | Notes |
|------|---------|--------------|-------|
| **Primary Font** | 400, 600, 700 | < 50 KB total | Preload critical weights |
| **Monospace Font** | 400 | < 15 KB | Load on demand |
| **Icon Font** | 400 | < 20 KB | Consider SVG instead |

---

## API Response Budgets

### Response Time SLAs

| Endpoint Type | p50 Target | p95 Target | p99 Maximum | Notes |
|--------------|------------|------------|-------------|-------|
| **Rankings (cached)** | 50ms | 100ms | 200ms | Redis cached |
| **Rankings (uncached)** | 200ms | 500ms | 1000ms | DB query |
| **State Details** | 100ms | 200ms | 500ms | Multi-table join |
| **Historical Data** | 150ms | 300ms | 800ms | Time series |
| **Clusters** | 200ms | 500ms | 1500ms | Computation heavy |
| **Search** | 100ms | 200ms | 500ms | Full-text search |
| **Metadata** | 20ms | 50ms | 100ms | Static data |

### Payload Size Limits

| Endpoint | Max Response Size | Notes |
|----------|-------------------|-------|
| **Rankings** | < 100 KB | 50 states + metadata |
| **State Details** | < 50 KB | Single state data |
| **Historical** | < 200 KB | Time series data |
| **Clusters** | < 150 KB | Cluster assignments |
| **Search Results** | < 50 KB | Paginated |
| **Autocomplete** | < 10 KB | Top 10 suggestions |

### Rate Limiting Budgets

| Client Type | Requests/Minute | Burst Limit | Notes |
|------------|-----------------|-------------|-------|
| **Anonymous** | 60 | 10 | IP-based |
| **Authenticated** | 300 | 50 | User-based |
| **Premium** | 1000 | 100 | API key based |
| **Internal** | 10000 | 500 | Service accounts |

---

## Core Web Vitals Targets

### Google Core Web Vitals

| Metric | Target | Good | Needs Improvement | Poor |
|--------|--------|------|-------------------|------|
| **LCP** | < 2.0s | < 2.5s | 2.5s - 4.0s | > 4.0s |
| **FID** | < 50ms | < 100ms | 100ms - 300ms | > 300ms |
| **CLS** | < 0.05 | < 0.1 | 0.1 - 0.25 | > 0.25 |
| **FCP** | < 1.0s | < 1.8s | 1.8s - 3.0s | > 3.0s |
| **TTFB** | < 200ms | < 600ms | 600ms - 1.0s | > 1.0s |
| **INP** | < 150ms | < 200ms | 200ms - 500ms | > 500ms |

### Custom Performance Metrics

| Metric | Target | Description |
|--------|--------|-------------|
| **Ranking Render Time** | < 1.5s | Time to render rankings table |
| **Chart Render Time** | < 2s | Time to render interactive charts |
| **Map Load Time** | < 3s | Time to load and display map |
| **Search Response** | < 500ms | Time to show search results |
| **Filter Response** | < 200ms | Time to apply filters |
| **Animation FPS** | > 55fps | Smooth animations (60fps target) |

---

## Monitoring & Enforcement

### CI/CD Enforcement

```javascript
// budgets.config.js - Bundle size limits
module.exports = {
  budgets: [
    {
      path: '/',
      resourceSizes: [
        { resourceType: 'script', budget: 150 },
        { resourceType: 'stylesheet', budget: 30 },
        { resourceType: 'image', budget: 100 },
        { resourceType: 'font', budget: 50 },
        { resourceType: 'total', budget: 330 }
      ],
      timings: [
        { metric: 'interactive', budget: 2000 },
        { metric: 'first-contentful-paint', budget: 1000 },
        { metric: 'largest-contentful-paint', budget: 1500 }
      ]
    },
    {
      path: '/rankings',
      resourceSizes: [
        { resourceType: 'script', budget: 200 },
        { resourceType: 'stylesheet', budget: 40 },
        { resourceType: 'image', budget: 50 },
        { resourceType: 'total', budget: 340 }
      ],
      timings: [
        { metric: 'interactive', budget: 2000 },
        { metric: 'largest-contentful-paint', budget: 1500 }
      ]
    }
  ],
  
  // Fail build if budget exceeded
  failOnError: true,
  
  // Warning threshold (80% of budget)
  warningThreshold: 0.8
};
```

### Lighthouse CI Configuration

```json
{
  "ci": {
    "collect": {
      "numberOfRuns": 3,
      "settings": {
        "preset": "desktop",
        "chromeFlags": "--no-sandbox --headless"
      }
    },
    "assert": {
      "preset": "lighthouse:recommended",
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.9 }],
        "categories:accessibility": ["error", { "minScore": 0.9 }],
        "categories:best-practices": ["error", { "minScore": 0.9 }],
        "categories:seo": ["error", { "minScore": 0.9 }],
        "first-contentful-paint": ["error", { "maxNumericValue": 1000 }],
        "largest-contentful-paint": ["error", { "maxNumericValue": 1500 }],
        "interactive": ["error", { "maxNumericValue": 2000 }],
        "total-blocking-time": ["error", { "maxNumericValue": 200 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1 }],
        "resource-summary:script:size": ["error", { "maxNumericValue": 150000 }],
        "resource-summary:image:size": ["error", { "maxNumericValue": 100000 }]
      }
    },
    "upload": {
      "target": "temporary-public-storage"
    }
  }
}
```

### Webpack Bundle Analyzer

```javascript
// webpack.config.js
const { BundleAnalyzerPlugin } = require('webpack-bundle-analyzer');

module.exports = {
  plugins: [
    new BundleAnalyzerPlugin({
      analyzerMode: 'static',
      reportFilename: 'bundle-report.html',
      openAnalyzer: false,
      generateStatsFile: true,
      statsFilename: 'bundle-stats.json',
      
      // Budget warnings
      defaultSizes: 'gzip',
      
      // Custom budget check
      onComplete: (stats) => {
        const assets = stats.compilation.assets;
        const budgets = {
          'main.js': 100 * 1024,
          'react-vendor.js': 50 * 1024,
          'chart-vendor.js': 80 * 1024
        };
        
        for (const [filename, budget] of Object.entries(budgets)) {
          const asset = assets[filename];
          if (asset && asset.size() > budget) {
            console.warn(
              `⚠️ Budget exceeded: ${filename} is ${(asset.size() / 1024).toFixed(2)}KB ` +
              `(budget: ${(budget / 1024).toFixed(2)}KB)`
            );
          }
        }
      }
    })
  ]
};
```

### Performance Monitoring Dashboard

```yaml
# Grafana dashboard configuration
dashboard:
  title: "Performance Budget Monitoring"
  
  panels:
    - title: "Bundle Size Tracking"
      type: graph
      targets:
        - metric: 'bundle_size_bytes{job="webpack-build"}'
      alert:
        condition: "bundle_size_bytes > 350000"
        message: "Bundle size exceeded budget!"
    
    - title: "Core Web Vitals"
      type: stat
      targets:
        - metric: 'lighthouse_lcp_seconds'
        - metric: 'lighthouse_fid_milliseconds'
        - metric: 'lighthouse_cls_score'
      
    - title: "API Response Times"
      type: heatmap
      targets:
        - metric: 'api_response_time_bucket'
      
    - title: "Cache Hit Rates"
      type: gauge
      targets:
        - metric: 'redis_cache_hit_rate'
        - metric: 'cdn_cache_hit_rate'
```

### Alert Configuration

```yaml
# alerts.yml
alerts:
  - name: BundleSizeExceeded
    condition: bundle_size > 350000
    severity: warning
    message: "Bundle size exceeded 350KB budget"
    
  - name: LCPTargetMissed
    condition: lcp > 2.0
    severity: critical
    message: "LCP exceeded 2 second target"
    
  - name: APIResponseSlow
    condition: api_p95 > 500
    severity: warning
    message: "API p95 response time > 500ms"
    
  - name: CacheHitRateLow
    condition: cache_hit_rate < 75
    severity: warning
    message: "Cache hit rate below 75%"
```

---

## Budget Review Process

### Monthly Review

1. **Analyze Performance Data**
   - Review Core Web Vitals trends
   - Analyze bundle size changes
   - Check API response times

2. **Budget Adjustments**
   - Increase budgets if consistently under
   - Decrease budgets if consistently over
   - Document rationale for changes

3. **Action Items**
   - Create tickets for budget violations
   - Prioritize optimization work
   - Update documentation

### Quarterly Review

1. **Benchmark Against Competitors**
   - Compare performance metrics
   - Identify optimization opportunities
   - Set new targets if needed

2. **Technology Assessment**
   - Evaluate new optimization techniques
   - Consider framework updates
   - Assess CDN performance

3. **Budget Reset**
   - Reset annual budgets
   - Plan for new features
   - Allocate optimization resources

---

## Related Documents

- [Cache Strategy](./cache-strategy.md)
- [Frontend Optimization](./frontend-optimization.md)
- [Monitoring Setup](./monitoring-setup.md)
- [Redis Configuration](./redis-config.js)
