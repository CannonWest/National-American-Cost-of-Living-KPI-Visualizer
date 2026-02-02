#!/usr/bin/env python3
"""
ETL Pipeline for Housing Affordability Analysis Platform
Agent: Beta-14 (ETL Pipeline Engineer)

This module implements a comprehensive ETL pipeline for ingesting, transforming,
and loading housing affordability data from multiple sources including BLS,
Zillow, HUD, and insurance data providers.

Architecture Components:
    - Data Ingestion Layer: Scraper and API integrations
    - Transformation Layer: Standardization, normalization, quality checks
    - Conflict Resolution: Priority-based source merging
    - Orchestration: Airflow DAGs for scheduling
    - Audit Logging: Full data lineage tracking
"""

import os
import json
import logging
import hashlib
import requests
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple, Any, Callable
from dataclasses import dataclass, field, asdict
from enum import Enum
from abc import ABC, abstractmethod
import sqlite3
from contextlib import contextmanager
import asyncio
import aiohttp
from concurrent.futures import ThreadPoolExecutor
import warnings
warnings.filterwarnings('ignore')

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger('housing_etl')


# =============================================================================
# ENUMERATIONS AND CONSTANTS
# =============================================================================

class DataSourceType(Enum):
    """Enumeration of supported data source types."""
    BLS = "bls"                          # Bureau of Labor Statistics
    ZILLOW = "zillow"                    # Zillow Real Estate Data
    HUD = "hud"                          # HUD Fair Market Rent
    INSURANCE = "insurance"              # Insurance rate data
    HISTORICAL = "historical"            # Historical batch imports
    CENSUS = "census"                    # US Census data


class DataPriority(Enum):
    """Priority levels for conflict resolution."""
    FEDERAL = 1      # Highest priority - Federal government sources
    STATE = 2        # State government sources
    PRIVATE = 3      # Private/commercial sources
    CROWDSOURCED = 4 # Lowest priority - Crowdsourced data


class DataQuality(Enum):
    """Data quality classification."""
    EXCELLENT = 5    # Complete, verified, recent
    GOOD = 4         # Complete, likely accurate
    FAIR = 3         # Some missing values or older data
    POOR = 2         # Significant gaps or questionable
    REJECT = 1       # Unusable data


class TransformationType(Enum):
    """Types of data transformations applied."""
    STANDARDIZATION = "standardization"
    NORMALIZATION = "normalization"
    OUTLIER_DETECTION = "outlier_detection"
    IMPUTATION = "imputation"
    AGGREGATION = "aggregation"
    CURRENCY_CONVERSION = "currency_conversion"


# CPI data for inflation adjustment (base year 2025 = 100)
CPI_DATA = {
    2015: 87.2, 2016: 88.5, 2017: 90.2, 2018: 92.1,
    2019: 93.4, 2020: 94.3, 2021: 98.2, 2022: 104.7,
    2023: 107.8, 2024: 109.5, 2025: 110.0
}

# Source priority mapping
SOURCE_PRIORITY = {
    DataSourceType.BLS: DataPriority.FEDERAL,
    DataSourceType.HUD: DataPriority.FEDERAL,
    DataSourceType.CENSUS: DataPriority.FEDERAL,
    DataSourceType.ZILLOW: DataPriority.PRIVATE,
    DataSourceType.INSURANCE: DataPriority.PRIVATE,
    DataSourceType.HISTORICAL: DataPriority.STATE,
}


# =============================================================================
# DATA CLASSES
# =============================================================================

@dataclass
class DataSourceConfig:
    """Configuration for a data source."""
    source_type: DataSourceType
    base_url: str
    api_key: Optional[str] = None
    rate_limit: int = 100  # requests per minute
    timeout: int = 30
    retry_attempts: int = 3
    retry_delay: int = 5  # seconds
    
    def to_dict(self) -> Dict:
        return {
            'source_type': self.source_type.value,
            'base_url': self.base_url,
            'rate_limit': self.rate_limit,
            'timeout': self.timeout,
            'retry_attempts': self.retry_attempts,
            'retry_delay': self.retry_delay
        }


@dataclass
class DataRecord:
    """Standardized data record format."""
    record_id: str
    source_type: DataSourceType
    source_priority: DataPriority
    geography: str  # FIPS code or ZIP
    metric_type: str  # e.g., 'median_rent', 'median_income'
    value: float
    currency_year: int
    normalized_value_2025: Optional[float] = None
    timestamp: datetime = field(default_factory=datetime.now)
    confidence_score: float = 1.0
    quality_flag: DataQuality = DataQuality.GOOD
    metadata: Dict = field(default_factory=dict)
    raw_data_hash: str = ""
    
    def __post_init__(self):
        if not self.raw_data_hash:
            self.raw_data_hash = self._compute_hash()
    
    def _compute_hash(self) -> str:
        """Compute hash of raw data for integrity checking."""
        data_str = f"{self.source_type.value}:{self.geography}:{self.metric_type}:{self.value}:{self.timestamp}"
        return hashlib.sha256(data_str.encode()).hexdigest()[:16]
    
    def to_dict(self) -> Dict:
        return {
            'record_id': self.record_id,
            'source_type': self.source_type.value,
            'source_priority': self.source_priority.value,
            'geography': self.geography,
            'metric_type': self.metric_type,
            'value': self.value,
            'currency_year': self.currency_year,
            'normalized_value_2025': self.normalized_value_2025,
            'timestamp': self.timestamp.isoformat(),
            'confidence_score': self.confidence_score,
            'quality_flag': self.quality_flag.value,
            'metadata': self.metadata,
            'raw_data_hash': self.raw_data_hash
        }


@dataclass
class AuditLogEntry:
    """Audit log entry for data lineage tracking."""
    log_id: str
    timestamp: datetime
    operation: str
    source_type: DataSourceType
    records_processed: int
    records_success: int
    records_failed: int
    transformation_types: List[TransformationType]
    error_messages: List[str]
    execution_time_ms: float
    data_fingerprint: str
    
    def to_dict(self) -> Dict:
        return {
            'log_id': self.log_id,
            'timestamp': self.timestamp.isoformat(),
            'operation': self.operation,
            'source_type': self.source_type.value,
            'records_processed': self.records_processed,
            'records_success': self.records_success,
            'records_failed': self.records_failed,
            'transformation_types': [t.value for t in self.transformation_types],
            'error_messages': self.error_messages,
            'execution_time_ms': self.execution_time_ms,
            'data_fingerprint': self.data_fingerprint
        }


@dataclass
class QualityMetrics:
    """Data quality metrics for a dataset."""
    total_records: int
    complete_records: int
    missing_value_count: Dict[str, int]
    outlier_count: int
    duplicate_count: int
    value_ranges: Dict[str, Tuple[float, float]]
    freshness_score: float  # 0-1 based on data age
    overall_score: float  # 0-5 quality score
    
    def to_dict(self) -> Dict:
        return {
            'total_records': self.total_records,
            'complete_records': self.complete_records,
            'completeness_rate': self.complete_records / max(self.total_records, 1),
            'missing_value_count': self.missing_value_count,
            'outlier_count': self.outlier_count,
            'duplicate_count': self.duplicate_count,
            'value_ranges': self.value_ranges,
            'freshness_score': self.freshness_score,
            'overall_score': self.overall_score
        }


# =============================================================================
# DATABASE MANAGER
# =============================================================================

class DatabaseManager:
    """Manages database connections and operations."""
    
    def __init__(self, db_path: str = "/mnt/okcomputer/output/housing_data.db"):
        self.db_path = db_path
        self._init_database()
    
    def _init_database(self):
        """Initialize database schema."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # Main data table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS housing_data (
                    record_id TEXT PRIMARY KEY,
                    source_type TEXT NOT NULL,
                    source_priority INTEGER NOT NULL,
                    geography TEXT NOT NULL,
                    metric_type TEXT NOT NULL,
                    value REAL NOT NULL,
                    currency_year INTEGER NOT NULL,
                    normalized_value_2025 REAL,
                    timestamp TEXT NOT NULL,
                    confidence_score REAL DEFAULT 1.0,
                    quality_flag INTEGER DEFAULT 4,
                    metadata TEXT,
                    raw_data_hash TEXT,
                    created_at TEXT DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            # Audit log table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS audit_log (
                    log_id TEXT PRIMARY KEY,
                    timestamp TEXT NOT NULL,
                    operation TEXT NOT NULL,
                    source_type TEXT NOT NULL,
                    records_processed INTEGER DEFAULT 0,
                    records_success INTEGER DEFAULT 0,
                    records_failed INTEGER DEFAULT 0,
                    transformation_types TEXT,
                    error_messages TEXT,
                    execution_time_ms REAL,
                    data_fingerprint TEXT
                )
            ''')
            
            # Quality metrics table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS quality_metrics (
                    metric_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
                    source_type TEXT NOT NULL,
                    total_records INTEGER,
                    completeness_rate REAL,
                    missing_value_count TEXT,
                    outlier_count INTEGER,
                    duplicate_count INTEGER,
                    freshness_score REAL,
                    overall_score REAL
                )
            ''')
            
            # Indexes for performance
            cursor.execute('''
                CREATE INDEX IF NOT EXISTS idx_geography ON housing_data(geography)
            ''')
            cursor.execute('''
                CREATE INDEX IF NOT EXISTS idx_metric ON housing_data(metric_type)
            ''')
            cursor.execute('''
                CREATE INDEX IF NOT EXISTS idx_source ON housing_data(source_type)
            ''')
            cursor.execute('''
                CREATE INDEX IF NOT EXISTS idx_timestamp ON housing_data(timestamp)
            ''')
            
            conn.commit()
    
    @contextmanager
    def get_connection(self):
        """Context manager for database connections."""
        conn = sqlite3.connect(self.db_path)
        try:
            yield conn
        finally:
            conn.close()
    
    def insert_records(self, records: List[DataRecord]) -> Tuple[int, int]:
        """Insert records into database. Returns (success_count, fail_count)."""
        success = 0
        failed = 0
        
        with self.get_connection() as conn:
            cursor = conn.cursor()
            for record in records:
                try:
                    cursor.execute('''
                        INSERT OR REPLACE INTO housing_data 
                        (record_id, source_type, source_priority, geography, metric_type,
                         value, currency_year, normalized_value_2025, timestamp,
                         confidence_score, quality_flag, metadata, raw_data_hash)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ''', (
                        record.record_id,
                        record.source_type.value,
                        record.source_priority.value,
                        record.geography,
                        record.metric_type,
                        record.value,
                        record.currency_year,
                        record.normalized_value_2025,
                        record.timestamp.isoformat(),
                        record.confidence_score,
                        record.quality_flag.value,
                        json.dumps(record.metadata),
                        record.raw_data_hash
                    ))
                    success += 1
                except Exception as e:
                    logger.error(f"Failed to insert record {record.record_id}: {e}")
                    failed += 1
            conn.commit()
        
        return success, failed
    
    def log_audit_entry(self, entry: AuditLogEntry):
        """Log an audit entry."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO audit_log 
                (log_id, timestamp, operation, source_type, records_processed,
                 records_success, records_failed, transformation_types,
                 error_messages, execution_time_ms, data_fingerprint)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                entry.log_id,
                entry.timestamp.isoformat(),
                entry.operation,
                entry.source_type.value,
                entry.records_processed,
                entry.records_success,
                entry.records_failed,
                json.dumps([t.value for t in entry.transformation_types]),
                json.dumps(entry.error_messages),
                entry.execution_time_ms,
                entry.data_fingerprint
            ))
            conn.commit()
    
    def log_quality_metrics(self, source_type: DataSourceType, metrics: QualityMetrics):
        """Log quality metrics."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO quality_metrics 
                (source_type, total_records, completeness_rate, missing_value_count,
                 outlier_count, duplicate_count, freshness_score, overall_score)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                source_type.value,
                metrics.total_records,
                metrics.complete_records / max(metrics.total_records, 1),
                json.dumps(metrics.missing_value_count),
                metrics.outlier_count,
                metrics.duplicate_count,
                metrics.freshness_score,
                metrics.overall_score
            ))
            conn.commit()


# =============================================================================
# DATA INGESTION BASE CLASS
# =============================================================================

class DataIngester(ABC):
    """Abstract base class for data ingesters."""
    
    def __init__(self, config: DataSourceConfig, db_manager: DatabaseManager):
        self.config = config
        self.db = db_manager
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'HousingAffordabilityETL/1.0',
            'Accept': 'application/json'
        })
        if config.api_key:
            self.session.headers.update({'Authorization': f'Bearer {config.api_key}'})
    
    @abstractmethod
    def fetch_data(self, **kwargs) -> pd.DataFrame:
        """Fetch raw data from source. Must be implemented by subclasses."""
        pass
    
    @abstractmethod
    def parse_data(self, raw_data: Any) -> List[DataRecord]:
        """Parse raw data into standardized records."""
        pass
    
    def ingest(self, **kwargs) -> Tuple[List[DataRecord], AuditLogEntry]:
        """Main ingestion workflow with retry logic."""
        start_time = datetime.now()
        log_id = hashlib.md5(f"{self.config.source_type.value}:{start_time}".encode()).hexdigest()[:12]
        
        records = []
        errors = []
        transformations = []
        
        for attempt in range(self.config.retry_attempts):
            try:
                logger.info(f"[{self.config.source_type.value}] Ingestion attempt {attempt + 1}/{self.config.retry_attempts}")
                
                # Fetch data
                raw_data = self.fetch_data(**kwargs)
                
                # Parse into records
                records = self.parse_data(raw_data)
                
                # Apply transformations
                records, trans_types = self._apply_transformations(records)
                transformations = trans_types
                
                # Store in database
                success, failed = self.db.insert_records(records)
                
                execution_time = (datetime.now() - start_time).total_seconds() * 1000
                
                audit_entry = AuditLogEntry(
                    log_id=log_id,
                    timestamp=start_time,
                    operation='ingest',
                    source_type=self.config.source_type,
                    records_processed=len(records),
                    records_success=success,
                    records_failed=failed,
                    transformation_types=transformations,
                    error_messages=errors,
                    execution_time_ms=execution_time,
                    data_fingerprint=self._compute_fingerprint(records)
                )
                
                self.db.log_audit_entry(audit_entry)
                
                logger.info(f"[{self.config.source_type.value}] Ingested {success} records successfully")
                return records, audit_entry
                
            except Exception as e:
                errors.append(str(e))
                logger.error(f"[{self.config.source_type.value}] Attempt {attempt + 1} failed: {e}")
                if attempt < self.config.retry_attempts - 1:
                    import time
                    time.sleep(self.config.retry_delay * (attempt + 1))
                else:
                    execution_time = (datetime.now() - start_time).total_seconds() * 1000
                    audit_entry = AuditLogEntry(
                        log_id=log_id,
                        timestamp=start_time,
                        operation='ingest_failed',
                        source_type=self.config.source_type,
                        records_processed=0,
                        records_success=0,
                        records_failed=0,
                        transformation_types=[],
                        error_messages=errors,
                        execution_time_ms=execution_time,
                        data_fingerprint=""
                    )
                    self.db.log_audit_entry(audit_entry)
                    raise
        
        return [], audit_entry
    
    def _apply_transformations(self, records: List[DataRecord]) -> Tuple[List[DataRecord], List[TransformationType]]:
        """Apply standard transformations to records."""
        transformations = []
        
        # Standardization
        records = DataTransformer.standardize_records(records)
        transformations.append(TransformationType.STANDARDIZATION)
        
        # Currency normalization
        records = DataTransformer.normalize_currency(records)
        transformations.append(TransformationType.NORMALIZATION)
        
        # Outlier detection
        records = DataTransformer.detect_outliers(records)
        transformations.append(TransformationType.OUTLIER_DETECTION)
        
        # Missing data handling
        records = DataTransformer.handle_missing_data(records)
        transformations.append(TransformationType.IMPUTATION)
        
        return records, transformations
    
    def _compute_fingerprint(self, records: List[DataRecord]) -> str:
        """Compute fingerprint for data integrity."""
        if not records:
            return ""
        data_str = "".join([r.raw_data_hash for r in records[:100]])
        return hashlib.sha256(data_str.encode()).hexdigest()[:16]


# =============================================================================
# SPECIFIC DATA INGESTERS
# =============================================================================

class BLSDataIngester(DataIngester):
    """Bureau of Labor Statistics data ingester."""
    
    def __init__(self, db_manager: DatabaseManager, api_key: Optional[str] = None):
        config = DataSourceConfig(
            source_type=DataSourceType.BLS,
            base_url="https://api.bls.gov/publicAPI/v2/timeseries/data/",
            api_key=api_key,
            rate_limit=25,  # BLS has strict rate limits
            timeout=60,
            retry_attempts=5,
            retry_delay=10
        )
        super().__init__(config, db_manager)
    
    def fetch_data(self, series_ids: List[str] = None, 
                   start_year: int = None, 
                   end_year: int = None,
                   **kwargs) -> pd.DataFrame:
        """
        Fetch BLS data for specified series.
        
        Args:
            series_ids: BLS series identifiers (e.g., ['CUUS0000SA0'] for CPI)
            start_year: Start year for data
            end_year: End year for data
        
        Returns:
            DataFrame with BLS data
        """
        if series_ids is None:
            # Default series: CPI, Wage data for major metros
            series_ids = [
                'CUUS0000SA0',      # National CPI
                'LAUMT063100000000003',  # LA Area Unemployment
                'LAUMT063656200000003',  # SF Area Unemployment
                'LAUMT063678000000003',  # SD Area Unemployment
            ]
        
        if start_year is None:
            start_year = datetime.now().year - 5
        if end_year is None:
            end_year = datetime.now().year
        
        all_data = []
        
        # BLS API has limit of 50 series per request
        for i in range(0, len(series_ids), 50):
            batch = series_ids[i:i+50]
            
            payload = {
                'seriesid': batch,
                'startyear': str(start_year),
                'endyear': str(end_year),
                'registrationkey': self.config.api_key
            }
            
            response = self.session.post(
                self.config.base_url,
                json=payload,
                timeout=self.config.timeout
            )
            response.raise_for_status()
            
            data = response.json()
            
            for series in data.get('Results', {}).get('series', []):
                series_id = series['seriesID']
                for item in series.get('data', []):
                    all_data.append({
                        'series_id': series_id,
                        'year': int(item['year']),
                        'period': item['period'],
                        'period_name': item['periodName'],
                        'value': float(item['value']),
                        'footnotes': item.get('footnotes', [])
                    })
            
            # Rate limiting
            import time
            time.sleep(2.5)  # BLS allows ~25 requests per minute
        
        return pd.DataFrame(all_data)
    
    def parse_data(self, raw_data: pd.DataFrame) -> List[DataRecord]:
        """Parse BLS data into standardized records."""
        records = []
        
        # Map series IDs to metrics and geographies
        series_mapping = {
            'CUUS0000SA0': ('national_cpi', 'US'),
            'LAUMT063100000000003': ('unemployment_rate', '06-31000'),  # LA MSA
            'LAUMT063656200000000003': ('unemployment_rate', '06-36562'),  # Riverside MSA
            'LAUMT063678000000000003': ('unemployment_rate', '06-36780'),  # Oxnard MSA
        }
        
        for _, row in raw_data.iterrows():
            series_id = row['series_id']
            if series_id not in series_mapping:
                continue
            
            metric_type, geography = series_mapping[series_id]
            
            record = DataRecord(
                record_id=f"bls_{series_id}_{row['year']}_{row['period']}",
                source_type=DataSourceType.BLS,
                source_priority=DataPriority.FEDERAL,
                geography=geography,
                metric_type=metric_type,
                value=row['value'],
                currency_year=row['year'],
                timestamp=datetime.now(),
                confidence_score=0.95,  # High confidence for BLS
                quality_flag=DataQuality.EXCELLENT,
                metadata={
                    'period': row['period'],
                    'period_name': row['period_name'],
                    'footnotes': row['footnotes']
                }
            )
            records.append(record)
        
        return records


class ZillowDataIngester(DataIngester):
    """Zillow real estate data ingester."""
    
    def __init__(self, db_manager: DatabaseManager, api_key: Optional[str] = None):
        config = DataSourceConfig(
            source_type=DataSourceType.ZILLOW,
            base_url="https://api.zillow.com/v2/",
            api_key=api_key,
            rate_limit=100,
            timeout=30,
            retry_attempts=3,
            retry_delay=5
        )
        super().__init__(config, db_manager)
    
    def fetch_data(self, region_type: str = 'zip',
                   metrics: List[str] = None,
                   **kwargs) -> pd.DataFrame:
        """
        Fetch Zillow market data.
        
        For production, this would use the Zillow API.
        For demonstration, we'll simulate the structure.
        """
        if metrics is None:
            metrics = ['zhvi', 'zri', 'median_sale_price']
        
        # In production, this would make actual API calls
        # For demo, return empty DataFrame with expected structure
        logger.info(f"[Zillow] Fetching data for regions: {region_type}, metrics: {metrics}")
        
        # Simulated data structure
        data = {
            'region_id': [],
            'region_type': [],
            'metric': [],
            'value': [],
            'date': [],
            'currency_year': []
        }
        
        return pd.DataFrame(data)
    
    def parse_data(self, raw_data: pd.DataFrame) -> List[DataRecord]:
        """Parse Zillow data into standardized records."""
        records = []
        
        for _, row in raw_data.iterrows():
            record = DataRecord(
                record_id=f"zillow_{row['region_id']}_{row['metric']}_{row['date']}",
                source_type=DataSourceType.ZILLOW,
                source_priority=DataPriority.PRIVATE,
                geography=str(row['region_id']),
                metric_type=row['metric'],
                value=float(row['value']),
                currency_year=row['currency_year'],
                timestamp=datetime.now(),
                confidence_score=0.85,
                quality_flag=DataQuality.GOOD,
                metadata={'region_type': row['region_type']}
            )
            records.append(record)
        
        return records


class HUDDataIngester(DataIngester):
    """HUD Fair Market Rent data ingester."""
    
    def __init__(self, db_manager: DatabaseManager):
        config = DataSourceConfig(
            source_type=DataSourceType.HUD,
            base_url="https://www.huduser.gov/portal/datasets/fmr.html",
            api_key=None,
            rate_limit=10,
            timeout=60,
            retry_attempts=3,
            retry_delay=5
        )
        super().__init__(config, db_manager)
    
    def fetch_data(self, year: int = None, state_code: str = None, **kwargs) -> pd.DataFrame:
        """
        Fetch HUD Fair Market Rent data.
        
        HUD provides FMR data as downloadable files.
        """
        if year is None:
            year = datetime.now().year
        
        # HUD FMR data URL pattern
        fmr_url = f"https://www.huduser.gov/portal/datasets/fmr/fmr{year}/fmr_{year}_county.zip"
        
        try:
            response = self.session.get(fmr_url, timeout=self.config.timeout)
            response.raise_for_status()
            
            # Process ZIP file
            from io import BytesIO
            import zipfile
            
            with zipfile.ZipFile(BytesIO(response.content)) as z:
                # Find the main data file
                csv_files = [f for f in z.namelist() if f.endswith('.csv')]
                if csv_files:
                    with z.open(csv_files[0]) as f:
                        df = pd.read_csv(f, encoding='latin-1')
                        return df
        
        except Exception as e:
            logger.error(f"[HUD] Failed to fetch FMR data: {e}")
            # Return empty DataFrame with expected columns
            return pd.DataFrame(columns=['fips', 'county_name', 'state', 'fmr_0br', 'fmr_1br', 
                                         'fmr_2br', 'fmr_3br', 'fmr_4br', 'year'])
    
    def parse_data(self, raw_data: pd.DataFrame) -> List[DataRecord]:
        """Parse HUD FMR data into standardized records."""
        records = []
        
        bedroom_map = {
            'fmr_0br': 'fmr_studio',
            'fmr_1br': 'fmr_1bedroom',
            'fmr_2br': 'fmr_2bedroom',
            'fmr_3br': 'fmr_3bedroom',
            'fmr_4br': 'fmr_4bedroom'
        }
        
        for _, row in raw_data.iterrows():
            fips = str(row.get('fips', '')).zfill(5)
            year = int(row.get('year', datetime.now().year))
            
            for fmr_col, metric_name in bedroom_map.items():
                if fmr_col in row and pd.notna(row[fmr_col]):
                    record = DataRecord(
                        record_id=f"hud_{fips}_{metric_name}_{year}",
                        source_type=DataSourceType.HUD,
                        source_priority=DataPriority.FEDERAL,
                        geography=fips,
                        metric_type=metric_name,
                        value=float(row[fmr_col]),
                        currency_year=year,
                        timestamp=datetime.now(),
                        confidence_score=0.98,  # Very high for HUD
                        quality_flag=DataQuality.EXCELLENT,
                        metadata={
                            'county_name': row.get('county_name', ''),
                            'state': row.get('state', '')
                        }
                    )
                    records.append(record)
        
        return records


class InsuranceDataIngester(DataIngester):
    """Insurance rate data ingester."""
    
    def __init__(self, db_manager: DatabaseManager, api_key: Optional[str] = None):
        config = DataSourceConfig(
            source_type=DataSourceType.INSURANCE,
            base_url="https://api.insurance-rates.example.com/v1/",
            api_key=api_key,
            rate_limit=50,
            timeout=30,
            retry_attempts=3,
            retry_delay=5
        )
        super().__init__(config, db_manager)
    
    def fetch_data(self, zip_codes: List[str] = None, 
                   insurance_type: str = 'homeowners',
                   **kwargs) -> pd.DataFrame:
        """Fetch insurance rate data."""
        # Placeholder for insurance API integration
        logger.info(f"[Insurance] Fetching {insurance_type} rates")
        return pd.DataFrame()
    
    def parse_data(self, raw_data: pd.DataFrame) -> List[DataRecord]:
        """Parse insurance data into standardized records."""
        records = []
        # Implementation depends on actual API response format
        return records


class HistoricalDataIngester(DataIngester):
    """Historical data batch import ingester."""
    
    def __init__(self, db_manager: DatabaseManager):
        config = DataSourceConfig(
            source_type=DataSourceType.HISTORICAL,
            base_url="file://local",
            api_key=None,
            rate_limit=1000,
            timeout=300,
            retry_attempts=2,
            retry_delay=1
        )
        super().__init__(config, db_manager)
    
    def fetch_data(self, file_path: str = None, 
                   file_format: str = 'csv',
                   **kwargs) -> pd.DataFrame:
        """Load historical data from file."""
        if file_path is None:
            raise ValueError("file_path is required for historical data import")
        
        if file_format == 'csv':
            return pd.read_csv(file_path)
        elif file_format == 'json':
            return pd.read_json(file_path)
        elif file_format == 'parquet':
            return pd.read_parquet(file_path)
        else:
            raise ValueError(f"Unsupported file format: {file_format}")
    
    def parse_data(self, raw_data: pd.DataFrame) -> List[DataRecord]:
        """Parse historical data into standardized records."""
        records = []
        
        # Expected columns for historical data
        required_cols = ['geography', 'metric_type', 'value', 'year']
        
        for _, row in raw_data.iterrows():
            record = DataRecord(
                record_id=f"hist_{row['geography']}_{row['metric_type']}_{row['year']}",
                source_type=DataSourceType.HISTORICAL,
                source_priority=DataPriority.STATE,
                geography=str(row['geography']),
                metric_type=str(row['metric_type']),
                value=float(row['value']),
                currency_year=int(row['year']),
                timestamp=datetime.now(),
                confidence_score=0.80,
                quality_flag=DataQuality.FAIR,
                metadata={'source_file': 'historical_import'}
            )
            records.append(record)
        
        return records


# =============================================================================
# DATA TRANSFORMER
# =============================================================================

class DataTransformer:
    """Handles all data transformation operations."""
    
    @staticmethod
    def standardize_records(records: List[DataRecord]) -> List[DataRecord]:
        """
        Standardize record formats.
        
        - Normalize geography codes (FIPS, ZIP)
        - Standardize metric type names
        - Validate data types
        """
        standardized = []
        
        for record in records:
            # Standardize geography (ensure 5-digit FIPS or 5-digit ZIP)
            geo = record.geography.strip().zfill(5)
            
            # Standardize metric type names
            metric = record.metric_type.lower().replace(' ', '_')
            
            # Create standardized record
            std_record = DataRecord(
                record_id=record.record_id,
                source_type=record.source_type,
                source_priority=record.source_priority,
                geography=geo,
                metric_type=metric,
                value=float(record.value),
                currency_year=int(record.currency_year),
                timestamp=record.timestamp,
                confidence_score=record.confidence_score,
                quality_flag=record.quality_flag,
                metadata=record.metadata,
                raw_data_hash=record.raw_data_hash
            )
            standardized.append(std_record)
        
        return standardized
    
    @staticmethod
    def normalize_currency(records: List[DataRecord], 
                          target_year: int = 2025) -> List[DataRecord]:
        """
        Normalize all currency values to target year (2025) USD.
        
        Uses CPI data for inflation adjustment.
        """
        normalized = []
        
        for record in records:
            year = record.currency_year
            if year < 2015 or year > 2025:
                # Flag records with out-of-range years
                record.quality_flag = DataQuality.POOR
                normalized.append(record)
                continue
            
            # Get CPI values
            source_cpi = CPI_DATA.get(year, 100)
            target_cpi = CPI_DATA.get(target_year, 100)
            
            # Calculate inflation-adjusted value
            adjusted_value = record.value * (target_cpi / source_cpi)
            
            record.normalized_value_2025 = round(adjusted_value, 2)
            normalized.append(record)
        
        return normalized
    
    @staticmethod
    def detect_outliers(records: List[DataRecord],
                       method: str = 'iqr',
                       threshold: float = 3.0) -> List[DataRecord]:
        """
        Detect and flag outliers in the dataset.
        
        Methods:
            - iqr: Interquartile range method
            - zscore: Z-score method
            - mad: Median Absolute Deviation
        """
        if not records:
            return records
        
        # Group by metric type for outlier detection
        metric_groups = {}
        for record in records:
            metric = record.metric_type
            if metric not in metric_groups:
                metric_groups[metric] = []
            metric_groups[metric].append(record)
        
        for metric, group in metric_groups.items():
            values = [r.value for r in group]
            
            if len(values) < 10:
                # Not enough data for reliable outlier detection
                continue
            
            if method == 'iqr':
                q1 = np.percentile(values, 25)
                q3 = np.percentile(values, 75)
                iqr = q3 - q1
                lower_bound = q1 - 1.5 * iqr
                upper_bound = q3 + 1.5 * iqr
                
                for record in group:
                    if record.value < lower_bound or record.value > upper_bound:
                        record.quality_flag = DataQuality.POOR
                        record.metadata['outlier'] = True
                        record.metadata['outlier_bounds'] = (lower_bound, upper_bound)
            
            elif method == 'zscore':
                mean = np.mean(values)
                std = np.std(values)
                
                for record in group:
                    zscore = abs((record.value - mean) / std) if std > 0 else 0
                    if zscore > threshold:
                        record.quality_flag = DataQuality.POOR
                        record.metadata['outlier'] = True
                        record.metadata['zscore'] = zscore
        
        return records
    
    @staticmethod
    def handle_missing_data(records: List[DataRecord],
                           strategy: str = 'forward_fill') -> List[DataRecord]:
        """
        Handle missing data in records.
        
        Strategies:
            - forward_fill: Use last known value
            - interpolation: Linear interpolation
            - mean_imputation: Use mean of similar records
            - flag_only: Just flag missing data
        """
        # Group by geography and metric for imputation
        geo_metric_groups = {}
        for record in records:
            key = (record.geography, record.metric_type)
            if key not in geo_metric_groups:
                geo_metric_groups[key] = []
            geo_metric_groups[key].append(record)
        
        for key, group in geo_metric_groups.items():
            # Sort by year
            group.sort(key=lambda r: r.currency_year)
            
            # Forward fill strategy
            if strategy == 'forward_fill':
                last_value = None
                for record in group:
                    if pd.isna(record.value) or record.value == 0:
                        if last_value is not None:
                            record.value = last_value
                            record.metadata['imputed'] = True
                            record.metadata['imputation_method'] = 'forward_fill'
                            record.confidence_score *= 0.9
                    else:
                        last_value = record.value
            
            elif strategy == 'mean_imputation':
                valid_values = [r.value for r in group if pd.notna(r.value) and r.value != 0]
                if valid_values:
                    mean_value = np.mean(valid_values)
                    for record in group:
                        if pd.isna(record.value) or record.value == 0:
                            record.value = mean_value
                            record.metadata['imputed'] = True
                            record.metadata['imputation_method'] = 'mean'
                            record.confidence_score *= 0.85
        
        return records
    
    @staticmethod
    def aggregate_by_geography(records: List[DataRecord],
                               target_geography: str = 'county') -> List[DataRecord]:
        """
        Aggregate records to target geography level.
        
        target_geography: 'state', 'county', 'msa'
        """
        # Group by target geography and metric
        agg_groups = {}
        
        for record in records:
            if target_geography == 'county':
                geo_key = record.geography[:5]  # First 5 digits = county FIPS
            elif target_geography == 'state':
                geo_key = record.geography[:2]  # First 2 digits = state FIPS
            else:
                geo_key = record.geography
            
            key = (geo_key, record.metric_type)
            if key not in agg_groups:
                agg_groups[key] = []
            agg_groups[key].append(record)
        
        aggregated = []
        for (geo, metric), group in agg_groups.items():
            # Weighted average by confidence score
            values = [r.value for r in group]
            weights = [r.confidence_score for r in group]
            
            if sum(weights) > 0:
                weighted_avg = sum(v * w for v, w in zip(values, weights)) / sum(weights)
            else:
                weighted_avg = np.mean(values)
            
            agg_record = DataRecord(
                record_id=f"agg_{geo}_{metric}_{datetime.now().strftime('%Y%m%d')}",
                source_type=DataSourceType.HISTORICAL,  # Aggregated source
                source_priority=DataPriority.STATE,
                geography=geo,
                metric_type=metric,
                value=round(weighted_avg, 2),
                currency_year=group[0].currency_year,
                timestamp=datetime.now(),
                confidence_score=np.mean(weights),
                quality_flag=DataQuality.GOOD,
                metadata={
                    'aggregated_from': len(group),
                    'aggregation_method': 'weighted_mean'
                }
            )
            aggregated.append(agg_record)
        
        return aggregated


# =============================================================================
# CONFLICT RESOLUTION
# =============================================================================

class ConflictResolver:
    """Handles data conflicts from multiple sources."""
    
    # Discrepancy threshold for manual review (30%)
    MANUAL_REVIEW_THRESHOLD = 0.30
    
    @staticmethod
    def resolve_conflicts(records: List[DataRecord]) -> Tuple[List[DataRecord], List[Dict]]:
        """
        Resolve conflicts between data sources.
        
        Priority order: Federal > State > Private > Crowdsourced
        
        Returns:
            Tuple of (resolved_records, conflicts_for_review)
        """
        # Group by geography and metric
        conflict_groups = {}
        for record in records:
            key = (record.geography, record.metric_type, record.currency_year)
            if key not in conflict_groups:
                conflict_groups[key] = []
            conflict_groups[key].append(record)
        
        resolved = []
        conflicts_for_review = []
        
        for key, group in conflict_groups.items():
            if len(group) == 1:
                resolved.append(group[0])
                continue
            
            # Sort by priority (lower number = higher priority)
            group.sort(key=lambda r: r.source_priority.value)
            
            # Get highest priority record
            best_record = group[0]
            
            # Check for significant discrepancies
            if len(group) > 1:
                values = [r.value for r in group]
                max_val = max(values)
                min_val = min(values)
                mean_val = np.mean(values)
                
                if mean_val > 0:
                    discrepancy = (max_val - min_val) / mean_val
                    
                    if discrepancy > ConflictResolver.MANUAL_REVIEW_THRESHOLD:
                        # Flag for manual review
                        conflict_info = {
                            'geography': key[0],
                            'metric_type': key[1],
                            'year': key[2],
                            'discrepancy': discrepancy,
                            'sources': [r.source_type.value for r in group],
                            'values': values,
                            'selected_source': best_record.source_type.value,
                            'selected_value': best_record.value,
                            'recommendation': 'manual_review'
                        }
                        conflicts_for_review.append(conflict_info)
                        
                        # Reduce confidence for high-discrepancy cases
                        best_record.confidence_score *= 0.8
                        best_record.metadata['conflict_discrepancy'] = discrepancy
            
            # Merge metadata from all sources
            for other_record in group[1:]:
                best_record.metadata[f"alt_{other_record.source_type.value}"] = {
                    'value': other_record.value,
                    'confidence': other_record.confidence_score
                }
            
            # Update record ID to reflect merged sources
            sources_hash = hashlib.md5(
                ''.join(sorted([r.source_type.value for r in group])).encode()
            ).hexdigest()[:8]
            best_record.record_id = f"merged_{key[0]}_{key[1]}_{key[2]}_{sources_hash}"
            
            resolved.append(best_record)
        
        return resolved, conflicts_for_review
    
    @staticmethod
    def compute_confidence_score(record: DataRecord,
                                 source_reliability: Dict[DataSourceType, float] = None) -> float:
        """
        Compute confidence score for a record.
        
        Factors:
            - Source reliability
            - Data freshness
            - Quality flags
            - Outlier status
        """
        if source_reliability is None:
            source_reliability = {
                DataSourceType.BLS: 0.95,
                DataSourceType.HUD: 0.98,
                DataSourceType.CENSUS: 0.97,
                DataSourceType.ZILLOW: 0.85,
                DataSourceType.INSURANCE: 0.80,
                DataSourceType.HISTORICAL: 0.75
            }
        
        base_score = source_reliability.get(record.source_type, 0.7)
        
        # Adjust for quality
        quality_multiplier = record.quality_flag.value / 5.0
        
        # Adjust for freshness (data within 1 year = full score)
        data_age = (datetime.now() - record.timestamp).days / 365.25
        freshness_multiplier = max(0.5, 1 - (data_age * 0.1))
        
        # Adjust for outliers
        outlier_multiplier = 0.7 if record.metadata.get('outlier') else 1.0
        
        final_score = base_score * quality_multiplier * freshness_multiplier * outlier_multiplier
        
        return round(min(final_score, 1.0), 3)


# =============================================================================
# QUALITY ASSESSMENT
# =============================================================================

class QualityAssessor:
    """Assesses data quality metrics."""
    
    @staticmethod
    def assess_quality(records: List[DataRecord],
                      source_type: DataSourceType) -> QualityMetrics:
        """
        Compute quality metrics for a dataset.
        """
        total = len(records)
        
        # Completeness
        complete = sum(1 for r in records if pd.notna(r.value) and r.value != 0)
        
        # Missing values by metric
        missing_by_metric = {}
        for record in records:
            metric = record.metric_type
            if metric not in missing_by_metric:
                missing_by_metric[metric] = 0
            if pd.isna(record.value) or record.value == 0:
                missing_by_metric[metric] += 1
        
        # Outliers
        outliers = sum(1 for r in records if r.metadata.get('outlier'))
        
        # Duplicates (by record_id)
        seen_ids = set()
        duplicates = 0
        for record in records:
            if record.record_id in seen_ids:
                duplicates += 1
            seen_ids.add(record.record_id)
        
        # Value ranges by metric
        ranges = {}
        for record in records:
            metric = record.metric_type
            if metric not in ranges:
                ranges[metric] = (float('inf'), float('-inf'))
            current_min, current_max = ranges[metric]
            if pd.notna(record.value):
                ranges[metric] = (
                    min(current_min, record.value),
                    max(current_max, record.value)
                )
        
        # Freshness score (average data age)
        if records:
            avg_age_days = sum(
                (datetime.now() - r.timestamp).days for r in records
            ) / len(records)
            freshness = max(0, 1 - (avg_age_days / 365))
        else:
            freshness = 0
        
        # Overall score (0-5)
        completeness_rate = complete / max(total, 1)
        outlier_rate = outliers / max(total, 1)
        duplicate_rate = duplicates / max(total, 1)
        
        overall = (
            5 * completeness_rate *
            (1 - outlier_rate) *
            (1 - duplicate_rate) *
            freshness
        )
        
        return QualityMetrics(
            total_records=total,
            complete_records=complete,
            missing_value_count=missing_by_metric,
            outlier_count=outliers,
            duplicate_count=duplicates,
            value_ranges=ranges,
            freshness_score=round(freshness, 3),
            overall_score=round(overall, 2)
        )


# =============================================================================
# PIPELINE ORCHESTRATOR
# =============================================================================

class PipelineOrchestrator:
    """Orchestrates the complete ETL pipeline."""
    
    def __init__(self, db_manager: DatabaseManager):
        self.db = db_manager
        self.ingesters = {}
        self.conflict_resolver = ConflictResolver()
        self.quality_assessor = QualityAssessor()
    
    def register_ingester(self, ingester: DataIngester):
        """Register a data ingester."""
        self.ingesters[ingester.config.source_type] = ingester
    
    def run_pipeline(self, 
                     source_types: List[DataSourceType] = None,
                     **kwargs) -> Dict:
        """
        Run the complete ETL pipeline.
        
        Args:
            source_types: List of sources to ingest (None = all)
            **kwargs: Additional parameters for ingesters
        
        Returns:
            Pipeline execution summary
        """
        start_time = datetime.now()
        
        if source_types is None:
            source_types = list(self.ingesters.keys())
        
        all_records = []
        audit_entries = []
        
        # Phase 1: Ingest data from all sources
        logger.info("=" * 60)
        logger.info("PHASE 1: DATA INGESTION")
        logger.info("=" * 60)
        
        for source_type in source_types:
            if source_type not in self.ingesters:
                logger.warning(f"No ingester registered for {source_type.value}")
                continue
            
            try:
                ingester = self.ingesters[source_type]
                records, audit = ingester.ingest(**kwargs)
                all_records.extend(records)
                audit_entries.append(audit)
                
                # Log quality metrics
                quality = self.quality_assessor.assess_quality(records, source_type)
                self.db.log_quality_metrics(source_type, quality)
                
            except Exception as e:
                logger.error(f"Failed to ingest from {source_type.value}: {e}")
        
        # Phase 2: Conflict Resolution
        logger.info("=" * 60)
        logger.info("PHASE 2: CONFLICT RESOLUTION")
        logger.info("=" * 60)
        
        resolved_records, conflicts = self.conflict_resolver.resolve_conflicts(all_records)
        
        if conflicts:
            logger.warning(f"Found {len(conflicts)} conflicts requiring review")
            # Store conflicts for manual review
            conflicts_path = "/mnt/okcomputer/output/conflicts_for_review.json"
            with open(conflicts_path, 'w') as f:
                json.dump(conflicts, f, indent=2)
        
        # Phase 3: Final Quality Assessment
        logger.info("=" * 60)
        logger.info("PHASE 3: QUALITY ASSESSMENT")
        logger.info("=" * 60)
        
        final_quality = self.quality_assessor.assess_quality(
            resolved_records, 
            DataSourceType.HISTORICAL  # Use as aggregate
        )
        
        # Store final resolved records
        success, failed = self.db.insert_records(resolved_records)
        
        execution_time = (datetime.now() - start_time).total_seconds()
        
        # Generate summary
        summary = {
            'execution_timestamp': start_time.isoformat(),
            'execution_time_seconds': round(execution_time, 2),
            'sources_processed': [s.value for s in source_types],
            'total_records_ingested': len(all_records),
            'total_records_resolved': len(resolved_records),
            'conflicts_found': len(conflicts),
            'records_stored_success': success,
            'records_stored_failed': failed,
            'quality_score': final_quality.overall_score,
            'freshness_score': final_quality.freshness_score,
            'audit_entries': [a.to_dict() for a in audit_entries],
            'conflicts_file': conflicts_path if conflicts else None
        }
        
        # Store summary
        summary_path = "/mnt/okcomputer/output/pipeline_summary.json"
        with open(summary_path, 'w') as f:
            json.dump(summary, f, indent=2)
        
        logger.info("=" * 60)
        logger.info("PIPELINE COMPLETE")
        logger.info("=" * 60)
        logger.info(f"Total records: {len(resolved_records)}")
        logger.info(f"Quality score: {final_quality.overall_score}/5")
        logger.info(f"Execution time: {execution_time:.2f}s")
        
        return summary


# =============================================================================
# AIRFLOW DAG DEFINITION (for reference)
# =============================================================================

AIRFLOW_DAG_TEMPLATE = '''
"Airflow DAG for Housing ETL Pipeline"
"Generated by: Beta-14 ETL Pipeline Engineer"

from airflow import DAG
from airflow.operators.python import PythonOperator
from airflow.operators.bash import BashOperator
from airflow.utils.dates import days_ago
from datetime import timedelta

# Default arguments for all tasks
default_args = {
    'owner': 'housing_etl',
    'depends_on_past': False,
    'email': ['data-team@example.com'],
    'email_on_failure': True,
    'email_on_retry': False,
    'retries': 3,
    'retry_delay': timedelta(minutes=5),
}

# DAG Definitions

# Daily DAG - BLS data updates
daily_dag = DAG(
    'housing_etl_daily',
    default_args=default_args,
    description='Daily ETL for BLS and time-sensitive data',
    schedule_interval='0 6 * * *',  # 6 AM daily
    start_date=days_ago(1),
    catchup=False,
    tags=['housing', 'etl', 'daily'],
)

def ingest_bls_task():
    """Task to ingest BLS data."""
    from beta14_etl_pipeline import DatabaseManager, BLSDataIngester, PipelineOrchestrator
    
    db = DatabaseManager()
    orchestrator = PipelineOrchestrator(db)
    orchestrator.register_ingester(BLSDataIngester(db))
    
    return orchestrator.run_pipeline()

daily_bls = PythonOperator(
    task_id='ingest_bls_data',
    python_callable=ingest_bls_task,
    dag=daily_dag,
)

# Weekly DAG - Zillow and market data
weekly_dag = DAG(
    'housing_etl_weekly',
    default_args=default_args,
    description='Weekly ETL for Zillow and market data',
    schedule_interval='0 7 * * 1',  # 7 AM Mondays
    start_date=days_ago(7),
    catchup=False,
    tags=['housing', 'etl', 'weekly'],
)

def ingest_zillow_task():
    """Task to ingest Zillow data."""
    from beta14_etl_pipeline import DatabaseManager, ZillowDataIngester, PipelineOrchestrator
    
    db = DatabaseManager()
    orchestrator = PipelineOrchestrator(db)
    orchestrator.register_ingester(ZillowDataIngester(db))
    
    return orchestrator.run_pipeline()

weekly_zillow = PythonOperator(
    task_id='ingest_zillow_data',
    python_callable=ingest_zillow_task,
    dag=weekly_dag,
)

# Monthly DAG - HUD FMR updates
monthly_dag = DAG(
    'housing_etl_monthly',
    default_args=default_args,
    description='Monthly ETL for HUD FMR data',
    schedule_interval='0 8 1 * *',  # 8 AM first of month
    start_date=days_ago(30),
    catchup=False,
    tags=['housing', 'etl', 'monthly'],
)

def ingest_hud_task():
    """Task to ingest HUD FMR data."""
    from beta14_etl_pipeline import DatabaseManager, HUDDataIngester, PipelineOrchestrator
    
    db = DatabaseManager()
    orchestrator = PipelineOrchestrator(db)
    orchestrator.register_ingester(HUDDataIngester(db))
    
    return orchestrator.run_pipeline()

monthly_hud = PythonOperator(
    task_id='ingest_hud_data',
    python_callable=ingest_hud_task,
    dag=monthly_dag,
)

# Quarterly DAG - Full pipeline with conflict resolution
quarterly_dag = DAG(
    'housing_etl_quarterly',
    default_args=default_args,
    description='Quarterly full ETL with conflict resolution',
    schedule_interval='0 9 1 1,4,7,10 *',  # First of quarter
    start_date=days_ago(90),
    catchup=False,
    tags=['housing', 'etl', 'quarterly'],
)

def run_full_pipeline_task():
    """Task to run complete ETL pipeline."""
    from beta14_etl_pipeline import (
        DatabaseManager, BLSDataIngester, ZillowDataIngester,
        HUDDataIngester, InsuranceDataIngester, PipelineOrchestrator,
        DataSourceType
    )
    
    db = DatabaseManager()
    orchestrator = PipelineOrchestrator(db)
    
    # Register all ingesters
    orchestrator.register_ingester(BLSDataIngester(db))
    orchestrator.register_ingester(ZillowDataIngester(db))
    orchestrator.register_ingester(HUDDataIngester(db))
    orchestrator.register_ingester(InsuranceDataIngester(db))
    
    # Run full pipeline
    return orchestrator.run_pipeline()

quarterly_full = PythonOperator(
    task_id='run_full_pipeline',
    python_callable=run_full_pipeline_task,
    dag=quarterly_dag,
)

# Data quality monitoring DAG
quality_dag = DAG(
    'housing_data_quality_monitor',
    default_args=default_args,
    description='Monitor data quality and freshness',
    schedule_interval='0 */6 * * *',  # Every 6 hours
    start_date=days_ago(1),
    catchup=False,
    tags=['housing', 'quality', 'monitoring'],
)

def check_data_freshness_task():
    """Check data freshness and alert if stale."""
    from beta14_etl_pipeline import DatabaseManager
    import json
    
    db = DatabaseManager()
    
    with db.get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
SELECT source_type, MAX(timestamp) as last_update, COUNT(*) as record_count
FROM housing_data
GROUP BY source_type
""")
        
        freshness_report = []
        for row in cursor.fetchall():
            source, last_update, count = row
            last_update_dt = datetime.fromisoformat(last_update)
            hours_since_update = (datetime.now() - last_update_dt).total_seconds() / 3600
            
            freshness_report.append({
                'source': source,
                'last_update': last_update,
                'hours_since_update': hours_since_update,
                'record_count': count,
                'status': 'fresh' if hours_since_update < 48 else 'stale'
            })
    
    # Save report
    with open('/mnt/okcomputer/output/freshness_report.json', 'w') as f:
        json.dump(freshness_report, f, indent=2)
    
    return freshness_report

quality_check = PythonOperator(
    task_id='check_data_freshness',
    python_callable=check_data_freshness_task,
    dag=quality_dag,
)
'''


def generate_airflow_dag_file(output_path: str = "/mnt/okcomputer/output/housing_etl_dag.py"):
    """Generate the Airflow DAG file."""
    with open(output_path, 'w') as f:
        f.write(AIRFLOW_DAG_TEMPLATE)
    logger.info(f"Airflow DAG written to {output_path}")


# =============================================================================
# MAIN EXECUTION
# =============================================================================

if __name__ == "__main__":
    # Generate Airflow DAG
    generate_airflow_dag_file()
    
    # Demonstrate pipeline functionality
    print("=" * 70)
    print("HOUSING AFFORDABILITY ETL PIPELINE")
    print("Agent: Beta-14 (ETL Pipeline Engineer)")
    print("=" * 70)
    print("\nPipeline Components:")
    print("  - Data Ingestion: BLS, Zillow, HUD, Insurance, Historical")
    print("  - Transformation: Standardization, Normalization, Outlier Detection")
    print("  - Conflict Resolution: Priority-based merging (Federal > State > Private)")
    print("  - Quality Assessment: Completeness, Freshness, Outlier metrics")
    print("  - Audit Logging: Full data lineage tracking")
    print("\nSchedule:")
    print("  - Daily: BLS data updates")
    print("  - Weekly: Zillow market data")
    print("  - Monthly: HUD FMR updates")
    print("  - Quarterly: Full pipeline with conflict resolution")
    print("=" * 70)
