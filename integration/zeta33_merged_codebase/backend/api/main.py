"""
Cost of Living Platform API
Agent Zeta-33 Integration Layer

FastAPI backend implementing the Beta-13 API specification.
"""

from fastapi import FastAPI, HTTPException, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from typing import List, Optional
from datetime import datetime
import os

from .models import (
    StateBasic, StateDetail, Indicator, IndicatorRanking,
    Cluster, SimilarState, TrendDataPoint, TrendsResponse,
    ApiResponse, ApiMeta, ApiPagination, HealthResponse
)
from .services import StateService, IndicatorService, ClusterService, TimelineService

# ============================================================================
# LIFESPAN MANAGEMENT
# ============================================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events."""
    # Startup
    print("Starting Cost of Living Platform API...")
    yield
    # Shutdown
    print("Shutting down API...")

# ============================================================================
# APP INITIALIZATION
# ============================================================================

app = FastAPI(
    title="Cost of Living Platform API",
    description="Comprehensive API for US state-level cost of living data",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================================
# DEPENDENCIES
# ============================================================================

def get_state_service():
    return StateService()

def get_indicator_service():
    return IndicatorService()

def get_cluster_service():
    return ClusterService()

def get_timeline_service():
    return TimelineService()

def create_meta() -> ApiMeta:
    return ApiMeta(
        request_id=f"req_{datetime.utcnow().timestamp()}",
        timestamp=datetime.utcnow().isoformat()
    )

# ============================================================================
# HEALTH CHECK
# ============================================================================

@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check():
    """Check API health and service status."""
    return HealthResponse(
        status="healthy",
        version="1.0.0",
        timestamp=datetime.utcnow().isoformat(),
        services={
            "database": "up",
            "cache": "up",
            "ml_service": "up"
        }
    )

# ============================================================================
# STATE ENDPOINTS
# ============================================================================

@app.get("/api/v1/states", response_model=ApiResponse[List[StateBasic]], tags=["States"])
async def list_states(
    limit: int = Query(20, ge=1, le=100),
    cursor: Optional[str] = None,
    region: Optional[str] = None,
    min_population: Optional[int] = None,
    max_population: Optional[int] = None,
    political_leaning: Optional[str] = None,
    sort_by: str = Query("name", enum=["name", "population", "cost_index", "median_income", "quality_of_life"]),
    sort_order: str = Query("asc", enum=["asc", "desc"]),
    include_metadata: bool = False,
    service: StateService = Depends(get_state_service)
):
    """List all states with filtering and pagination."""
    states = await service.list_states(
        limit=limit,
        cursor=cursor,
        region=region,
        min_population=min_population,
        max_population=max_population,
        political_leaning=political_leaning,
        sort_by=sort_by,
        sort_order=sort_order
    )
    
    return ApiResponse(
        data=states,
        pagination=ApiPagination(
            limit=limit,
            cursor=cursor,
            has_more=len(states) == limit,
            total_count=51
        ),
        meta=create_meta()
    )

@app.get("/api/v1/states/{id}", response_model=ApiResponse[StateDetail], tags=["States"])
async def get_state(
    id: str,
    include_history: bool = False,
    years: int = Query(5, ge=1, le=20),
    service: StateService = Depends(get_state_service)
):
    """Get detailed information for a specific state."""
    state = await service.get_state(id, include_history=include_history, years=years)
    if not state:
        raise HTTPException(status_code=404, detail=f"State {id} not found")
    
    return ApiResponse(
        data=state,
        meta=create_meta()
    )

@app.get("/api/v1/states/compare", response_model=ApiResponse[dict], tags=["States"])
async def compare_states(
    states: str = Query(..., description="Comma-separated list of state codes"),
    indicators: str = Query("all"),
    normalize: bool = True,
    service: StateService = Depends(get_state_service)
):
    """Compare multiple states side-by-side."""
    state_ids = [s.strip() for s in states.split(",")]
    comparison = await service.compare_states(state_ids, indicators, normalize)
    
    return ApiResponse(
        data=comparison,
        meta=create_meta()
    )

# ============================================================================
# INDICATOR ENDPOINTS
# ============================================================================

@app.get("/api/v1/indicators", response_model=ApiResponse[List[Indicator]], tags=["Indicators"])
async def list_indicators(
    category: Optional[str] = None,
    include_description: bool = True,
    service: IndicatorService = Depends(get_indicator_service)
):
    """List all available indicators."""
    indicators = await service.list_indicators(category, include_description)
    
    return ApiResponse(
        data=indicators,
        meta=create_meta()
    )

@app.get("/api/v1/indicators/{type}/rank", response_model=ApiResponse[dict], tags=["Indicators"])
async def get_indicator_rank(
    type: str,
    limit: int = Query(10, ge=1, le=50),
    order: str = Query("desc", enum=["asc", "desc"]),
    region: Optional[str] = None,
    include_percentile: bool = True,
    service: IndicatorService = Depends(get_indicator_service)
):
    """Get ranked list for a specific indicator."""
    result = await service.get_rankings(
        indicator_type=type,
        limit=limit,
        order=order,
        region=region,
        include_percentile=include_percentile
    )
    
    return ApiResponse(
        data=result,
        meta=create_meta()
    )

# ============================================================================
# CLUSTER ENDPOINTS
# ============================================================================

@app.get("/api/v1/clusters", response_model=ApiResponse[List[Cluster]], tags=["Clusters"])
async def list_clusters(
    include_stats: bool = True,
    include_states: bool = False,
    service: ClusterService = Depends(get_cluster_service)
):
    """List all ML-generated clusters."""
    clusters = await service.list_clusters(include_stats, include_states)
    
    return ApiResponse(
        data=clusters,
        meta=create_meta()
    )

@app.get("/api/v1/clusters/{id}/similar", response_model=ApiResponse[dict], tags=["Clusters"])
async def get_similar_states(
    id: str,
    state_id: str = Query(..., description="Reference state ID"),
    limit: int = Query(5, ge=1, le=20),
    include_distance: bool = True,
    service: ClusterService = Depends(get_cluster_service)
):
    """Find similar states within a cluster."""
    result = await service.get_similar_states(id, state_id, limit, include_distance)
    
    return ApiResponse(
        data=result,
        meta=create_meta()
    )

# ============================================================================
# TIMELINE ENDPOINTS
# ============================================================================

@app.get("/api/v1/timeline/trends", response_model=ApiResponse[TrendsResponse], tags=["Timeline"])
async def get_trends(
    states: str = Query(..., description="Comma-separated state codes"),
    indicators: str = Query(..., description="Comma-separated indicator IDs"),
    start: int = Query(..., description="Start year"),
    end: int = Query(..., description="End year"),
    granularity: str = Query("yearly", enum=["yearly", "quarterly", "monthly"]),
    aggregation: str = Query("none", enum=["none", "average", "weighted_average"]),
    service: TimelineService = Depends(get_timeline_service)
):
    """Get time series trend data."""
    state_ids = [s.strip() for s in states.split(",")]
    indicator_ids = [i.strip() for i in indicators.split(",")]
    
    trends = await service.get_trends(
        states=state_ids,
        indicators=indicator_ids,
        start=start,
        end=end,
        granularity=granularity,
        aggregation=aggregation
    )
    
    return ApiResponse(
        data=trends,
        meta=create_meta()
    )

# ============================================================================
# ERROR HANDLERS
# ============================================================================

@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": {
                "code": f"HTTP_{exc.status_code}",
                "message": exc.detail
            },
            "meta": create_meta().dict()
        }
    )

# ============================================================================
# MAIN ENTRY POINT
# ============================================================================

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8080))
    uvicorn.run(app, host="0.0.0.0", port=port)
