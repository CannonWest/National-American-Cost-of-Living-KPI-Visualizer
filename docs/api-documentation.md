# Platform API Documentation

## Overview

The Platform API provides comprehensive access to global country indicators, composite indices, and clustering analysis. This RESTful API follows OpenAPI 3.0 specification standards.

**Base URL:** `https://api.globalindicators.org/v1`

**Current Version:** 1.0.0

---

## Table of Contents

1. [Authentication](#authentication)
2. [Rate Limiting](#rate-limiting)
3. [Error Handling](#error-handling)
4. [Endpoints Reference](#endpoints-reference)
5. [OpenAPI 3.0 Specification](#openapi-30-specification)
6. [Code Examples](#code-examples)

---

## Authentication

### API Key Authentication

All API requests require authentication using an API key passed in the header.

**Header Format:**
```
Authorization: Bearer YOUR_API_KEY
```

### Obtaining an API Key

1. Register at [https://portal.globalindicators.org](https://portal.globalindicators.org)
2. Navigate to "API Keys" section
3. Generate a new key with appropriate scopes

### Scopes

| Scope | Description |
|-------|-------------|
| `read:indicators` | Read indicator data |
| `read:countries` | Read country information |
| `read:clusters` | Access clustering analysis |
| `write:feedback` | Submit data feedback |
| `admin:*` | Administrative access |

### Example Authentication Header

```bash
curl -H "Authorization: Bearer sk_live_abc123xyz789" \
  https://api.globalindicators.org/v1/countries
```

---

## Rate Limiting

The API implements rate limiting to ensure fair usage and platform stability.

### Limits by Tier

| Tier | Requests/Minute | Requests/Hour | Concurrent |
|------|-----------------|---------------|------------|
| Free | 60 | 1,000 | 2 |
| Basic | 300 | 10,000 | 5 |
| Professional | 1,000 | 50,000 | 10 |
| Enterprise | 5,000 | 250,000 | 25 |

### Rate Limit Headers

Every response includes rate limit information:

```http
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1640995200
X-RateLimit-Retry-After: 0
```

### Rate Limit Exceeded Response

```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded. Retry after 45 seconds.",
    "details": {
      "limit": 1000,
      "reset_time": "2024-01-01T00:00:45Z"
    }
  }
}
```

---

## Error Handling

### Error Response Format

All errors follow a consistent format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {},
    "request_id": "req_abc123xyz"
  }
}
```

### Error Codes Reference

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `INVALID_REQUEST` | 400 | Malformed request syntax |
| `MISSING_PARAMETER` | 400 | Required parameter missing |
| `INVALID_PARAMETER` | 400 | Parameter value invalid |
| `UNAUTHORIZED` | 401 | Authentication required |
| `INVALID_TOKEN` | 401 | API key invalid or expired |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `METHOD_NOT_ALLOWED` | 405 | HTTP method not allowed |
| `NOT_ACCEPTABLE` | 406 | Content type not acceptable |
| `CONFLICT` | 409 | Resource conflict |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Server internal error |
| `SERVICE_UNAVAILABLE` | 503 | Service temporarily unavailable |

### Common Error Examples

#### Invalid Parameter
```json
{
  "error": {
    "code": "INVALID_PARAMETER",
    "message": "Invalid country code 'XX'. Must be ISO 3166-1 alpha-3.",
    "details": {
      "parameter": "country_code",
      "provided": "XX",
      "expected": "ISO 3166-1 alpha-3"
    },
    "request_id": "req_abc123xyz"
  }
}
```

#### Resource Not Found
```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Indicator 'GDP_PER_CAPITA_2025' not found",
    "details": {
      "resource_type": "indicator",
      "resource_id": "GDP_PER_CAPITA_2025"
    },
    "request_id": "req_def456uvw"
  }
}
```

---

## Endpoints Reference

### Countries

#### List All Countries
```
GET /countries
```

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `region` | string | No | Filter by region (Africa, Americas, Asia, Europe, Oceania) |
| `income_level` | string | No | Filter by income level |
| `limit` | integer | No | Results per page (default: 50, max: 250) |
| `offset` | integer | No | Pagination offset |

**Response:**
```json
{
  "data": [
    {
      "code": "USA",
      "name": "United States",
      "region": "Americas",
      "income_level": "High income",
      "population": 331900000,
      "last_updated": "2024-01-15T00:00:00Z"
    }
  ],
  "pagination": {
    "total": 195,
    "limit": 50,
    "offset": 0,
    "has_more": true
  }
}
```

**cURL Example:**
```bash
curl -X GET "https://api.globalindicators.org/v1/countries?region=Europe&limit=10" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

#### Get Country Details
```
GET /countries/{country_code}
```

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `country_code` | string | Yes | ISO 3166-1 alpha-3 country code |

**Response:**
```json
{
  "code": "DEU",
  "name": "Germany",
  "official_name": "Federal Republic of Germany",
  "region": "Europe",
  "sub_region": "Western Europe",
  "income_level": "High income",
  "population": 83200000,
  "capital": "Berlin",
  "coordinates": {
    "latitude": 51.1657,
    "longitude": 10.4515
  },
  "indicators_available": 156,
  "last_updated": "2024-01-15T00:00:00Z"
}
```

---

### Indicators

#### List All Indicators
```
GET /indicators
```

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `category` | string | No | Filter by category (economic, social, environmental, governance) |
| `data_source` | string | No | Filter by source (World Bank, UN, etc.) |
| `limit` | integer | No | Results per page |
| `offset` | integer | No | Pagination offset |

**Response:**
```json
{
  "data": [
    {
      "id": "GDP_PER_CAPITA",
      "name": "GDP per capita (current US$)",
      "category": "economic",
      "unit": "US$",
      "frequency": "annual",
      "source": "World Bank",
      "description": "Gross domestic product divided by midyear population",
      "available_years": [2000, 2001, ..., 2023],
      "last_updated": "2024-01-10T00:00:00Z"
    }
  ],
  "pagination": {
    "total": 245,
    "limit": 50,
    "offset": 0,
    "has_more": true
  }
}
```

#### Get Indicator Details
```
GET /indicators/{indicator_id}
```

**Response:**
```json
{
  "id": "HDI",
  "name": "Human Development Index",
  "category": "social",
  "unit": "index",
  "frequency": "annual",
  "source": "UNDP",
  "description": "Composite index of life expectancy, education, and per capita income",
  "methodology_url": "https://hdr.undp.org/methodology",
  "formula": "∛(LEI × EI × II)",
  "components": ["life_expectancy", "education_index", "income_index"],
  "available_years": [1990, 1991, ..., 2022],
  "last_updated": "2024-01-05T00:00:00Z"
}
```

#### Get Indicator Values
```
GET /indicators/{indicator_id}/values
```

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `indicator_id` | string | Yes | Indicator identifier |
| `countries` | string | No | Comma-separated country codes |
| `year` | integer | No | Specific year |
| `year_from` | integer | No | Start year range |
| `year_to` | integer | No | End year range |
| `include_metadata` | boolean | No | Include confidence scores |

**Response:**
```json
{
  "indicator_id": "GDP_PER_CAPITA",
  "data": [
    {
      "country_code": "USA",
      "country_name": "United States",
      "year": 2023,
      "value": 76398.59,
      "unit": "US$",
      "confidence_score": 0.98,
      "data_quality": "high"
    },
    {
      "country_code": "CHN",
      "country_name": "China",
      "year": 2023,
      "value": 12556.33,
      "unit": "US$",
      "confidence_score": 0.95,
      "data_quality": "high"
    }
  ],
  "metadata": {
    "total_records": 195,
    "missing_values": 0,
    "coverage_percentage": 100.0
  }
}
```

**cURL Example:**
```bash
curl -X GET "https://api.globalindicators.org/v1/indicators/GDP_PER_CAPITA/values?year=2023&include_metadata=true" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

---

### Composite Indices

#### List Composite Indices
```
GET /composite-indices
```

**Response:**
```json
{
  "data": [
    {
      "id": "PROSPERITY_INDEX",
      "name": "Global Prosperity Index",
      "description": "Multi-dimensional measure of national prosperity",
      "components": ["GDP_PER_CAPITA", "HDI", "GII", "GCI", "EFP", "FSI"],
      "version": "2024.1",
      "last_calculated": "2024-01-15T00:00:00Z"
    }
  ]
}
```

#### Get Composite Index Values
```
GET /composite-indices/{index_id}/values
```

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `year` | integer | No | Specific year (default: latest) |
| `include_components` | boolean | No | Include component breakdown |
| `include_percentiles` | boolean | No | Include percentile rankings |

**Response:**
```json
{
  "index_id": "PROSPERITY_INDEX",
  "year": 2023,
  "methodology": {
    "normalization": "z-score",
    "aggregation": "weighted_average",
    "weights": {
      "GDP_PER_CAPITA": 0.20,
      "HDI": 0.20,
      "GII": 0.15,
      "GCI": 0.15,
      "EFP": 0.15,
      "FSI": 0.15
    }
  },
  "data": [
    {
      "country_code": "NOR",
      "country_name": "Norway",
      "rank": 1,
      "score": 0.947,
      "percentile": 99.5,
      "components": {
        "GDP_PER_CAPITA": { "score": 0.89, "weight": 0.20 },
        "HDI": { "score": 0.96, "weight": 0.20 },
        "GII": { "score": 0.98, "weight": 0.15 },
        "GCI": { "score": 0.92, "weight": 0.15 },
        "EFP": { "score": 0.94, "weight": 0.15 },
        "FSI": { "score": 0.95, "weight": 0.15 }
      }
    }
  ]
}
```

**cURL Example:**
```bash
curl -X GET "https://api.globalindicators.org/v1/composite-indices/PROSPERITY_INDEX/values?include_components=true" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

---

### Clustering

#### Get Clustering Analysis
```
GET /clustering/analysis
```

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `algorithm` | string | No | Algorithm type (`kmeans`, `hierarchical`, `dbscan`) |
| `n_clusters` | integer | No | Number of clusters (default: 5) |
| `indicators` | string | No | Comma-separated indicator IDs |
| `year` | integer | No | Analysis year (default: latest) |
| `include_visualization` | boolean | No | Include plot data |

**Response:**
```json
{
  "algorithm": "kmeans",
  "n_clusters": 5,
  "year": 2023,
  "indicators_used": ["GDP_PER_CAPITA", "HDI", "GII", "GCI", "EFP", "FSI"],
  "silhouette_score": 0.68,
  "inertia": 145.32,
  "clusters": [
    {
      "id": 0,
      "name": "High Prosperity",
      "size": 28,
      "centroid": {
        "GDP_PER_CAPITA": 0.85,
        "HDI": 0.92,
        "GII": 0.88,
        "GCI": 0.90,
        "EFP": 0.82,
        "FSI": 0.87
      },
      "countries": ["NOR", "CHE", "DNK", "SWE", "NLD", ...]
    },
    {
      "id": 1,
      "name": "Upper-Middle Prosperity",
      "size": 42,
      "centroid": {...},
      "countries": ["KOR", "ESP", "CZE", "PRT", ...]
    }
  ],
  "visualization_data": {
    "pca_components": [[...], [...]],
    "country_positions": {...}
  }
}
```

**cURL Example:**
```bash
curl -X GET "https://api.globalindicators.org/v1/clustering/analysis?algorithm=kmeans&n_clusters=5&year=2023" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

#### Compare Countries
```
GET /clustering/compare
```

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `countries` | string | Yes | Comma-separated country codes |
| `indicators` | string | No | Specific indicators to compare |
| `year` | integer | No | Comparison year |

**Response:**
```json
{
  "comparison": {
    "countries": ["USA", "CHN", "DEU"],
    "year": 2023,
    "indicators": ["GDP_PER_CAPITA", "HDI", "GCI"],
    "data": {
      "USA": {
        "GDP_PER_CAPITA": 76398.59,
        "HDI": 0.920,
        "GCI": 0.85,
        "cluster": 0
      },
      "CHN": {
        "GDP_PER_CAPITA": 12556.33,
        "HDI": 0.768,
        "GCI": 0.72,
        "cluster": 2
      },
      "DEU": {
        "GDP_PER_CAPITA": 48432.10,
        "HDI": 0.942,
        "GCI": 0.88,
        "cluster": 0
      }
    },
    "similarity_matrix": [
      [1.00, 0.45, 0.89],
      [0.45, 1.00, 0.52],
      [0.89, 0.52, 1.00]
    ]
  }
}
```

---

### Search

#### Search Countries and Indicators
```
GET /search
```

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `q` | string | Yes | Search query |
| `type` | string | No | Filter by type (`country`, `indicator`) |
| `limit` | integer | No | Results limit (default: 20) |

**Response:**
```json
{
  "query": "gdp",
  "results": {
    "countries": [],
    "indicators": [
      {
        "id": "GDP",
        "name": "GDP (current US$)",
        "category": "economic",
        "match_score": 0.95
      },
      {
        "id": "GDP_PER_CAPITA",
        "name": "GDP per capita (current US$)",
        "category": "economic",
        "match_score": 0.92
      }
    ]
  },
  "total_results": 12
}
```

---

## OpenAPI 3.0 Specification

```yaml
openapi: 3.0.3
info:
  title: Global Indicators Platform API
  description: |
    RESTful API for accessing global country indicators, composite indices, 
    and clustering analysis. Provides comprehensive data on economic, social, 
    environmental, and governance indicators for 195+ countries.
  version: 1.0.0
  contact:
    name: API Support
    email: api-support@globalindicators.org
    url: https://support.globalindicators.org
  license:
    name: Apache 2.0
    url: https://www.apache.org/licenses/LICENSE-2.0

servers:
  - url: https://api.globalindicators.org/v1
    description: Production server
  - url: https://api-staging.globalindicators.org/v1
    description: Staging server

security:
  - BearerAuth: []

paths:
  /countries:
    get:
      summary: List all countries
      description: Retrieve a list of all countries with optional filtering
      tags:
        - Countries
      parameters:
        - name: region
          in: query
          schema:
            type: string
            enum: [Africa, Americas, Asia, Europe, Oceania]
        - name: income_level
          in: query
          schema:
            type: string
        - name: limit
          in: query
          schema:
            type: integer
            default: 50
            maximum: 250
        - name: offset
          in: query
          schema:
            type: integer
            default: 0
      responses:
        '200':
          description: Successful response
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/CountryList'
        '400':
          $ref: '#/components/responses/BadRequest'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '429':
          $ref: '#/components/responses/RateLimitExceeded'

  /countries/{country_code}:
    get:
      summary: Get country details
      description: Retrieve detailed information about a specific country
      tags:
        - Countries
      parameters:
        - name: country_code
          in: path
          required: true
          schema:
            type: string
            pattern: '^[A-Z]{3}$'
      responses:
        '200':
          description: Successful response
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/CountryDetail'
        '404':
          $ref: '#/components/responses/NotFound'

  /indicators:
    get:
      summary: List all indicators
      description: Retrieve a list of all available indicators
      tags:
        - Indicators
      parameters:
        - name: category
          in: query
          schema:
            type: string
            enum: [economic, social, environmental, governance]
        - name: data_source
          in: query
          schema:
            type: string
        - name: limit
          in: query
          schema:
            type: integer
            default: 50
        - name: offset
          in: query
          schema:
            type: integer
            default: 0
      responses:
        '200':
          description: Successful response
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/IndicatorList'

  /indicators/{indicator_id}/values:
    get:
      summary: Get indicator values
      description: Retrieve values for a specific indicator
      tags:
        - Indicators
      parameters:
        - name: indicator_id
          in: path
          required: true
          schema:
            type: string
        - name: countries
          in: query
          schema:
            type: string
        - name: year
          in: query
          schema:
            type: integer
        - name: year_from
          in: query
          schema:
            type: integer
        - name: year_to
          in: query
          schema:
            type: integer
        - name: include_metadata
          in: query
          schema:
            type: boolean
            default: false
      responses:
        '200':
          description: Successful response
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/IndicatorValues'

  /composite-indices:
    get:
      summary: List composite indices
      description: Retrieve all available composite indices
      tags:
        - Composite Indices
      responses:
        '200':
          description: Successful response
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/CompositeIndexList'

  /composite-indices/{index_id}/values:
    get:
      summary: Get composite index values
      description: Retrieve values and rankings for a composite index
      tags:
        - Composite Indices
      parameters:
        - name: index_id
          in: path
          required: true
          schema:
            type: string
        - name: year
          in: query
          schema:
            type: integer
        - name: include_components
          in: query
          schema:
            type: boolean
            default: false
        - name: include_percentiles
          in: query
          schema:
            type: boolean
            default: false
      responses:
        '200':
          description: Successful response
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/CompositeIndexValues'

  /clustering/analysis:
    get:
      summary: Get clustering analysis
      description: Perform clustering analysis on countries
      tags:
        - Clustering
      parameters:
        - name: algorithm
          in: query
          schema:
            type: string
            enum: [kmeans, hierarchical, dbscan]
            default: kmeans
        - name: n_clusters
          in: query
          schema:
            type: integer
            default: 5
        - name: indicators
          in: query
          schema:
            type: string
        - name: year
          in: query
          schema:
            type: integer
        - name: include_visualization
          in: query
          schema:
            type: boolean
            default: false
      responses:
        '200':
          description: Successful response
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ClusteringAnalysis'

components:
  securitySchemes:
    BearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT

  schemas:
    Country:
      type: object
      properties:
        code:
          type: string
          pattern: '^[A-Z]{3}$'
        name:
          type: string
        region:
          type: string
        income_level:
          type: string
        population:
          type: integer
        last_updated:
          type: string
          format: date-time

    CountryList:
      type: object
      properties:
        data:
          type: array
          items:
            $ref: '#/components/schemas/Country'
        pagination:
          $ref: '#/components/schemas/Pagination'

    CountryDetail:
      allOf:
        - $ref: '#/components/schemas/Country'
        - type: object
          properties:
            official_name:
              type: string
            sub_region:
              type: string
            capital:
              type: string
            coordinates:
              type: object
              properties:
                latitude:
                  type: number
                longitude:
                  type: number
            indicators_available:
              type: integer

    Indicator:
      type: object
      properties:
        id:
          type: string
        name:
          type: string
        category:
          type: string
        unit:
          type: string
        frequency:
          type: string
        source:
          type: string
        description:
          type: string
        available_years:
          type: array
          items:
            type: integer
        last_updated:
          type: string
          format: date-time

    IndicatorList:
      type: object
      properties:
        data:
          type: array
          items:
            $ref: '#/components/schemas/Indicator'
        pagination:
          $ref: '#/components/schemas/Pagination'

    IndicatorValue:
      type: object
      properties:
        country_code:
          type: string
        country_name:
          type: string
        year:
          type: integer
        value:
          type: number
        unit:
          type: string
        confidence_score:
          type: number
          minimum: 0
          maximum: 1
        data_quality:
          type: string
          enum: [high, medium, low]

    IndicatorValues:
      type: object
      properties:
        indicator_id:
          type: string
        data:
          type: array
          items:
            $ref: '#/components/schemas/IndicatorValue'
        metadata:
          type: object
          properties:
            total_records:
              type: integer
            missing_values:
              type: integer
            coverage_percentage:
              type: number

    CompositeIndex:
      type: object
      properties:
        id:
          type: string
        name:
          type: string
        description:
          type: string
        components:
          type: array
          items:
            type: string
        version:
          type: string
        last_calculated:
          type: string
          format: date-time

    CompositeIndexList:
      type: object
      properties:
        data:
          type: array
          items:
            $ref: '#/components/schemas/CompositeIndex'

    CompositeIndexValue:
      type: object
      properties:
        country_code:
          type: string
        country_name:
          type: string
        rank:
          type: integer
        score:
          type: number
        percentile:
          type: number
        components:
          type: object

    CompositeIndexValues:
      type: object
      properties:
        index_id:
          type: string
        year:
          type: integer
        methodology:
          type: object
        data:
          type: array
          items:
            $ref: '#/components/schemas/CompositeIndexValue'

    Cluster:
      type: object
      properties:
        id:
          type: integer
        name:
          type: string
        size:
          type: integer
        centroid:
          type: object
        countries:
          type: array
          items:
            type: string

    ClusteringAnalysis:
      type: object
      properties:
        algorithm:
          type: string
        n_clusters:
          type: integer
        year:
          type: integer
        indicators_used:
          type: array
          items:
            type: string
        silhouette_score:
          type: number
        inertia:
          type: number
        clusters:
          type: array
          items:
            $ref: '#/components/schemas/Cluster'
        visualization_data:
          type: object

    Pagination:
      type: object
      properties:
        total:
          type: integer
        limit:
          type: integer
        offset:
          type: integer
        has_more:
          type: boolean

    Error:
      type: object
      properties:
        error:
          type: object
          properties:
            code:
              type: string
            message:
              type: string
            details:
              type: object
            request_id:
              type: string

  responses:
    BadRequest:
      description: Bad request
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'

    Unauthorized:
      description: Unauthorized
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'

    NotFound:
      description: Resource not found
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'

    RateLimitExceeded:
      description: Rate limit exceeded
      headers:
        X-RateLimit-Limit:
          schema:
            type: integer
        X-RateLimit-Remaining:
          schema:
            type: integer
        X-RateLimit-Reset:
          schema:
            type: integer
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'
```

---

## Code Examples

### Python

```python
import requests

API_KEY = "your_api_key"
BASE_URL = "https://api.globalindicators.org/v1"

headers = {
    "Authorization": f"Bearer {API_KEY}"
}

# Get all countries
def get_countries(region=None):
    params = {"region": region} if region else {}
    response = requests.get(f"{BASE_URL}/countries", 
                          headers=headers, params=params)
    response.raise_for_status()
    return response.json()

# Get indicator values
def get_indicator_values(indicator_id, year=None):
    params = {"year": year} if year else {}
    response = requests.get(
        f"{BASE_URL}/indicators/{indicator_id}/values",
        headers=headers, params=params
    )
    response.raise_for_status()
    return response.json()

# Get composite index
def get_composite_index(index_id, include_components=True):
    params = {"include_components": include_components}
    response = requests.get(
        f"{BASE_URL}/composite-indices/{index_id}/values",
        headers=headers, params=params
    )
    response.raise_for_status()
    return response.json()

# Perform clustering analysis
def get_clustering_analysis(algorithm="kmeans", n_clusters=5):
    params = {
        "algorithm": algorithm,
        "n_clusters": n_clusters
    }
    response = requests.get(
        f"{BASE_URL}/clustering/analysis",
        headers=headers, params=params
    )
    response.raise_for_status()
    return response.json()

# Example usage
if __name__ == "__main__":
    # Get European countries
    european_countries = get_countries(region="Europe")
    print(f"Found {len(european_countries['data'])} European countries")
    
    # Get GDP per capita for 2023
    gdp_data = get_indicator_values("GDP_PER_CAPITA", year=2023)
    print(f"Retrieved {len(gdp_data['data'])} GDP records")
    
    # Get prosperity index with components
    prosperity = get_composite_index("PROSPERITY_INDEX")
    top_country = prosperity['data'][0]
    print(f"Top country: {top_country['country_name']} (Score: {top_country['score']})")
```

### JavaScript/Node.js

```javascript
const axios = require('axios');

const API_KEY = 'your_api_key';
const BASE_URL = 'https://api.globalindicators.org/v1';

const client = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Authorization': `Bearer ${API_KEY}`
  }
});

// Get all countries
async function getCountries(region = null) {
  const params = region ? { region } : {};
  const response = await client.get('/countries', { params });
  return response.data;
}

// Get indicator values
async function getIndicatorValues(indicatorId, year = null) {
  const params = year ? { year } : {};
  const response = await client.get(
    `/indicators/${indicatorId}/values`,
    { params }
  );
  return response.data;
}

// Get composite index
async function getCompositeIndex(indexId, includeComponents = true) {
  const response = await client.get(
    `/composite-indices/${indexId}/values`,
    { params: { include_components: includeComponents } }
  );
  return response.data;
}

// Perform clustering analysis
async function getClusteringAnalysis(algorithm = 'kmeans', nClusters = 5) {
  const response = await client.get('/clustering/analysis', {
    params: { algorithm, n_clusters: nClusters }
  });
  return response.data;
}

// Example usage
async function main() {
  try {
    // Get European countries
    const europeanCountries = await getCountries('Europe');
    console.log(`Found ${europeanCountries.data.length} European countries`);
    
    // Get GDP per capita
    const gdpData = await getIndicatorValues('GDP_PER_CAPITA', 2023);
    console.log(`Retrieved ${gdpData.data.length} GDP records`);
    
    // Get prosperity index
    const prosperity = await getCompositeIndex('PROSPERITY_INDEX');
    const topCountry = prosperity.data[0];
    console.log(`Top country: ${topCountry.country_name} (Score: ${topCountry.score})`);
    
  } catch (error) {
    console.error('API Error:', error.response?.data || error.message);
  }
}

main();
```

### R

```r
library(httr)
library(jsonlite)

API_KEY <- "your_api_key"
BASE_URL <- "https://api.globalindicators.org/v1"

# Helper function for API requests
api_request <- function(endpoint, params = list()) {
  response <- GET(
    url = paste0(BASE_URL, endpoint),
    add_headers(Authorization = paste("Bearer", API_KEY)),
    query = params
  )
  
  if (status_code(response) != 200) {
    stop(content(response, "text"))
  }
  
  fromJSON(content(response, "text"))
}

# Get all countries
get_countries <- function(region = NULL) {
  params <- if (!is.null(region)) list(region = region) else list()
  api_request("/countries", params)
}

# Get indicator values
get_indicator_values <- function(indicator_id, year = NULL) {
  params <- if (!is.null(year)) list(year = year) else list()
  api_request(paste0("/indicators/", indicator_id, "/values"), params)
}

# Get composite index
get_composite_index <- function(index_id, include_components = TRUE) {
  params <- list(include_components = include_components)
  api_request(paste0("/composite-indices/", index_id, "/values"), params)
}

# Example usage
european_countries <- get_countries("Europe")
cat("Found", nrow(european_countries$data), "European countries\n")

gdp_data <- get_indicator_values("GDP_PER_CAPITA", 2023)
cat("Retrieved", nrow(gdp_data$data), "GDP records\n")

prosperity <- get_composite_index("PROSPERITY_INDEX")
top_country <- prosperity$data[1, ]
cat("Top country:", top_country$country_name, 
    "(Score:", top_country$score, ")\n")
```

---

## Changelog

### v1.0.0 (2024-01-15)
- Initial API release
- Countries, Indicators, Composite Indices, and Clustering endpoints
- Bearer token authentication
- Rate limiting implementation

---

## Support

- **Documentation:** https://docs.globalindicators.org
- **Support Email:** api-support@globalindicators.org
- **Status Page:** https://status.globalindicators.org
- **GitHub:** https://github.com/globalindicators/api
