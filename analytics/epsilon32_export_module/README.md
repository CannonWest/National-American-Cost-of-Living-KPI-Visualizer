# Epsilon-32 Export Module

Comprehensive export system for the State Analytics Dashboard. Provides PDF report generation, CSV data exports, embeddable widgets, and JSON API endpoints for external access.

## Features

### 1. PDF Report Generation
- **State Comparison Report**: Side-by-side comparison of multiple states
- **Full 50-State Ranking Report**: Complete rankings with executive summary
- **Custom Indicator Report**: Detailed analysis of specific indicators
- Professional formatting with charts and insights

### 2. CSV Data Exports
- **Full Dataset Download**: All states with all indicators
- **Filtered Data Exports**: Custom filters for regions, scores, ranks
- **Time-Series Exports**: Historical data with year/quarter/month
- **Normalized Data**: Z-scores, percentiles, min-max normalization
- **Metadata Exports**: Indicator definitions and documentation

### 3. Embeddable Widgets
- **State Ranking Widget**: Sortable table with trends
- **Comparison Widget**: Multi-state comparison view
- **Mini Map Widget**: Choropleth map visualization
- Responsive iframe embed support

### 4. JSON API
- **RESTful Endpoints**: /rankings, /states, /compare, /indicators, /map, /trends
- **oEmbed Support**: Standard embed protocol
- **CORS Enabled**: Cross-origin access for data journalists
- **Usage Tracking**: API call monitoring and rate limiting

## Installation

```bash
npm install jspdf papaparse
# or
yarn add jspdf papaparse
```

## Quick Start

```typescript
import {
  exportManager,
  useExport,
  ExportPanel,
  generateEmbedCode
} from './epsilon32_export_module';

// Using the export manager
const result = await exportManager.exportToPDF(
  'comparison',
  states,
  indicators,
  { title: 'My Comparison Report' }
);

if (result.success) {
  exportManager.download(result);
}

// Using the React hook
const { exportPDF, exportCSV, isExporting } = useExport();

// Using pre-built components
<ExportPanel states={states} indicators={indicators} />

// Generate embed code
const embedCode = generateEmbedCode('ranking', {
  apiEndpoint: 'https://api.example.com',
  maxItems: 10,
  showTrends: true
});
```

## PDF Reports

### State Comparison Report
```typescript
import { generateComparisonReport } from './pdf_generator';

const blob = await generateComparisonReport(
  {
    states: [state1, state2, state3],
    indicators: indicatorList,
    highlightDifferences: true
  },
  {
    title: 'State Comparison',
    date: new Date().toLocaleDateString()
  }
);
```

### Full Ranking Report
```typescript
import { generateFullRankingReport } from './pdf_generator';

const blob = await generateFullRankingReport(
  allStates,
  indicators,
  {
    title: 'Complete State Rankings',
    subtitle: 'All 50 States Analyzed'
  }
);
```

### Indicator Report
```typescript
import { generateIndicatorReport } from './pdf_generator';

const blob = await generateIndicatorReport(
  indicatorConfig,
  states,
  reportConfig
);
```

## CSV Exports

### Full Dataset
```typescript
import { exportFullDataset, downloadCSV } from './csv_exporter';

const csvContent = exportFullDataset(states, indicators, {
  includeMetadata: true,
  delimiter: ','
});

downloadCSV(csvContent, 'state-rankings.csv');
```

### Filtered Export
```typescript
import { exportFilteredDataset } from './csv_exporter';

const csvContent = exportFilteredDataset(states, indicators, {
  states: ['CA', 'TX', 'NY'],
  minScore: 70,
  maxRank: 25
});
```

### Time-Series Data
```typescript
import { exportTimeSeriesData } from './csv_exporter';

const csvContent = exportTimeSeriesData(timeSeriesData, indicators);
```

### Normalized Data
```typescript
import { exportNormalizedData } from './csv_exporter';

const csvContent = exportNormalizedData(
  states,
  indicators,
  'zscore' // or 'percentile' or 'minmax'
);
```

## Widgets

### State Ranking Widget
```tsx
import { StateRankingWidget } from './widget_components';

<StateRankingWidget
  config={{
    apiEndpoint: 'https://api.example.com',
    maxItems: 25,
    showTrends: true,
    allowSorting: true
  }}
  title="Top 25 States"
  height="600px"
/>
```

### Comparison Widget
```tsx
import { StateComparisonWidget } from './widget_components';

<StateComparisonWidget
  config={{ apiEndpoint: 'https://api.example.com' }}
  stateCodes={['CA', 'TX', 'FL', 'NY']}
  indicators={['gdp', 'unemployment', 'education']}
  title="Key States Comparison"
/>
```

### Mini Map Widget
```tsx
import { MiniMapWidget } from './widget_components';

<MiniMapWidget
  config={{ apiEndpoint: 'https://api.example.com' }}
  indicator="overall_score"
  colorScale={['#e2e8f0', '#90cdf4', '#4299e1', '#2b6cb0', '#1a365d']}
/>
```

### Generate Embed Code
```typescript
import { generateEmbedCode } from './widget_components';

const embedCode = generateEmbedCode(
  'ranking',
  {
    apiEndpoint: 'https://api.example.com',
    apiKey: 'your-api-key',
    theme: 'light',
    maxItems: 10
  },
  {
    width: '100%',
    height: '500px',
    title: 'State Rankings'
  }
);

// Returns iframe HTML code
```

## API Endpoints

### Setup Express Middleware
```typescript
import { createAPIMiddleware } from './api_endpoints';

const middleware = createAPIMiddleware(states, indicators, {
  cors: { allowedOrigins: ['*'] },
  requireAuth: true,
  validAPIKeys: ['key1', 'key2']
});

app.use(middleware.cors);
app.use(middleware.track);
app.use('/api/v1', middleware.auth);

app.get('/api/v1/rankings', middleware.routes.rankings);
app.get('/api/v1/states/:code', middleware.routes.state);
app.get('/api/v1/compare', middleware.routes.compare);
app.get('/api/v1/indicators', middleware.routes.indicators);
app.get('/api/v1/map', middleware.routes.map);
app.get('/api/v1/trends', middleware.routes.trends);
app.get('/oembed', middleware.routes.oembed);
app.get('/api/v1/stats', middleware.routes.stats);
```

### API Usage
```bash
# Get rankings
curl https://api.example.com/v1/rankings?limit=10

# Get state details
curl https://api.example.com/v1/states/CA

# Compare states
curl https://api.example.com/v1/compare?states=CA,TX,NY

# Get map data
curl https://api.example.com/v1/map?indicator=gdp

# oEmbed
curl https://api.example.com/oembed?url=https://analytics.example.com/embed?type=ranking
```

## React Components

### Export Panel
```tsx
import { ExportPanel } from './export_module';

<ExportPanel
  states={states}
  indicators={indicators}
  title="Export Options"
/>
```

### Export Button
```tsx
import { ExportButton } from './export_module';

<ExportButton
  label="Download PDF"
  format="pdf"
  onExport={async () => {
    return await exportManager.exportToPDF('comparison', states, indicators);
  }}
/>
```

### useExport Hook
```tsx
import { useExport } from './export_module';

function MyComponent() {
  const { 
    isExporting, 
    exportPDF, 
    exportCSV, 
    exportJSON,
    lastResult,
    error 
  } = useExport();

  const handleExport = async () => {
    const result = await exportPDF('full-ranking', states, indicators);
    if (result.success) {
      // Handle success
    }
  };

  return (
    <button onClick={handleExport} disabled={isExporting}>
      {isExporting ? 'Exporting...' : 'Export'}
    </button>
  );
}
```

## Configuration

### CORS Configuration
```typescript
import { DEFAULT_CORS_CONFIG } from './api_endpoints';

const corsConfig = {
  allowedOrigins: ['https://example.com', 'https://app.example.com'],
  allowedMethods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
  maxAge: 86400,
  credentials: true
};
```

### Rate Limiting
```typescript
import { DEFAULT_RATE_LIMIT } from './api_endpoints';

const rateLimit = {
  maxRequests: 100,
  windowMs: 60000 // 1 minute
};
```

## TypeScript Types

```typescript
import {
  StateData,
  IndicatorConfig,
  ReportConfig,
  FilterOptions,
  ExportOptions,
  WidgetConfig,
  ExportRequest,
  ExportResult,
  APIResponse,
  oEmbedResponse
} from './epsilon32_export_module';
```

## File Structure

```
epsilon32_export_module/
├── index.ts              # Main entry point
├── pdf_generator.ts      # PDF report generation
├── csv_exporter.ts       # CSV data exports
├── widget_components.tsx # Embeddable widgets
├── export_module.tsx     # Main export module & React components
├── api_endpoints.ts      # JSON API & oEmbed
└── README.md             # Documentation
```

## License

MIT
