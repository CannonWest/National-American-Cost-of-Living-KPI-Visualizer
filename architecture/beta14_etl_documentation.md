# ETL Pipeline Specification
## Housing Affordability Analysis Platform

**Agent:** Beta-14 (ETL Pipeline Engineer)  
**Version:** 1.0  
**Last Updated:** 2025

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Architecture Overview](#architecture-overview)
3. [Data Ingestion Workflows](#data-ingestion-workflows)
4. [Data Transformation Rules](#data-transformation-rules)
5. [Conflict Resolution Protocol](#conflict-resolution-protocol)
6. [Pipeline Orchestration](#pipeline-orchestration)
7. [Audit Logging](#audit-logging)
8. [Quality Monitoring](#quality-monitoring)
9. [Error Handling](#error-handling)
10. [Deployment Guide](#deployment-guide)

---

## Executive Summary

This document specifies the Extract, Transform, Load (ETL) pipeline for the Housing Affordability Analysis Platform. The pipeline ingests data from multiple sources (BLS, Zillow, HUD, Insurance providers), applies standardized transformations, resolves conflicts between sources, and maintains full audit trails for data lineage.

### Key Features

- **Multi-source ingestion** with automatic retry logic
- **Currency normalization** to 2025 USD using CPI data
- **Priority-based conflict resolution** (Federal > State > Private)
- **Automated quality assessment** with freshness monitoring
- **Comprehensive audit logging** for regulatory compliance
- **Airflow DAG orchestration** for scheduled execution

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        DATA INGESTION LAYER                              │
├─────────────┬─────────────┬─────────────┬─────────────┬─────────────────┤
│    BLS      │   Zillow    │     HUD     │  Insurance  │   Historical    │
│   (Daily)   │  (Weekly)   │  (Monthly)  │  (Weekly)   │   (On-demand)   │
└──────┬──────┴──────┬──────┴──────┬──────┴──────┬──────┴────────┬────────┘
       │             │             │             │               │
       └─────────────┴─────────────┴─────────────┴───────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      TRANSFORMATION LAYER                                │
├─────────────────┬─────────────────┬─────────────────┬───────────────────┤
│  Standardization│  Normalization  │ Outlier Detection│ Missing Data     │
│  (FIPS/ZIP)     │  (2025 USD)     │  (IQR/Z-score)  │  (Forward Fill)  │
└─────────────────┴─────────────────┴─────────────────┴───────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    CONFLICT RESOLUTION LAYER                             │
├─────────────────────────────────────────────────────────────────────────┤
│  Priority: Federal (BLS, HUD, Census) > State > Private (Zillow)       │
│  Manual review trigger: >30% discrepancy between sources                 │
│  Confidence scoring: Source reliability × Quality × Freshness            │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      STORAGE & AUDIT LAYER                               │
├──────────────────────────┬──────────────────────────────────────────────┤
│   SQLite Database        │   Audit Log                                  │
│   - housing_data         │   - Data lineage                             │
│   - quality_metrics      │   - Transformation history                   │
│   - conflict_queue       │   - Quality scores                           │
└──────────────────────────┴──────────────────────────────────────────────┘
```

---

## Data Ingestion Workflows

### 1. BLS Data Scraper (Daily)

**Source:** Bureau of Labor Statistics API  
**Schedule:** Daily at 06:00 UTC  
**Rate Limit:** 25 requests/minute  
**Retry Logic:** 5 attempts with exponential backoff

#### Configuration
```python
config = DataSourceConfig(
    source_type=DataSourceType.BLS,
    base_url="https://api.bls.gov/publicAPI/v2/timeseries/data/",
    rate_limit=25,
    timeout=60,
    retry_attempts=5,
    retry_delay=10
)
```

#### Data Series
| Series ID | Description | Geography |
|-----------|-------------|-----------|
| CUUS0000SA0 | Consumer Price Index | National |
| LAUMT063100000000003 | Unemployment Rate | Los Angeles MSA |
| LAUMT063656200000003 | Unemployment Rate | Riverside MSA |
| LAUMT063678000000003 | Unemployment Rate | Oxnard MSA |

#### Workflow
1. Fetch CPI data for inflation adjustment
2. Fetch unemployment rates for target MSAs
3. Parse JSON response into DataFrame
4. Convert to standardized DataRecord objects
5. Apply transformations and store

---

### 2. Zillow API Integration (Weekly)

**Source:** Zillow Real Estate Data API  
**Schedule:** Weekly (Mondays) at 07:00 UTC  
**Rate Limit:** 100 requests/minute  
**Retry Logic:** 3 attempts with 5-second delay

#### Metrics Retrieved
- **ZHV**I: Zillow Home Value Index
- **ZRI**: Zillow Rent Index
- **Median Sale Price**: Transaction-based pricing
- **Days on Market**: Inventory velocity

#### Configuration
```python
config = DataSourceConfig(
    source_type=DataSourceType.ZILLOW,
    base_url="https://api.zillow.com/v2/",
    rate_limit=100,
    timeout=30,
    retry_attempts=3,
    retry_delay=5
)
```

---

### 3. HUD Fair Market Rent Updates (Monthly)

**Source:** HUD User Portal  
**Schedule:** Monthly (1st) at 08:00 UTC  
**Data Format:** ZIP file with county-level CSV

#### FMR Bedroom Categories
| Code | Description |
|------|-------------|
| fmr_0br | Studio/0-bedroom |
| fmr_1br | 1-bedroom unit |
| fmr_2br | 2-bedroom unit |
| fmr_3br | 3-bedroom unit |
| fmr_4br | 4-bedroom unit |

#### URL Pattern
```
https://www.huduser.gov/portal/datasets/fmr/fmr{YEAR}/fmr_{YEAR}_county.zip
```

---

### 4. Insurance Data Feed Processing (Weekly)

**Source:** Insurance Rate API  
**Schedule:** Weekly at 07:00 UTC  
**Coverage:** Homeowners and renters insurance

#### Data Points
- Base premium rates by ZIP code
- Coverage level adjustments
- Deductible impact factors
- Claims history multipliers

---

### 5. Historical Data Batch Import (On-demand)

**Trigger:** Manual or scheduled batch jobs  
**Supported Formats:** CSV, JSON, Parquet  
**Validation:** Schema validation required

#### Expected Schema
```json
{
  "geography": "string (FIPS or ZIP)",
  "metric_type": "string (standardized name)",
  "value": "float",
  "year": "integer",
  "source": "string (optional)"
}
```

---

## Data Transformation Rules

### 1. Standardization

#### Geography Codes
```python
# FIPS codes: Always 5 digits (State + County)
"06037"  # Los Angeles County

# ZIP codes: Always 5 digits
"90210"  # Beverly Hills
```

#### Metric Type Names
```python
# Standardized naming convention
"median_rent"        # Not "Median Rent" or "rent_median"
"median_income"      # Not "income" or "median household income"
"unemployment_rate"  # Not "unemployment" or "jobless_rate"
```

### 2. Currency Normalization

All monetary values normalized to 2025 USD using CPI data.

#### CPI Reference Table
| Year | CPI Value |
|------|-----------|
| 2015 | 87.2 |
| 2016 | 88.5 |
| 2017 | 90.2 |
| 2018 | 92.1 |
| 2019 | 93.4 |
| 2020 | 94.3 |
| 2021 | 98.2 |
| 2022 | 104.7 |
| 2023 | 107.8 |
| 2024 | 109.5 |
| 2025 | 110.0 |

#### Formula
```
normalized_value = original_value × (target_cpi / source_cpi)
```

#### Example
```
2020 rent: $1,500
Normalized: $1,500 × (110.0 / 94.3) = $1,749.73 (2025 USD)
```

### 3. Outlier Detection

#### IQR Method (Default)
```python
Q1 = 25th percentile
Q3 = 75th percentile
IQR = Q3 - Q1

Lower bound = Q1 - 1.5 × IQR
Upper bound = Q3 + 1.5 × IQR

Values outside bounds flagged as outliers
```

#### Z-Score Method
```python
z_score = |value - mean| / standard_deviation
Flag if z_score > 3.0
```

#### Outlier Handling
- Records flagged with `quality_flag = POOR`
- Metadata includes outlier bounds
- Confidence score reduced by 30%

### 4. Missing Data Handling

#### Strategies

| Strategy | Use Case | Confidence Impact |
|----------|----------|-------------------|
| Forward Fill | Time series continuation | -10% |
| Mean Imputation | Cross-sectional data | -15% |
| Interpolation | Regular time intervals | -10% |
| Flag Only | Critical metrics | No change |

---

## Conflict Resolution Protocol

### Priority Hierarchy

```
1. Federal Sources (Priority = 1)
   ├── BLS (Bureau of Labor Statistics)
   ├── HUD (Housing & Urban Development)
   └── Census Bureau

2. State Sources (Priority = 2)
   └── State housing departments

3. Private Sources (Priority = 3)
   ├── Zillow
   └── Insurance providers

4. Crowdsourced (Priority = 4)
   └── User-contributed data
```

### Conflict Detection

Two or more records with same geography, metric, and year trigger conflict resolution.

### Resolution Process

1. **Select highest priority source**
2. **Calculate discrepancy**: `(max - min) / mean`
3. **If discrepancy > 30%**: Flag for manual review
4. **Merge metadata** from all sources
5. **Compute weighted confidence score**

### Manual Review Triggers

```python
MANUAL_REVIEW_THRESHOLD = 0.30  # 30% discrepancy

if discrepancy > MANUAL_REVIEW_THRESHOLD:
    queue_for_review(conflict_info)
    reduce_confidence(record, factor=0.8)
```

### Confidence Scoring

```python
confidence = base_score × quality_multiplier × freshness_multiplier × outlier_multiplier

where:
  base_score = source_reliability (0.7 - 0.98)
  quality_multiplier = quality_flag / 5.0
  freshness_multiplier = max(0.5, 1 - data_age_years × 0.1)
  outlier_multiplier = 0.7 if outlier else 1.0
```

---

## Pipeline Orchestration

### Airflow DAG Structure

#### Daily DAG: `housing_etl_daily`
```python
Schedule: '0 6 * * *'  # 6:00 AM UTC
tasks:
  - ingest_bls_data
```

#### Weekly DAG: `housing_etl_weekly`
```python
Schedule: '0 7 * * 1'  # Mondays 7:00 AM UTC
tasks:
  - ingest_zillow_data
  - ingest_insurance_data
```

#### Monthly DAG: `housing_etl_monthly`
```python
Schedule: '0 8 1 * *'  # 1st of month 8:00 AM UTC
tasks:
  - ingest_hud_fmr_data
```

#### Quarterly DAG: `housing_etl_quarterly`
```python
Schedule: '0 9 1 1,4,7,10 *'  # First of quarter
tasks:
  - run_full_pipeline
  - resolve_conflicts
  - generate_quality_report
```

### Task Dependencies

```
┌─────────────────┐
│  extract_data   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ transform_data  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ resolve_conflicts│
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  load_to_db     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  quality_check  │
└─────────────────┘
```

### Error Handling

#### Retry Configuration
```python
default_args = {
    'retries': 3,
    'retry_delay': timedelta(minutes=5),
    'email_on_failure': True,
    'email_on_retry': False
}
```

#### Failure Scenarios

| Scenario | Action | Notification |
|----------|--------|--------------|
| API timeout | Retry with backoff | Log only |
| Rate limit exceeded | Wait and retry | Log only |
| Data validation failed | Skip batch | Email alert |
| Schema mismatch | Fail pipeline | Email + SMS |
| Database connection lost | Retry 3x, then fail | Email alert |

---

## Audit Logging

### Logged Events

1. **Data Ingestion**
   - Source type and timestamp
   - Records processed/success/failed
   - Execution time
   - Data fingerprint (hash)

2. **Transformations Applied**
   - Standardization
   - Normalization
   - Outlier detection
   - Imputation

3. **Quality Metrics**
   - Completeness rate
   - Outlier count
   - Duplicate count
   - Freshness score

### Audit Log Schema

```sql
CREATE TABLE audit_log (
    log_id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL,
    operation TEXT NOT NULL,
    source_type TEXT NOT NULL,
    records_processed INTEGER,
    records_success INTEGER,
    records_failed INTEGER,
    transformation_types TEXT,
    error_messages TEXT,
    execution_time_ms REAL,
    data_fingerprint TEXT
);
```

### Data Lineage

Each record includes:
- `raw_data_hash`: SHA-256 hash of original data
- `source_type`: Origin data source
- `timestamp`: Ingestion time
- `metadata`: Additional context

---

## Quality Monitoring

### Freshness Monitoring

```python
# Check every 6 hours
Schedule: '0 */6 * * *'

Alert if:
  - BLS data > 48 hours old
  - Zillow data > 7 days old
  - HUD data > 35 days old
```

### Quality Metrics Dashboard

| Metric | Target | Alert Threshold |
|--------|--------|-----------------|
| Completeness | >95% | <90% |
| Outlier Rate | <5% | >10% |
| Duplicate Rate | <1% | >5% |
| Freshness Score | >0.8 | <0.5 |

### Quality Score Calculation

```python
overall_score = 5 × completeness_rate × (1 - outlier_rate) × 
                (1 - duplicate_rate) × freshness_score
```

---

## Error Handling

### Exception Hierarchy

```
ETLException
├── IngestionException
│   ├── APIException
│   ├── RateLimitException
│   └── TimeoutException
├── TransformationException
│   ├── ValidationException
│   └── NormalizationException
└── StorageException
    ├── DatabaseException
    └── ConflictException
```

### Retry Strategy

| Error Type | Retry Count | Backoff |
|------------|-------------|---------|
| Timeout | 3 | 5s, 10s, 20s |
| Rate Limit | 5 | 60s |
| Connection | 3 | 5s, 15s, 45s |
| Validation | 0 | N/A |

---

## Deployment Guide

### Prerequisites

```bash
# Python 3.9+
pip install pandas numpy requests aiohttp

# Airflow
pip install apache-airflow

# Database
# SQLite (included) or PostgreSQL
```

### Configuration

1. **Set environment variables:**
```bash
export BLS_API_KEY="your_bls_key"
export ZILLOW_API_KEY="your_zillow_key"
export INSURANCE_API_KEY="your_insurance_key"
```

2. **Initialize database:**
```python
from beta14_etl_pipeline import DatabaseManager
db = DatabaseManager()
```

3. **Deploy Airflow DAGs:**
```bash
cp housing_etl_dag.py $AIRFLOW_HOME/dags/
airflow dags trigger housing_etl_daily
```

### Monitoring

```bash
# Check DAG status
airflow dags state housing_etl_daily

# View logs
airflow tasks logs housing_etl_daily ingest_bls_data

# Database queries
sqlite3 /mnt/okcomputer/output/housing_data.db \
  "SELECT source_type, COUNT(*) FROM housing_data GROUP BY source_type"
```

---

## Appendix

### A. Data Source Priority Matrix

| Source | Priority | Reliability | Update Frequency |
|--------|----------|-------------|------------------|
| BLS | Federal (1) | 0.95 | Daily |
| HUD | Federal (1) | 0.98 | Monthly |
| Census | Federal (1) | 0.97 | Annual |
| Zillow | Private (3) | 0.85 | Weekly |
| Insurance | Private (3) | 0.80 | Weekly |
| Historical | State (2) | 0.75 | On-demand |

### B. Metric Type Taxonomy

```
housing/
  ├── median_rent
  ├── median_home_value
  ├── median_sale_price
  ├── price_per_sqft
  └── days_on_market

income/
  ├── median_household_income
  ├── per_capita_income
  └── median_family_income

employment/
  ├── unemployment_rate
  ├── labor_force_participation
  └── employment_population_ratio

insurance/
  ├── homeowners_premium
  ├── renters_premium
  └── coverage_rate
```

### C. Geographic Hierarchy

```
State (2-digit FIPS)
  └── County (5-digit FIPS)
        └── ZIP Code (5-digit)
              └── Census Tract (11-digit)
```

---

## Change Log

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2025 | Initial specification |

---

*Document generated by Agent Beta-14 (ETL Pipeline Engineer)*
