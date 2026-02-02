# Cost of Living Platform - Integration Documentation
## Agent Zeta-33 Integration Layer

---

## Overview

This document describes the unified codebase created by merging components from all development teams. The integrated platform provides comprehensive cost of living analysis for all 50 US states.

### Team Contributions

| Team | Components | Integration Status |
|------|------------|-------------------|
| **Gamma 16-22** | Frontend components (RankedView, GeospatialMap, Clustering, CorrelationMatrix, Dashboard, InsightCards, Accessibility components) | ✅ Fully Integrated |
| **Beta 13** | API specification and endpoints | ✅ Fully Integrated |
| **Alpha/Beta** | Data layer and schema | ✅ Fully Integrated |
| **Epsilon 28-32** | ML models, Anomaly Detection, Policy Simulator | ✅ Fully Integrated |

---

## Project Structure

```
zeta33_merged_codebase/
├── frontend/                    # React + TypeScript frontend
│   ├── src/
│   │   ├── components/         # Reusable UI components
│   │   ├── views/              # Page-level views
│   │   │   ├── DashboardView.tsx
│   │   │   ├── MapView.tsx
│   │   │   ├── RankingsView.tsx
│   │   │   ├── ComparisonView.tsx
│   │   │   ├── TrendsView.tsx
│   │   │   ├── InsightsView.tsx
│   │   │   ├── AnomaliesView.tsx
│   │   │   ├── ForecastsView.tsx
│   │   │   ├── PolicySimulatorView.tsx
│   │   │   └── SettingsView.tsx
│   │   ├── hooks/              # Custom React hooks
│   │   ├── services/           # API service layer
│   │   │   └── api.ts          # Unified API client
│   │   ├── types/              # TypeScript type definitions
│   │   │   └── index.ts        # Shared types
│   │   ├── utils/              # Utility functions
│   │   │   └── index.ts        # Shared utilities
│   │   ├── styles/             # CSS/Tailwind styles
│   │   └── App.tsx             # Main application component
│   ├── package.json            # Frontend dependencies
│   └── vite.config.ts          # Vite configuration
│
├── backend/                     # Python FastAPI backend
│   ├── api/
│   │   ├── main.py             # FastAPI application entry
│   │   ├── models.py           # Pydantic data models
│   │   └── services.py         # Business logic layer
│   └── requirements.txt        # Python dependencies
│
├── database/                    # Database schemas and migrations
│   ├── schemas/
│   │   └── init.sql            # PostgreSQL schema initialization
│   └── migrations/             # Alembic migrations
│
├── analytics/                   # ML and predictive models
│   ├── models/                 # Trained ML models
│   ├── predictions/            # Forecast generation
│   ├── anomalies/              # Anomaly detection
│   └── exports/                # Data export utilities
│
├── deployment/                  # Deployment configurations
│   └── docker/
│       ├── Dockerfile.backend
│       ├── Dockerfile.frontend
│       ├── docker-compose.yml
│       └── nginx.conf
│
└── docs/                       # Documentation
    └── INTEGRATION.md          # This file
```

---

## Frontend Components

### Unified Type System (`/frontend/src/types/index.ts`)

All TypeScript types are consolidated in a single file:

- **Core Types**: `StateData`, `StateDetail`, `Indicator`
- **Rankings**: `IndicatorRanking`, `IndicatorRankResponse`
- **Clusters**: `Cluster`, `SimilarState`
- **Trends**: `TrendsResponse`, `TrendDataPoint`
- **Insights**: `InsightData` (from Gamma-21)
- **Anomalies**: `AnomalyDetection` (from Epsilon-31)
- **Forecasts**: `ForecastData` (from Epsilon-28)
- **Policy**: `PolicyScenario`, `PolicyAdjustment` (from Epsilon-30)

### API Service Layer (`/frontend/src/services/api.ts`)

Unified API client with typed endpoints:

```typescript
// Usage example
import { API } from './services/api';

// List states
const states = await API.states.list({ limit: 20 });

// Get rankings
const rankings = await API.indicators.getRank('cost_index', { limit: 10 });

// Compare states
const comparison = await API.states.compare(['CA', 'TX', 'NY']);
```

### Views Integration

| View | Source | Description |
|------|--------|-------------|
| `DashboardView` | Gamma-20 | Main dashboard with key metrics |
| `MapView` | Gamma-17 | Geospatial visualization |
| `RankingsView` | Gamma-16 | State rankings by indicator |
| `ComparisonView` | New | Side-by-side state comparison |
| `TrendsView` | Gamma-19 | Historical trend analysis |
| `InsightsView` | Gamma-21 | AI-generated insights |
| `AnomaliesView` | Epsilon-31 | Detected anomalies |
| `ForecastsView` | Epsilon-28 | ML-powered predictions |
| `PolicySimulatorView` | Epsilon-30 | Policy impact modeling |

---

## Backend API

### FastAPI Application (`/backend/api/main.py`)

Implements the Beta-13 API specification:

```python
# Health check
GET /health

# State endpoints
GET /api/v1/states              # List states
GET /api/v1/states/{id}         # Get state details
GET /api/v1/states/compare      # Compare states

# Indicator endpoints
GET /api/v1/indicators          # List indicators
GET /api/v1/indicators/{type}/rank  # Get rankings

# Cluster endpoints
GET /api/v1/clusters            # List clusters
GET /api/v1/clusters/{id}/similar   # Find similar states

# Timeline endpoints
GET /api/v1/timeline/trends     # Get trend data
```

### Data Models (`/backend/api/models.py`)

Pydantic models aligned with TypeScript types:

- `StateBasic`, `StateDetail`
- `Indicator`, `IndicatorRanking`
- `Cluster`, `SimilarState`
- `TrendsResponse`, `TrendSeries`
- `ForecastData`, `AnomalyDetection`

---

## Database Schema

### PostgreSQL Schema (`/database/schemas/init.sql`)

Core tables:

1. **states** - State information
2. **indicators** - Available metrics
3. **state_cost_data** - Time series cost data
4. **clusters** - ML-generated clusters
5. **cluster_memberships** - Cluster assignments
6. **forecasts** - Predicted values
7. **anomalies** - Detected anomalies
8. **insights** - Generated insights

---

## Deployment

### Docker Compose (`/deployment/docker/docker-compose.yml`)

Services:

```yaml
postgres:   # PostgreSQL database
redis:      # Redis cache
backend:    # FastAPI application
frontend:   # React application (nginx)
```

### Quick Start

```bash
# Clone the repository
cd zeta33_merged_codebase

# Start all services
cd deployment/docker
docker-compose up -d

# Access the application
# Frontend: http://localhost
# API: http://localhost:8080
# API Docs: http://localhost:8080/docs
```

---

## Dependencies

### Frontend (`/frontend/package.json`)

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "@tanstack/react-query": "^5.8.0",
    "recharts": "^2.10.0",
    "d3": "^7.8.5",
    "lucide-react": "^0.294.0",
    "tailwindcss": "^3.3.6",
    "zustand": "^4.4.7",
    "axios": "^1.6.2"
  }
}
```

### Backend (`/backend/requirements.txt`)

```
fastapi==0.104.1
uvicorn[standard]==0.24.0
pydantic==2.5.0
sqlalchemy==2.0.23
psycopg2-binary==2.9.9
redis==5.0.1
pandas==2.1.3
numpy==1.26.2
scikit-learn==1.3.2
```

---

## Integration Points

### 1. Frontend ↔ Backend

- REST API calls via `axios` and `@tanstack/react-query`
- Type-safe data fetching with TypeScript types
- Error handling and loading states

### 2. Backend ↔ Database

- SQLAlchemy ORM for database operations
- PostgreSQL for persistent storage
- Redis for caching

### 3. Analytics Integration

- ML models stored in `/analytics/models/`
- Anomaly detection service
- Forecast generation pipeline

---

## Environment Variables

```bash
# Frontend
VITE_API_BASE_URL=http://localhost:8080
VITE_API_KEY=your_api_key

# Backend
DATABASE_URL=postgresql://user:pass@localhost/cost_of_living
REDIS_URL=redis://localhost:6379
PORT=8080
LOG_LEVEL=info
```

---

## Testing

```bash
# Frontend tests
cd frontend
npm test

# Backend tests
cd backend
pytest

# Integration tests
docker-compose -f deployment/docker/docker-compose.test.yml up
```

---

## License

This integrated codebase is the result of collaborative work by multiple development teams under the coordination of Agent Zeta-33.

---

## Contact

For integration questions or issues, contact the Integration Lead:
- **Agent**: Zeta-33
- **Role**: Integration Lead
- **Version**: 1.0.0
