"""
Service Layer
Agent Zeta-33 Integration Layer

Business logic for API endpoints.
"""

from typing import List, Optional, Dict, Any
import random

from .models import (
    StateBasic, StateDetail, StateIndicators, HousingIndicators, 
    TaxIndicators, HealthcareIndicators, EducationIndicators,
    Indicator, IndicatorRanking, Cluster, ClusterCentroid,
    SimilarState, TrendsResponse, TrendSeries, TrendDataPoint,
    TimeRange, TrendSummary, StateHistory
)

# ============================================================================
# MOCK DATA
# ============================================================================

STATES = [
    {"id": "CA", "name": "California", "region": "west", "population": 39538223},
    {"id": "TX", "name": "Texas", "region": "southwest", "population": 29145505},
    {"id": "FL", "name": "Florida", "region": "southeast", "population": 21538187},
    {"id": "NY", "name": "New York", "region": "northeast", "population": 20201249},
    {"id": "PA", "name": "Pennsylvania", "region": "northeast", "population": 13002700},
    {"id": "IL", "name": "Illinois", "region": "midwest", "population": 12812508},
    {"id": "OH", "name": "Ohio", "region": "midwest", "population": 11799448},
    {"id": "GA", "name": "Georgia", "region": "southeast", "population": 10711908},
    {"id": "NC", "name": "North Carolina", "region": "southeast", "population": 10439388},
    {"id": "MI", "name": "Michigan", "region": "midwest", "population": 10037261},
]

INDICATORS = [
    {"id": "cost_index", "name": "Cost of Living Index", "category": "cost", "unit": "index"},
    {"id": "median_income", "name": "Median Household Income", "category": "income", "unit": "USD"},
    {"id": "unemployment_rate", "name": "Unemployment Rate", "category": "employment", "unit": "%"},
    {"id": "housing_affordability", "name": "Housing Affordability", "category": "housing", "unit": "index"},
    {"id": "quality_of_life", "name": "Quality of Life", "category": "quality_of_life", "unit": "score"},
]

CLUSTERS = [
    {
        "id": "cluster_high_cost_coastal",
        "name": "High Cost Coastal States",
        "description": "States with high cost of living and coastal access",
        "member_count": 5,
        "centroid": {"cost_index": 145.0, "median_income": 82000, "quality_of_life": 7.9},
        "characteristics": ["High cost of living", "High median income", "Coastal location"],
        "states": ["CA", "NY", "MA", "WA", "NJ"]
    },
    {
        "id": "cluster_affordable_growth",
        "name": "Affordable Growth States",
        "description": "States with affordable living and strong economic growth",
        "member_count": 8,
        "centroid": {"cost_index": 92.0, "median_income": 65000, "quality_of_life": 7.1},
        "characteristics": ["Affordable housing", "Strong job growth", "Business friendly"],
        "states": ["TX", "FL", "TN", "NC", "AZ", "GA", "SC", "ID"]
    },
]

# ============================================================================
# STATE SERVICE
# ============================================================================

class StateService:
    async def list_states(
        self,
        limit: int = 20,
        cursor: Optional[str] = None,
        region: Optional[str] = None,
        min_population: Optional[int] = None,
        max_population: Optional[int] = None,
        political_leaning: Optional[str] = None,
        sort_by: str = "name",
        sort_order: str = "asc"
    ) -> List[StateBasic]:
        """List states with filtering."""
        states = []
        for s in STATES[:limit]:
            state = StateBasic(
                id=s["id"],
                name=s["name"],
                region=s["region"],
                population=s["population"],
                cost_index=random.uniform(85, 150),
                median_income=random.randint(45000, 95000),
                quality_of_life_score=random.uniform(6.5, 8.5),
                cluster_id=random.choice([c["id"] for c in CLUSTERS]) if random.random() > 0.3 else None
            )
            states.append(state)
        return states
    
    async def get_state(self, id: str, include_history: bool = False, years: int = 5) -> Optional[StateDetail]:
        """Get detailed state information."""
        state_data = next((s for s in STATES if s["id"] == id), None)
        if not state_data:
            return None
        
        history = None
        if include_history:
            history = [
                StateHistory(
                    year=2024 - i,
                    cost_index=random.uniform(130, 145),
                    median_income=random.randint(75000, 85000)
                )
                for i in range(years)
            ]
        
        return StateDetail(
            id=state_data["id"],
            name=state_data["name"],
            region=state_data["region"],
            population=state_data["population"],
            cost_index=random.uniform(85, 150),
            median_income=random.randint(45000, 95000),
            quality_of_life_score=random.uniform(6.5, 8.5),
            cost_rank=random.randint(1, 50),
            income_rank=random.randint(1, 50),
            unemployment_rate=random.uniform(2.5, 6.5),
            indicators=StateIndicators(
                housing=HousingIndicators(
                    median_home_price=random.uniform(250000, 800000),
                    median_rent=random.uniform(1000, 3000),
                    price_to_income_ratio=random.uniform(4, 10),
                    affordability_index=random.uniform(40, 80)
                ),
                taxes=TaxIndicators(
                    state_tax_rate=random.uniform(0, 10),
                    property_tax_rate=random.uniform(0.5, 2.5),
                    sales_tax_rate=random.uniform(0, 10),
                    overall_tax_burden=random.uniform(8, 15)
                ),
                healthcare=HealthcareIndicators(
                    healthcare_index=random.uniform(90, 115),
                    uninsured_rate=random.uniform(5, 15),
                    physicians_per_100k=random.randint(200, 400)
                ),
                education=EducationIndicators(
                    high_school_graduation_rate=random.uniform(80, 95),
                    bachelors_degree_rate=random.uniform(20, 45),
                    avg_test_scores=random.randint(1000, 1200)
                )
            ),
            history=history
        )
    
    async def compare_states(self, state_ids: List[str], indicators: str, normalize: bool) -> Dict[str, Any]:
        """Compare multiple states."""
        states = []
        for state_id in state_ids:
            state_data = next((s for s in STATES if s["id"] == state_id), None)
            if state_data:
                states.append({
                    "id": state_id,
                    "name": state_data["name"],
                    "scores": {
                        "cost_index": {
                            "value": random.uniform(85, 150),
                            "percentile": random.randint(20, 95),
                            "normalized": random.randint(20, 95)
                        },
                        "median_income": {
                            "value": random.randint(45000, 95000),
                            "percentile": random.randint(20, 95),
                            "normalized": random.randint(20, 95)
                        }
                    }
                })
        
        return {
            "states": states,
            "summary": {
                "best_value": state_ids[0] if state_ids else None,
                "highest_income": state_ids[0] if state_ids else None,
                "best_quality_of_life": state_ids[0] if state_ids else None,
                "most_affordable": state_ids[-1] if len(state_ids) > 1 else state_ids[0] if state_ids else None
            }
        }

# ============================================================================
# INDICATOR SERVICE
# ============================================================================

class IndicatorService:
    async def list_indicators(self, category: Optional[str], include_description: bool) -> List[Indicator]:
        """List all indicators."""
        indicators = []
        for i in INDICATORS:
            indicator = Indicator(
                id=i["id"],
                name=i["name"],
                category=i["category"],
                description=f"Comprehensive measure of {i['name'].lower()}" if include_description else "",
                unit=i["unit"],
                source="C2ER / Census Bureau",
                update_frequency="quarterly",
                min_value=random.uniform(50, 80),
                max_value=random.uniform(120, 180),
                national_average=100.0
            )
            indicators.append(indicator)
        return indicators
    
    async def get_rankings(
        self,
        indicator_type: str,
        limit: int,
        order: str,
        region: Optional[str],
        include_percentile: bool
    ) -> Dict[str, Any]:
        """Get indicator rankings."""
        indicator = next((i for i in INDICATORS if i["id"] == indicator_type), INDICATORS[0])
        
        rankings = []
        sorted_states = sorted(STATES[:limit], key=lambda s: s["population"], reverse=(order == "desc"))
        
        for i, state in enumerate(sorted_states):
            rankings.append(IndicatorRanking(
                rank=i + 1,
                state_id=state["id"],
                state_name=state["name"],
                value=random.uniform(85, 150),
                percentile=random.randint(1, 100) if include_percentile else 0,
                change_1yr=random.uniform(-5, 10)
            ))
        
        return {
            "indicator": Indicator(
                id=indicator["id"],
                name=indicator["name"],
                category=indicator["category"],
                description=f"Comprehensive measure of {indicator['name'].lower()}",
                unit=indicator["unit"],
                source="C2ER / Census Bureau",
                update_frequency="quarterly",
                min_value=random.uniform(50, 80),
                max_value=random.uniform(120, 180),
                national_average=100.0
            ),
            "rankings": rankings
        }

# ============================================================================
# CLUSTER SERVICE
# ============================================================================

class ClusterService:
    async def list_clusters(self, include_stats: bool, include_states: bool) -> List[Cluster]:
        """List all clusters."""
        clusters = []
        for c in CLUSTERS:
            cluster = Cluster(
                id=c["id"],
                name=c["name"],
                description=c["description"],
                member_count=c["member_count"],
                centroid=ClusterCentroid(**c["centroid"]),
                characteristics=c["characteristics"],
                states=c["states"] if include_states else None
            )
            clusters.append(cluster)
        return clusters
    
    async def get_similar_states(
        self,
        cluster_id: str,
        state_id: str,
        limit: int,
        include_distance: bool
    ) -> Dict[str, Any]:
        """Get similar states within a cluster."""
        cluster = next((c for c in CLUSTERS if c["id"] == cluster_id), CLUSTERS[0])
        state = next((s for s in STATES if s["id"] == state_id), STATES[0])
        
        similar_states = []
        for s in STATES[:limit]:
            if s["id"] != state_id:
                similar_states.append(SimilarState(
                    state_id=s["id"],
                    state_name=s["name"],
                    similarity_score=random.uniform(0.7, 0.95),
                    distance=random.uniform(0.05, 0.3) if include_distance else 0,
                    common_factors=["Similar cost structure", "Comparable demographics"]
                ))
        
        return {
            "reference_state": {"id": state_id, "name": state["name"]},
            "cluster": {"id": cluster["id"], "name": cluster["name"]},
            "similar_states": similar_states
        }

# ============================================================================
# TIMELINE SERVICE
# ============================================================================

class TimelineService:
    async def get_trends(
        self,
        states: List[str],
        indicators: List[str],
        start: int,
        end: int,
        granularity: str,
        aggregation: str
    ) -> TrendsResponse:
        """Get trend data."""
        state_objects = [StateBasic(
            id=s,
            name=next((st["name"] for st in STATES if st["id"] == s), s),
            region="west",
            population=random.randint(1000000, 40000000)
        ) for s in states]
        
        indicator_objects = [Indicator(
            id=i,
            name=next((ind["name"] for ind in INDICATORS if ind["id"] == i), i),
            category="cost",
            description=f"Measure of {i}",
            unit="index",
            source="C2ER",
            update_frequency="quarterly",
            min_value=50,
            max_value=150,
            national_average=100
        ) for i in indicators]
        
        series = []
        for state in states:
            for indicator in indicators:
                data_points = []
                for year in range(start, end + 1):
                    data_points.append(TrendDataPoint(
                        period=str(year),
                        value=random.uniform(85, 150),
                        change_pct=random.uniform(-5, 10) if year > start else None
                    ))
                series.append(TrendSeries(
                    state_id=state,
                    indicator_id=indicator,
                    data_points=data_points
                ))
        
        return TrendsResponse(
            states=state_objects,
            indicators=indicator_objects,
            time_range=TimeRange(start=start, end=end, granularity=granularity),
            series=series,
            summary=TrendSummary(
                overall_change_pct=random.uniform(-10, 20),
                cagr=random.uniform(-3, 5),
                volatility=random.uniform(0.5, 2.5),
                trend=random.choice(["increasing", "decreasing", "stable"])
            )
        )
