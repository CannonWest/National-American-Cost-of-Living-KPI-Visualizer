# Extensibility Guide

## How to Extend the Global Indicators Platform

This guide provides step-by-step instructions for extending the platform with new indicators, data sources, and features.

---

## Table of Contents

1. [Adding New Indicators](#adding-new-indicators)
2. [Schema Modification Procedures](#schema-modification-procedures)
3. [Testing New Data Sources](#testing-new-data-sources)
4. [Contributing Guidelines](#contributing-guidelines)
5. [API Extensions](#api-extensions)
6. [Best Practices](#best-practices)

---

## Adding New Indicators

### Overview

Adding a new indicator involves:
1. Defining the indicator specification
2. Creating a data source connector
3. Implementing data validation
4. Updating the database schema
5. Adding API endpoints
6. Testing and documentation

### Step-by-Step Process

#### Step 1: Define Indicator Specification

Create an indicator specification document:

```yaml
# indicators/NEW_INDICATOR.yaml
indicator_id: DIGITAL_READINESS_INDEX
name: Digital Readiness Index
category: economic
unit: index
description: |
  Composite measure of a country's readiness for digital transformation,
  including infrastructure, skills, and policy environment.

components:
  - name: digital_infrastructure
    weight: 0.30
    sources:
      - ITU
      - World Bank
  - name: digital_skills
    weight: 0.30
    sources:
      - WEF
      - UNESCO
  - name: digital_policy
    weight: 0.20
    sources:
      - WEF GCI
  - name: digital_economy
    weight: 0.20
    sources:
      - UNCTAD

formula: |
  DRI = 0.3 × DI + 0.3 × DS + 0.2 × DP + 0.2 × DE

frequency: annual
update_schedule: march

expected_range:
  min: 0
  max: 100

data_quality:
  target_completeness: 0.90
  target_timeliness_months: 12
```

#### Step 2: Create Data Source Connector

```python
# connectors/digital_readiness_connector.py

from typing import Dict, List, Optional
import pandas as pd
import requests
from datetime import datetime

class DigitalReadinessConnector:
    """
    Connector for Digital Readiness Index data sources.
    """
    
    SOURCES = {
        'itu': {
            'url': 'https://api.itu.int/v1/statistics',
            'api_key_required': True
        },
        'wef_gci': {
            'url': 'https://www.weforum.org/reports/gci',
            'format': 'excel'
        },
        'unctad': {
            'url': 'https://unctadstat.unctad.org/datacentre/',
            'format': 'csv'
        }
    }
    
    def __init__(self, config: Dict):
        self.config = config
        self.session = requests.Session()
        
    def fetch_itu_data(self, year: int) -> pd.DataFrame:
        """
        Fetch digital infrastructure data from ITU.
        """
        url = self.SOURCES['itu']['url']
        headers = {'Authorization': f'Bearer {self.config["itu_api_key"]}'}
        
        params = {
            'indicator': 'individuals_using_internet',
            'year': year
        }
        
        response = self.session.get(url, headers=headers, params=params)
        response.raise_for_status()
        
        data = response.json()
        
        return pd.DataFrame(data['results'])
    
    def fetch_wef_data(self, year: int) -> pd.DataFrame:
        """
        Fetch digital skills data from WEF GCI.
        """
        # WEF data typically comes from Excel files
        file_path = f"data/raw/wef_gci_{year}.xlsx"
        
        df = pd.read_excel(
            file_path,
            sheet_name='Digital Skills',
            skiprows=3
        )
        
        return self._clean_wef_data(df)
    
    def fetch_unctad_data(self, year: int) -> pd.DataFrame:
        """
        Fetch digital economy data from UNCTAD.
        """
        url = f"{self.SOURCES['unctad']['url']}ecommerce_{year}.csv"
        
        df = pd.read_csv(url)
        
        return self._clean_unctad_data(df)
    
    def aggregate_components(self, year: int) -> pd.DataFrame:
        """
        Aggregate all components into DRI.
        """
        # Fetch all components
        itu_data = self.fetch_itu_data(year)
        wef_data = self.fetch_wef_data(year)
        unctad_data = self.fetch_unctad_data(year)
        
        # Merge datasets
        merged = itu_data.merge(
            wef_data, on='country_code', how='outer'
        ).merge(
            unctad_data, on='country_code', how='outer'
        )
        
        # Calculate DRI
        merged['digital_readiness_index'] = (
            0.30 * merged['digital_infrastructure'] +
            0.30 * merged['digital_skills'] +
            0.20 * merged['digital_policy'] +
            0.20 * merged['digital_economy']
        )
        
        return merged[['country_code', 'year', 'digital_readiness_index']]
    
    def _clean_wef_data(self, df: pd.DataFrame) -> pd.DataFrame:
        """Clean and standardize WEF data."""
        # Implementation
        pass
    
    def _clean_unctad_data(self, df: pd.DataFrame) -> pd.DataFrame:
        """Clean and standardize UNCTAD data."""
        # Implementation
        pass
```

#### Step 3: Implement Data Validation

```python
# validators/digital_readiness_validator.py

from typing import Tuple, List
import pandas as pd
import numpy as np

class DigitalReadinessValidator:
    """
    Validator for Digital Readiness Index data.
    """
    
    EXPECTED_RANGE = (0, 100)
    MAX_MISSING_RATE = 0.15
    
    def validate(self, data: pd.DataFrame) -> Tuple[bool, List[str]]:
        """
        Validate DRI data.
        
        Returns:
        --------
        (is_valid, error_messages)
        """
        errors = []
        
        # Check required columns
        required = ['country_code', 'year', 'digital_readiness_index']
        missing_cols = set(required) - set(data.columns)
        if missing_cols:
            errors.append(f"Missing columns: {missing_cols}")
        
        # Check value range
        if 'digital_readiness_index' in data.columns:
            if data['digital_readiness_index'].min() < self.EXPECTED_RANGE[0]:
                errors.append("Values below minimum range")
            if data['digital_readiness_index'].max() > self.EXPECTED_RANGE[1]:
                errors.append("Values above maximum range")
        
        # Check missing data rate
        if 'digital_readiness_index' in data.columns:
            missing_rate = data['digital_readiness_index'].isna().mean()
            if missing_rate > self.MAX_MISSING_RATE:
                errors.append(f"Missing data rate {missing_rate:.1%} exceeds threshold")
        
        # Check country codes
        valid_codes = self._get_valid_country_codes()
        invalid = set(data['country_code']) - valid_codes
        if invalid:
            errors.append(f"Invalid country codes: {invalid}")
        
        # Check for outliers (IQR method)
        if 'digital_readiness_index' in data.columns:
            Q1 = data['digital_readiness_index'].quantile(0.25)
            Q3 = data['digital_readiness_index'].quantile(0.75)
            IQR = Q3 - Q1
            outliers = data[
                (data['digital_readiness_index'] < Q1 - 1.5 * IQR) |
                (data['digital_readiness_index'] > Q3 + 1.5 * IQR)
            ]
            if len(outliers) > len(data) * 0.10:
                errors.append(f"High outlier rate: {len(outliers)/len(data):.1%}")
        
        return len(errors) == 0, errors
    
    def _get_valid_country_codes(self) -> set:
        """Get set of valid ISO country codes."""
        # Load from reference data
        pass
```

#### Step 4: Update Database Schema

```sql
-- migrations/20240115_add_digital_readiness_index.sql

-- Add new indicator to indicators table
INSERT INTO indicators (
    indicator_id,
    name,
    category,
    unit,
    description,
    frequency,
    created_at
) VALUES (
    'DIGITAL_READINESS_INDEX',
    'Digital Readiness Index',
    'economic',
    'index',
    'Composite measure of digital transformation readiness',
    'annual',
    NOW()
);

-- Create table for DRI values
CREATE TABLE digital_readiness_index_values (
    id SERIAL PRIMARY KEY,
    country_code CHAR(3) NOT NULL REFERENCES countries(code),
    year INTEGER NOT NULL,
    value DECIMAL(8, 4),
    digital_infrastructure DECIMAL(8, 4),
    digital_skills DECIMAL(8, 4),
    digital_policy DECIMAL(8, 4),
    digital_economy DECIMAL(8, 4),
    confidence_score DECIMAL(3, 2),
    data_quality VARCHAR(20),
    source VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(country_code, year)
);

-- Create indexes
CREATE INDEX idx_dri_country ON digital_readiness_index_values(country_code);
CREATE INDEX idx_dri_year ON digital_readiness_index_values(year);
CREATE INDEX idx_dri_value ON digital_readiness_index_values(value);

-- Add trigger for updated_at
CREATE TRIGGER update_dri_timestamp
    BEFORE UPDATE ON digital_readiness_index_values
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();
```

#### Step 5: Add API Endpoints

```python
# api/routes/digital_readiness.py

from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
from pydantic import BaseModel

router = APIRouter(prefix="/indicators/DIGITAL_READINESS_INDEX", tags=["Indicators"])

class DigitalReadinessValue(BaseModel):
    country_code: str
    country_name: str
    year: int
    value: float
    components: dict
    confidence_score: float
    
    class Config:
        from_attributes = True

@router.get("/values", response_model=List[DigitalReadinessValue])
async def get_digital_readiness_values(
    countries: Optional[str] = Query(None, description="Comma-separated country codes"),
    year: Optional[int] = Query(None, description="Specific year"),
    include_components: bool = Query(False, description="Include component breakdown"),
    db = Depends(get_db)
):
    """
    Get Digital Readiness Index values.
    """
    query = db.query(DigitalReadinessIndexValue)
    
    if countries:
        country_list = countries.split(',')
        query = query.filter(DigitalReadinessIndexValue.country_code.in_(country_list))
    
    if year:
        query = query.filter(DigitalReadinessIndexValue.year == year)
    else:
        # Get latest year for each country
        subquery = db.query(
            DigitalReadinessIndexValue.country_code,
            func.max(DigitalReadinessIndexValue.year).label('max_year')
        ).group_by(DigitalReadinessIndexValue.country_code).subquery()
        
        query = query.join(
            subquery,
            and_(
                DigitalReadinessIndexValue.country_code == subquery.c.country_code,
                DigitalReadinessIndexValue.year == subquery.c.max_year
            )
        )
    
    results = query.all()
    
    return [
        DigitalReadinessValue(
            country_code=r.country_code,
            country_name=r.country.name,
            year=r.year,
            value=float(r.value),
            components={
                'digital_infrastructure': float(r.digital_infrastructure),
                'digital_skills': float(r.digital_skills),
                'digital_policy': float(r.digital_policy),
                'digital_economy': float(r.digital_economy)
            } if include_components else None,
            confidence_score=float(r.confidence_score)
        )
        for r in results
    ]

@router.get("/values/{country_code}", response_model=DigitalReadinessValue)
async def get_country_digital_readiness(
    country_code: str,
    year: Optional[int] = None,
    db = Depends(get_db)
):
    """
    Get Digital Readiness Index for a specific country.
    """
    query = db.query(DigitalReadinessIndexValue).filter(
        DigitalReadinessIndexValue.country_code == country_code
    )
    
    if year:
        query = query.filter(DigitalReadinessIndexValue.year == year)
    else:
        query = query.order_by(DigitalReadinessIndexValue.year.desc())
    
    result = query.first()
    
    if not result:
        raise HTTPException(status_code=404, detail="Data not found")
    
    return DigitalReadinessValue(
        country_code=result.country_code,
        country_name=result.country.name,
        year=result.year,
        value=float(result.value),
        components={
            'digital_infrastructure': float(result.digital_infrastructure),
            'digital_skills': float(result.digital_skills),
            'digital_policy': float(result.digital_policy),
            'digital_economy': float(result.digital_economy)
        },
        confidence_score=float(result.confidence_score)
    )
```

#### Step 6: Testing

```python
# tests/test_digital_readiness.py

import pytest
import pandas as pd
from datetime import datetime

class TestDigitalReadinessConnector:
    
    @pytest.fixture
    def connector(self):
        config = {'itu_api_key': 'test_key'}
        return DigitalReadinessConnector(config)
    
    def test_fetch_itu_data(self, connector, requests_mock):
        """Test ITU data fetching."""
        mock_data = {
            'results': [
                {'country_code': 'USA', 'year': 2023, 'value': 92.0},
                {'country_code': 'DEU', 'year': 2023, 'value': 89.0}
            ]
        }
        requests_mock.get(
            'https://api.itu.int/v1/statistics',
            json=mock_data
        )
        
        result = connector.fetch_itu_data(2023)
        
        assert len(result) == 2
        assert result.iloc[0]['country_code'] == 'USA'
    
    def test_aggregate_components(self, connector):
        """Test component aggregation."""
        # Mock component data
        connector.fetch_itu_data = lambda y: pd.DataFrame({
            'country_code': ['USA', 'DEU'],
            'digital_infrastructure': [90.0, 85.0]
        })
        connector.fetch_wef_data = lambda y: pd.DataFrame({
            'country_code': ['USA', 'DEU'],
            'digital_skills': [85.0, 80.0],
            'digital_policy': [80.0, 75.0]
        })
        connector.fetch_unctad_data = lambda y: pd.DataFrame({
            'country_code': ['USA', 'DEU'],
            'digital_economy': [88.0, 82.0]
        })
        
        result = connector.aggregate_components(2023)
        
        assert 'digital_readiness_index' in result.columns
        assert len(result) == 2
        
        # Check USA calculation: 0.3*90 + 0.3*85 + 0.2*80 + 0.2*88 = 85.7
        usa_dri = result[result['country_code'] == 'USA']['digital_readiness_index'].iloc[0]
        assert abs(usa_dri - 85.7) < 0.1

class TestDigitalReadinessValidator:
    
    @pytest.fixture
    def validator(self):
        return DigitalReadinessValidator()
    
    def test_valid_data(self, validator):
        """Test validation with valid data."""
        data = pd.DataFrame({
            'country_code': ['USA', 'DEU', 'JPN'],
            'year': [2023, 2023, 2023],
            'digital_readiness_index': [85.0, 80.0, 78.0]
        })
        
        is_valid, errors = validator.validate(data)
        
        assert is_valid
        assert len(errors) == 0
    
    def test_invalid_range(self, validator):
        """Test validation with out-of-range values."""
        data = pd.DataFrame({
            'country_code': ['USA'],
            'year': [2023],
            'digital_readiness_index': [150.0]  # Above max
        })
        
        is_valid, errors = validator.validate(data)
        
        assert not is_valid
        assert any('above maximum' in e for e in errors)
    
    def test_high_missing_rate(self, validator):
        """Test validation with too many missing values."""
        data = pd.DataFrame({
            'country_code': ['USA', 'DEU', 'JPN', 'GBR', 'FRA'],
            'year': [2023] * 5,
            'digital_readiness_index': [85.0, None, None, None, None]
        })
        
        is_valid, errors = validator.validate(data)
        
        assert not is_valid
        assert any('missing data rate' in e for e in errors)
```

#### Step 7: Documentation

```markdown
# Digital Readiness Index

## Overview

The Digital Readiness Index (DRI) measures a country's preparedness for digital transformation across four dimensions.

## Components

| Component | Weight | Description |
|-----------|--------|-------------|
| Digital Infrastructure | 30% | Internet access, mobile coverage, broadband |
| Digital Skills | 30% | Population digital literacy, STEM education |
| Digital Policy | 20% | Regulatory environment, digital government |
| Digital Economy | 20% | E-commerce, digital services adoption |

## Data Sources

- ITU: Digital infrastructure statistics
- WEF GCI: Digital skills and policy
- UNCTAD: Digital economy metrics

## Update Schedule

Annual release in March, covering data from the previous year.

## API Usage

```bash
curl "https://api.globalindicators.org/v1/indicators/DIGITAL_READINESS_INDEX/values?year=2023"
```
```

---

## Schema Modification Procedures

### Overview

Schema modifications must follow a controlled process to maintain data integrity.

### Change Types

| Type | Description | Approval Required |
|------|-------------|-------------------|
| Additive | Add columns/tables | Data Team Lead |
| Modification | Alter existing columns | Architecture Board |
| Destructive | Remove columns/tables | CTO Approval |

### Migration Process

```python
# migrations/migration_manager.py

from datetime import datetime
import hashlib

class MigrationManager:
    """
    Manage database migrations.
    """
    
    def __init__(self, db_connection):
        self.db = db_connection
        self._ensure_migration_table()
    
    def _ensure_migration_table(self):
        """Create migrations tracking table if not exists."""
        self.db.execute("""
            CREATE TABLE IF NOT EXISTS schema_migrations (
                id SERIAL PRIMARY KEY,
                version VARCHAR(20) NOT NULL UNIQUE,
                description TEXT,
                checksum VARCHAR(64),
                applied_at TIMESTAMP DEFAULT NOW(),
                applied_by VARCHAR(100),
                rollback_sql TEXT
            )
        """)
    
    def apply_migration(self, migration_file: str, applied_by: str):
        """
        Apply a migration file.
        """
        # Read migration
        with open(migration_file, 'r') as f:
            sql = f.read()
        
        # Calculate checksum
        checksum = hashlib.sha256(sql.encode()).hexdigest()
        
        # Extract version from filename
        version = migration_file.split('_')[0]
        
        # Check if already applied
        existing = self.db.execute(
            "SELECT checksum FROM schema_migrations WHERE version = %s",
            (version,)
        ).fetchone()
        
        if existing:
            if existing['checksum'] != checksum:
                raise MigrationError(f"Migration {version} checksum mismatch")
            print(f"Migration {version} already applied")
            return
        
        # Execute migration
        try:
            self.db.execute(sql)
            
            # Record migration
            self.db.execute("""
                INSERT INTO schema_migrations (version, checksum, applied_by)
                VALUES (%s, %s, %s)
            """, (version, checksum, applied_by))
            
            self.db.commit()
            print(f"Migration {version} applied successfully")
            
        except Exception as e:
            self.db.rollback()
            raise MigrationError(f"Failed to apply migration {version}: {e}")
    
    def rollback_migration(self, version: str):
        """
        Rollback a migration.
        """
        # Get rollback SQL
        result = self.db.execute(
            "SELECT rollback_sql FROM schema_migrations WHERE version = %s",
            (version,)
        ).fetchone()
        
        if not result:
            raise MigrationError(f"Migration {version} not found")
        
        rollback_sql = result['rollback_sql']
        
        if not rollback_sql:
            raise MigrationError(f"No rollback defined for migration {version}")
        
        # Execute rollback
        self.db.execute(rollback_sql)
        
        # Remove migration record
        self.db.execute(
            "DELETE FROM schema_migrations WHERE version = %s",
            (version,)
        )
        
        self.db.commit()
        print(f"Migration {version} rolled back")
```

### Migration Template

```sql
-- migrations/YYYYMMDD_description.sql
-- Description: Add new column for indicator metadata
-- Author: Your Name
-- Ticket: PROJ-1234

-- Forward migration
ALTER TABLE indicators
ADD COLUMN metadata JSONB DEFAULT NULL;

COMMENT ON COLUMN indicators.metadata IS 'Additional indicator metadata';

-- Record migration
-- (handled by migration manager)

-- Rollback SQL (for migration record)
-- ALTER TABLE indicators DROP COLUMN metadata;
```

---

## Testing New Data Sources

### Testing Framework

```python
# testing/data_source_tester.py

import pandas as pd
from typing import Dict, List
from dataclasses import dataclass

@dataclass
class TestResult:
    test_name: str
    passed: bool
    message: str
    details: Dict

class DataSourceTester:
    """
    Comprehensive testing for new data sources.
    """
    
    def __init__(self, connector):
        self.connector = connector
        self.results = []
    
    def run_all_tests(self) -> List[TestResult]:
        """Run complete test suite."""
        tests = [
            self.test_connection,
            self.test_data_retrieval,
            self.test_data_quality,
            self.test_data_completeness,
            self.test_data_consistency,
            self.test_error_handling,
            self.test_performance
        ]
        
        for test in tests:
            try:
                result = test()
                self.results.append(result)
            except Exception as e:
                self.results.append(TestResult(
                    test_name=test.__name__,
                    passed=False,
                    message=f"Test failed with exception: {e}",
                    details={'exception': str(e)}
                ))
        
        return self.results
    
    def test_connection(self) -> TestResult:
        """Test API/file connection."""
        try:
            self.connector.test_connection()
            return TestResult(
                test_name='connection',
                passed=True,
                message="Connection successful",
                details={}
            )
        except Exception as e:
            return TestResult(
                test_name='connection',
                passed=False,
                message=f"Connection failed: {e}",
                details={'error': str(e)}
            )
    
    def test_data_retrieval(self) -> TestResult:
        """Test data retrieval functionality."""
        try:
            data = self.connector.fetch_data(year=2023)
            
            if data is None or len(data) == 0:
                return TestResult(
                    test_name='data_retrieval',
                    passed=False,
                    message="No data retrieved",
                    details={'rows': 0}
                )
            
            return TestResult(
                test_name='data_retrieval',
                passed=True,
                message=f"Retrieved {len(data)} rows",
                details={'rows': len(data), 'columns': list(data.columns)}
            )
        except Exception as e:
            return TestResult(
                test_name='data_retrieval',
                passed=False,
                message=f"Data retrieval failed: {e}",
                details={'error': str(e)}
            )
    
    def test_data_quality(self) -> TestResult:
        """Test data quality metrics."""
        data = self.connector.fetch_data(year=2023)
        
        issues = []
        
        # Check for nulls
        null_rate = data.isnull().sum().sum() / (len(data) * len(data.columns))
        if null_rate > 0.10:
            issues.append(f"High null rate: {null_rate:.1%}")
        
        # Check for duplicates
        dups = data.duplicated().sum()
        if dups > 0:
            issues.append(f"{dups} duplicate rows found")
        
        # Check value ranges
        for col in data.select_dtypes(include=[np.number]).columns:
            if data[col].min() < 0 and col != 'change':
                issues.append(f"Negative values in {col}")
        
        passed = len(issues) == 0
        
        return TestResult(
            test_name='data_quality',
            passed=passed,
            message="Quality checks passed" if passed else f"Issues: {issues}",
            details={'issues': issues, 'null_rate': null_rate}
        )
    
    def test_data_completeness(self) -> TestResult:
        """Test data completeness by country."""
        data = self.connector.fetch_data(year=2023)
        
        expected_countries = self._get_expected_countries()
        actual_countries = set(data['country_code'])
        
        missing = expected_countries - actual_countries
        coverage = len(actual_countries) / len(expected_countries)
        
        passed = coverage >= 0.85
        
        return TestResult(
            test_name='data_completeness',
            passed=passed,
            message=f"Coverage: {coverage:.1%} ({len(actual_countries)}/{len(expected_countries)})",
            details={
                'coverage': coverage,
                'missing_countries': list(missing)[:10]  # First 10
            }
        )
    
    def test_data_consistency(self) -> TestResult:
        """Test temporal and logical consistency."""
        # Fetch multiple years
        years = [2021, 2022, 2023]
        all_data = []
        
        for year in years:
            df = self.connector.fetch_data(year=year)
            df['fetch_year'] = year
            all_data.append(df)
        
        combined = pd.concat(all_data)
        
        # Check for sudden jumps
        issues = []
        for country in combined['country_code'].unique():
            country_data = combined[combined['country_code'] == country].sort_values('fetch_year')
            if len(country_data) >= 2:
                values = country_data['value'].values
                for i in range(1, len(values)):
                    change = abs(values[i] - values[i-1]) / values[i-1] if values[i-1] != 0 else 0
                    if change > 0.5:  # >50% change
                        issues.append(f"{country}: {change:.1%} change from {years[i-1]} to {years[i]}")
        
        passed = len(issues) <= len(combined['country_code'].unique()) * 0.05  # 5% threshold
        
        return TestResult(
            test_name='data_consistency',
            passed=passed,
            message=f"Found {len(issues)} consistency issues" if issues else "All consistency checks passed",
            details={'issues': issues[:5]}  # First 5
        )
    
    def test_error_handling(self) -> TestResult:
        """Test error handling for edge cases."""
        issues = []
        
        # Test invalid year
        try:
            self.connector.fetch_data(year=1800)
            issues.append("Should have failed for year 1800")
        except Exception:
            pass  # Expected
        
        # Test invalid country
        try:
            self.connector.fetch_data(year=2023, country_code='XXX')
            issues.append("Should have failed for invalid country code")
        except Exception:
            pass  # Expected
        
        # Test future year
        try:
            self.connector.fetch_data(year=2050)
            issues.append("Should have warned for future year")
        except Exception:
            pass  # Expected
        
        passed = len(issues) == 0
        
        return TestResult(
            test_name='error_handling',
            passed=passed,
            message="Error handling working correctly" if passed else f"Issues: {issues}",
            details={'issues': issues}
        )
    
    def test_performance(self) -> TestResult:
        """Test data retrieval performance."""
        import time
        
        start = time.time()
        data = self.connector.fetch_data(year=2023)
        elapsed = time.time() - start
        
        passed = elapsed < 30  # 30 second threshold
        
        return TestResult(
            test_name='performance',
            passed=passed,
            message=f"Retrieved {len(data)} rows in {elapsed:.2f}s",
            details={'elapsed_seconds': elapsed, 'rows_per_second': len(data) / elapsed}
        )
    
    def _get_expected_countries(self) -> set:
        """Get set of expected country codes."""
        # Load from reference
        return set(pd.read_csv('data/reference/countries.csv')['code'])
    
    def generate_report(self) -> str:
        """Generate test report."""
        passed = sum(1 for r in self.results if r.passed)
        total = len(self.results)
        
        report = f"""
# Data Source Test Report

**Summary**: {passed}/{total} tests passed

## Results

| Test | Status | Message |
|------|--------|---------|
"""
        for result in self.results:
            status = "✅ PASS" if result.passed else "❌ FAIL"
            report += f"| {result.test_name} | {status} | {result.message} |\n"
        
        report += "\n## Details\n\n"
        for result in self.results:
            report += f"### {result.test_name}\n"
            report += f"```json\n{json.dumps(result.details, indent=2)}\n```\n\n"
        
        return report
```

---

## Contributing Guidelines

### Getting Started

1. **Fork the Repository**
   ```bash
   git clone https://github.com/your-username/global-indicators.git
   cd global-indicators
   ```

2. **Set Up Development Environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # Windows: venv\Scripts\activate
   pip install -r requirements-dev.txt
   ```

3. **Run Tests**
   ```bash
   pytest tests/ -v
   ```

### Contribution Workflow

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│   Fork   │───▶│  Branch  │───▶│  Commit  │───▶│   PR     │
│          │    │          │    │          │    │          │
└──────────┘    └──────────┘    └──────────┘    └──────────┘
```

### Code Standards

#### Python Style Guide

```python
# Good example
def calculate_indicator_score(
    values: pd.Series,
    weights: Optional[Dict[str, float]] = None,
    normalize: bool = True
) -> pd.Series:
    """
    Calculate weighted indicator score.
    
    Parameters:
    -----------
    values : pd.Series
        Raw indicator values
    weights : dict, optional
        Component weights
    normalize : bool
        Whether to normalize output
        
    Returns:
    --------
    pd.Series : Calculated scores
    """
    if weights is None:
        weights = {'default': 1.0}
    
    score = sum(values * w for w in weights.values())
    
    if normalize:
        score = (score - score.min()) / (score.max() - score.min())
    
    return score
```

#### Documentation Requirements

- All functions must have docstrings
- Complex algorithms need inline comments
- Update relevant documentation files
- Add examples for new features

#### Testing Requirements

| Component | Minimum Coverage |
|-----------|------------------|
| Connectors | 90% |
| Validators | 95% |
| API Routes | 85% |
| Utilities | 80% |

### Pull Request Template

```markdown
## Description

Brief description of changes.

## Type of Change

- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing

- [ ] Unit tests added/updated
- [ ] Integration tests passed
- [ ] Manual testing completed

## Checklist

- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] Tests pass locally

## Related Issues

Fixes #123
```

### Review Process

1. **Automated Checks**
   - Linting (flake8, black)
   - Type checking (mypy)
   - Test coverage

2. **Code Review**
   - Minimum 2 approvals required
   - All comments resolved
   - No merge conflicts

3. **Final Approval**
   - Maintainer review
   - Documentation check
   - Performance impact assessment

---

## Best Practices

### Data Source Integration

1. **Always implement retry logic**
2. **Cache responses when appropriate**
3. **Handle rate limits gracefully**
4. **Log all API interactions**

### Database Operations

1. **Use transactions for multi-step operations**
2. **Index frequently queried columns**
3. **Batch inserts for large datasets**
4. **Monitor query performance**

### API Design

1. **Follow REST conventions**
2. **Use consistent naming**
3. **Version your endpoints**
4. **Document all parameters**

### Security

1. **Never commit API keys**
2. **Validate all inputs**
3. **Use parameterized queries**
4. **Implement rate limiting**

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2024-01-15 | Initial extensibility guide |
