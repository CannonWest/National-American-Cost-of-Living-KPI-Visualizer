# Frontend Optimization Configuration
## US Economic Indicators Dashboard - Performance Guide

**Document Version:** 1.0.0  
**Author:** Agent Delta-27 (Performance Optimizer)  
**Last Updated:** 2024

---

## Table of Contents

1. [CDN Configuration](#cdn-configuration)
2. [Code Splitting Strategy](#code-splitting-strategy)
3. [Compression Settings](#compression-settings)
4. [Image Optimization](#image-optimization)
5. [Build Optimization](#build-optimization)
6. [Performance Checklist](#performance-checklist)

---

## CDN Configuration

### CloudFlare CDN Setup

#### DNS Configuration
```
Type    Name            Value                           TTL
A       @               192.0.2.1                       Auto
A       www             192.0.2.1                       Auto
CNAME   api             us-econ-api.herokuapp.com       Auto
CNAME   cdn             cdn.cloudflare.net              Auto
```

#### Page Rules

| Priority | URL Pattern | Settings |
|----------|-------------|----------|
| 1 | `*useconomicindicators.com/static/*` | Cache Level: Cache Everything, Edge TTL: 7 days |
| 2 | `*useconomicindicators.com/api/rankings*` | Cache Level: Cache Everything, Edge TTL: 1 hour |
| 3 | `*useconomicindicators.com/api/historical*` | Cache Level: Cache Everything, Edge TTL: 24 hours |
| 4 | `*useconomicindicators.com/api/clusters*` | Cache Level: Cache Everything, Edge TTL: 2 hours |
| 5 | `*useconomicindicators.com/*` | Always Use HTTPS, Auto Minify: HTML, CSS, JS |

#### Caching Configuration
```javascript
// cloudflare-config.json
{
  "caching": {
    "browser_cache_ttl": 14400,      // 4 hours
    "edge_cache_ttl": {
      "static_assets": 604800,       // 7 days
      "api_responses": 3600,         // 1 hour
      "html_pages": 300              // 5 minutes
    },
    "cache_level": "aggressive",
    "query_string_sort": true
  },
  "performance": {
    "minify": {
      "css": true,
      "js": true,
      "html": true
    },
    "brotli": true,
    "image_optimization": {
      "polish": "lossless",
      "webp": true
    },
    "early_hints": true,
    "http2": true,
    "http3": true,
    "0rtt": true
  },
  "security": {
    "ssl": "strict",
    "tls_1_3": true,
    "automatic_https_rewrites": true
  }
}
```

### Cache Headers

```nginx
# Nginx Configuration for Static Assets
location /static/ {
    expires 7d;
    add_header Cache-Control "public, immutable";
    add_header Vary "Accept-Encoding";
}

location /api/ {
    # Cache GET requests
    if ($request_method = GET) {
        expires 1h;
        add_header Cache-Control "public, must-revalidate";
    }
    
    # No cache for mutations
    if ($request_method != GET) {
        add_header Cache-Control "no-cache, no-store";
    }
}

# HTML pages - short cache
location / {
    expires 5m;
    add_header Cache-Control "public, must-revalidate";
    add_header Vary "Accept-Encoding";
}
```

---

## Code Splitting Strategy

### Route-Based Code Splitting

```javascript
// App.js - React Lazy Loading
import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LoadingSpinner from './components/LoadingSpinner';

// Lazy load route components
const RankingsPage = lazy(() => import('./pages/RankingsPage'));
const StateDetailPage = lazy(() => import('./pages/StateDetailPage'));
const HistoricalPage = lazy(() => import('./pages/HistoricalPage'));
const ClustersPage = lazy(() => import('./pages/ClustersPage'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/rankings/:indicator?" element={<RankingsPage />} />
          <Route path="/state/:stateId" element={<StateDetailPage />} />
          <Route path="/historical" element={<HistoricalPage />} />
          <Route path="/clusters" element={<ClustersPage />} />
          <Route path="/search" element={<SearchPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
```

### Component-Based Code Splitting

```javascript
// Heavy components loaded on demand
const HeavyChart = lazy(() => import('./components/HeavyChart'));
const DataTable = lazy(() => import('./components/DataTable'));
const MapVisualization = lazy(() => import('./components/MapVisualization'));

// Preload critical components
const preloadRankings = () => {
  const RankingsPage = import('./pages/RankingsPage');
  const RankingsTable = import('./components/RankingsTable');
};

// Preload on hover
<button 
  onMouseEnter={preloadRankings}
  onClick={() => navigate('/rankings')}
>
  View Rankings
</button>
```

### Vendor Bundle Splitting

```javascript
// webpack.config.js
module.exports = {
  optimization: {
    splitChunks: {
      chunks: 'all',
      maxInitialRequests: 10,
      maxAsyncRequests: 10,
      minSize: 20000,
      maxSize: 244000,
      cacheGroups: {
        // React vendor bundle
        react: {
          test: /[\\/]node_modules[\\/](react|react-dom|react-router)[\\/]/,
          name: 'react-vendor',
          chunks: 'all',
          priority: 40,
          enforce: true
        },
        // Chart.js bundle
        charts: {
          test: /[\\/]node_modules[\\/](chart\.js|react-chartjs-2|d3)[\\/]/,
          name: 'chart-vendor',
          chunks: 'all',
          priority: 30,
          enforce: true
        },
        // Map visualization bundle
        maps: {
          test: /[\\/]node_modules[\\/](leaflet|react-leaflet|mapbox)[\\/]/,
          name: 'map-vendor',
          chunks: 'all',
          priority: 20,
          enforce: true
        },
        // UI components bundle
        ui: {
          test: /[\\/]node_modules[\\/](@mui|@chakra|antd)[\\/]/,
          name: 'ui-vendor',
          chunks: 'all',
          priority: 10,
          enforce: true
        },
        // Common utilities
        common: {
          test: /[\\/]node_modules[\\/](lodash|moment|axios)[\\/]/,
          name: 'common-vendor',
          chunks: 'all',
          priority: 5,
          enforce: true
        },
        // Default vendor bundle
        defaultVendors: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          chunks: 'all',
          priority: -10,
          reuseExistingChunk: true
        }
      }
    },
    runtimeChunk: 'single'
  }
};
```

### Bundle Analysis

```javascript
// webpack-bundle-analyzer configuration
const BundleAnalyzerPlugin = require('webpack-bundle-analyzer').BundleAnalyzerPlugin;

module.exports = {
  plugins: [
    new BundleAnalyzerPlugin({
      analyzerMode: 'static',
      reportFilename: 'bundle-report.html',
      openAnalyzer: false,
      generateStatsFile: true,
      statsFilename: 'bundle-stats.json'
    })
  ]
};
```

---

## Compression Settings

### Gzip Configuration

#### Nginx
```nginx
# /etc/nginx/nginx.conf
gzip on;
gzip_vary on;
gzip_proxied any;
gzip_comp_level 6;
gzip_types
    text/plain
    text/css
    text/xml
    text/javascript
    application/json
    application/javascript
    application/xml+rss
    application/atom+xml
    image/svg+xml;
gzip_min_length 1000;
gzip_disable "msie6";
```

#### Apache
```apache
# .htaccess
<IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/plain
    AddOutputFilterByType DEFLATE text/html
    AddOutputFilterByType DEFLATE text/xml
    AddOutputFilterByType DEFLATE text/css
    AddOutputFilterByType DEFLATE text/javascript
    AddOutputFilterByType DEFLATE application/xml
    AddOutputFilterByType DEFLATE application/xhtml+xml
    AddOutputFilterByType DEFLATE application/rss+xml
    AddOutputFilterByType DEFLATE application/javascript
    AddOutputFilterByType DEFLATE application/x-javascript
    AddOutputFilterByType DEFLATE application/json
</IfModule>
```

### Brotli Configuration

#### Nginx with Brotli Module
```nginx
# /etc/nginx/nginx.conf
brotli on;
brotli_comp_level 6;
brotli_static on;
brotli_types
    text/plain
    text/css
    text/xml
    text/javascript
    application/json
    application/javascript
    application/xml+rss
    application/atom+xml
    image/svg+xml;
```

#### Build-Time Brotli
```javascript
// webpack.config.js
const CompressionPlugin = require('compression-webpack-plugin');

module.exports = {
  plugins: [
    // Gzip compression
    new CompressionPlugin({
      filename: '[path][base].gz',
      algorithm: 'gzip',
      test: /\.(js|css|html|svg)$/,
      threshold: 8192,
      minRatio: 0.8,
      deleteOriginalAssets: false
    }),
    // Brotli compression
    new CompressionPlugin({
      filename: '[path][base].br',
      algorithm: 'brotliCompress',
      test: /\.(js|css|html|svg)$/,
      compressionOptions: {
        params: {
          [require('zlib').constants.BROTLI_PARAM_QUALITY]: 11
        }
      },
      threshold: 8192,
      minRatio: 0.8,
      deleteOriginalAssets: false
    })
  ]
};
```

### Compression Comparison

| File Type | Original | Gzip | Brotli | Savings |
|-----------|----------|------|--------|---------|
| main.js | 250 KB | 75 KB | 60 KB | 76% |
| vendor.js | 500 KB | 150 KB | 120 KB | 76% |
| styles.css | 50 KB | 10 KB | 8 KB | 84% |
| index.html | 15 KB | 4 KB | 3 KB | 80% |

---

## Image Optimization

### Image Format Strategy

```javascript
// Image optimization configuration
const imageConfig = {
  formats: {
    // Use WebP with fallback
    modern: 'webp',
    fallback: 'jpeg',
    // SVG for icons and logos
    icons: 'svg'
  },
  
  // Responsive image sizes
  sizes: [320, 640, 960, 1280, 1920],
  
  // Quality settings
  quality: {
    jpeg: 80,
    webp: 85,
    png: 90
  },
  
  // Lazy loading threshold
  lazyThreshold: 200  // pixels before viewport
};
```

### Responsive Images

```html
<!-- Responsive image with modern formats -->
<picture>
  <source 
    srcset="
      /images/map-320.webp 320w,
      /images/map-640.webp 640w,
      /images/map-960.webp 960w,
      /images/map-1280.webp 1280w
    "
    sizes="(max-width: 768px) 100vw, 50vw"
    type="image/webp"
  >
  <source 
    srcset="
      /images/map-320.jpg 320w,
      /images/map-640.jpg 640w,
      /images/map-960.jpg 960w,
      /images/map-1280.jpg 1280w
    "
    sizes="(max-width: 768px) 100vw, 50vw"
    type="image/jpeg"
  >
  <img 
    src="/images/map-640.jpg" 
    alt="US Economic Indicators Map"
    loading="lazy"
    decoding="async"
    width="1280"
    height="720"
  >
</picture>
```

### Lazy Loading Implementation

```javascript
// React Lazy Image Component
import React, { useRef, useEffect, useState } from 'react';

const LazyImage = ({ src, alt, placeholder, ...props }) => {
  const imgRef = useRef(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        });
      },
      {
        rootMargin: '200px 0px', // Load 200px before entering viewport
        threshold: 0
      }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={imgRef} className="lazy-image-container">
      {!isLoaded && placeholder && (
        <div className="placeholder">{placeholder}</div>
      )}
      {isInView && (
        <img
          src={src}
          alt={alt}
          onLoad={() => setIsLoaded(true)}
          style={{ opacity: isLoaded ? 1 : 0 }}
          {...props}
        />
      )}
    </div>
  );
};

export default LazyImage;
```

### Image CDN Integration

```javascript
// Image CDN helper
const imageCDN = {
  baseUrl: 'https://cdn.useconomicindicators.com/images',
  
  getUrl(path, options = {}) {
    const { width, height, format = 'auto', quality = 85 } = options;
    const params = new URLSearchParams();
    
    if (width) params.append('w', width);
    if (height) params.append('h', height);
    if (format) params.append('f', format);
    if (quality) params.append('q', quality);
    
    return `${this.baseUrl}/${path}?${params.toString()}`;
  },
  
  // Predefined sizes
  sizes: {
    thumbnail: { width: 150, height: 150 },
    small: { width: 320 },
    medium: { width: 640 },
    large: { width: 960 },
    full: { width: 1920 }
  }
};

// Usage
const imageUrl = imageCDN.getUrl('us-map.png', {
  width: 640,
  format: 'webp',
  quality: 85
});
```

---

## Build Optimization

### Production Build Configuration

```javascript
// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    react(),
    visualizer({
      open: false,
      gzipSize: true,
      brotliSize: true
    })
  ],
  
  build: {
    target: 'es2015',
    outDir: 'dist',
    assetsDir: 'assets',
    
    // Minification
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info']
      },
      mangle: {
        safari10: true
      }
    },
    
    // Code splitting
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'chart-vendor': ['chart.js', 'react-chartjs-2'],
          'map-vendor': ['leaflet', 'react-leaflet'],
          'utils-vendor': ['lodash', 'axios', 'date-fns']
        },
        // Asset naming
        entryFileNames: 'js/[name]-[hash].js',
        chunkFileNames: 'js/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name.split('.');
          const ext = info[info.length - 1];
          
          if (/\.(png|jpe?g|gif|svg|webp|ico)$/i.test(assetInfo.name)) {
            return 'images/[name]-[hash][extname]';
          }
          if (/\.(css)$/i.test(assetInfo.name)) {
            return 'css/[name]-[hash][extname]';
          }
          if (/\.(woff2?|ttf|otf|eot)$/i.test(assetInfo.name)) {
            return 'fonts/[name]-[hash][extname]';
          }
          return 'assets/[name]-[hash][extname]';
        }
      }
    },
    
    // Asset optimization
    assetsInlineLimit: 4096,
    cssCodeSplit: true,
    sourcemap: false,
    reportCompressedSize: true,
    chunkSizeWarningLimit: 500
  },
  
  // Development optimizations
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom'],
    exclude: ['@mswjs/data']
  }
});
```

### Tree Shaking

```javascript
// Import only what you need
// ❌ Bad - imports entire library
import _ from 'lodash';

// ✅ Good - import specific functions
import { debounce, throttle } from 'lodash-es';

// ✅ Better - use lodash modular imports
import debounce from 'lodash/debounce';
import throttle from 'lodash/throttle';

// Chart.js tree shaking
// ❌ Bad
import Chart from 'chart.js';

// ✅ Good
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  Tooltip,
  Legend
);
```

### Preload Critical Resources

```html
<!-- index.html -->
<!DOCTYPE html>
<html lang="en">
<head>
  <!-- Preconnect to critical domains -->
  <link rel="preconnect" href="https://api.useconomicindicators.com">
  <link rel="preconnect" href="https://cdn.useconomicindicators.com">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  
  <!-- DNS prefetch for non-critical -->
  <link rel="dns-prefetch" href="https://analytics.google.com">
  
  <!-- Preload critical fonts -->
  <link rel="preload" href="/fonts/inter-regular.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/inter-bold.woff2" as="font" type="font/woff2" crossorigin>
  
  <!-- Preload critical CSS -->
  <link rel="preload" href="/css/critical.css" as="style">
  <link rel="stylesheet" href="/css/critical.css">
  
  <!-- Preload main JS -->
  <link rel="modulepreload" href="/js/main.js">
  
  <!-- Prefetch likely next pages -->
  <link rel="prefetch" href="/js/rankings-page.js">
  <link rel="prefetch" href="/js/state-detail-page.js">
</head>
<body>
  <!-- Content -->
</body>
</html>
```

---

## Performance Checklist

### Pre-Launch

- [ ] Enable Gzip compression
- [ ] Enable Brotli compression (if supported)
- [ ] Configure CDN caching rules
- [ ] Implement code splitting
- [ ] Optimize images (WebP, responsive)
- [ ] Enable lazy loading for images
- [ ] Minify CSS, JS, HTML
- [ ] Add resource hints (preconnect, prefetch)
- [ ] Configure service worker
- [ ] Run Lighthouse audit (target: 90+)

### Post-Launch Monitoring

- [ ] Monitor Core Web Vitals
- [ ] Track bundle sizes
- [ ] Monitor cache hit rates
- [ ] Track error rates
- [ ] Monitor API response times

### Performance Targets

| Metric | Target | Good | Poor |
|--------|--------|------|------|
| First Contentful Paint (FCP) | < 1.0s | < 1.8s | > 3.0s |
| Largest Contentful Paint (LCP) | < 2.0s | < 2.5s | > 4.0s |
| First Input Delay (FID) | < 50ms | < 100ms | > 300ms |
| Cumulative Layout Shift (CLS) | < 0.1 | < 0.25 | > 0.25 |
| Time to Interactive (TTI) | < 2.5s | < 3.8s | > 7.3s |
| Total Blocking Time (TBT) | < 200ms | < 600ms | > 900ms |

---

## Related Documents

- [Cache Strategy](./cache-strategy.md)
- [Performance Budget](./performance-budget.md)
- [Monitoring Setup](./monitoring-setup.md)
