"""
Pydantic Models for API
Agent Zeta-33 Integration Layer

Data models aligned with the unified TypeScript types.
"""

from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any, Literal
from datetime import datetime

# ============================================================================
# BASE MODELS
# ============================================================================

class ApiMeta(BaseModel):
    request_id: str
    timestamp: str

class ApiPagination(BaseModel):
    limit: int
    cursor: Optional[str] = None
    has_more: bool
    total_count: int

class ApiResponse(BaseModel):
    data: Any
    pagination: Optional[ApiPagination] = None
    meta: ApiMeta

# ============================================================================
# STATE MODELS
# ============================================================================

class StateBasic(BaseModel):
    id: str = Field(..., description="State FIPS code or abbreviation")
    name: str
    region: str
    population: int
    cost_index: Optional[float] = None
    median_income: Optional[int] = None
    quality_of_life_score: Optional[float] = None
    political_leaning: Optional[str] = None
    cluster_id: Optional[str] = None

class HousingIndicators(BaseModel):
    median_home_price: float
    median_rent: float
    price_to_income_ratio: float
    affordability_index: float

class TaxIndicators(BaseModel):
    state_tax_rate: float
    property_tax_rate: float
    sales_tax_rate: float
    overall_tax_burden: float

class HealthcareIndicators(BaseModel):
    healthcare_index: float
    uninsured_rate: float
    physicians_per_100k: int

class EducationIndicators(BaseModel):
    high_school_graduation_rate: float
    bachelors_degree_rate: float
    avg_test_scores: int

class StateIndicators(BaseModel):
    housing: HousingIndicators
    taxes: TaxIndicators
    healthcare: HealthcareIndicators
    education: EducationIndicators

class StateHistory(BaseModel):
    year: int
    cost_index: float
    median_income: int

class StateDetail(StateBasic):
    fips_code: Optional[str] = None
    division: Optional[str] = None
    population_density: Optional[float] = None
    median_age: Optional[float] = None
    cost_rank: Optional[int] = None
    income_rank: Optional[int] = None
    unemployment_rate: Optional[float] = None
    indicators: Optional[StateIndicators] = None
    history: Optional[List[StateHistory]] = None

# ============================================================================
# INDICATOR MODELS
# ============================================================================

class Indicator(BaseModel):
    id: str
    name: str
    category: str
    description: str
    unit: str
    source: str
    update_frequency: str
    min_value: float
    max_value: float
    national_average: float

class IndicatorRanking(BaseModel):
    rank: int
    state_id: str
    state_name: str
    value: float
    percentile: int
    change_1yr: Optional[float] = None

# ============================================================================
# CLUSTER MODELS
# ============================================================================

class ClusterCentroid(BaseModel):
    cost_index: float
    median_income: float
    quality_of_life: float

class Cluster(BaseModel):
    id: str
    name: str
    description: str
    member_count: int
    centroid: ClusterCentroid
    characteristics: List[str]
    states: Optional[List[str]] = None

class SimilarState(BaseModel):
    state_id: str
    state_name: str
    similarity_score: float
    distance: float
    common_factors: List[str]

# ============================================================================
# TIMELINE MODELS
# ============================================================================

class TrendDataPoint(BaseModel):
    period: str
    value: float
    change_pct: Optional[float] = None

class TrendSeries(BaseModel):
    state_id: str
    indicator_id: str
    data_points: List[TrendDataPoint]

class TimeRange(BaseModel):
    start: int
    end: int
    granularity: str

class TrendSummary(BaseModel):
    overall_change_pct: float
    cagr: float
    volatility: float
    trend: Literal["increasing", "decreasing", "stable"]

class TrendsResponse(BaseModel):
    states: List[StateBasic]
    indicators: List[Indicator]
    time_range: TimeRange
    series: List[TrendSeries]
    summary: TrendSummary

# ============================================================================
# FORECAST MODELS
# ============================================================================

class ForecastData(BaseModel):
    state: str
    year: int
    cost_index: float
    ci80_lower: float
    ci80_upper: float
    ci95_lower: float
    ci95_upper: float
    cpi_inflation: float
    wage_growth_pct: float
    housing_starts_index: float
    interest_rate: float
    population_change_pct: float

# ============================================================================
# ANOMALY MODELS
# ============================================================================

class AnomalyDetection(BaseModel):
    state: str
    state_code: str
    anomaly_type: str
    severity: str
    severity_score: float
    indicator: str
    current_value: float
    expected_value: float
    deviation_percent: float
    z_score: float
    time_period: str
    region_context: Dict[str, Any]
    neighbor_comparison: Dict[str, Any]
    explanation_hypothesis: str
    related_events: List[str]
    confidence: float
    detection_timestamp: str

# ============================================================================
# HEALTH MODEL
# ============================================================================

class HealthResponse(BaseModel):
    status: Literal["healthy", "degraded", "unhealthy"]
    version: str
    timestamp: str
    services: Dict[str, Literal["up", "down"]]
