# ============================================================================
# Data Service - Main Application
# ============================================================================
"""
Data Service for Cost of Living Platform
- Database operations
- ETL pipeline endpoints
- Data query APIs
"""

import os
import time
from typing import List, Optional, Dict, Any
from contextlib import asynccontextmanager

import asyncpg
import redis.asyncio as redis
from fastapi import FastAPI, HTTPException, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
import structlog

# Configure logging
structlog.configure(
    processors=[
        structlog.stdlib.filter_by_level,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.processors.UnicodeDecoder(),
        structlog.processors.JSONRenderer()
    ],
    context_class=dict,
    logger_factory=structlog.stdlib.LoggerFactory(),
    wrapper_class=structlog.stdlib.BoundLogger,
    cache_logger_on_first_use=True,
)

logger = structlog.get_logger()

# ============================================================================
# Configuration
# ============================================================================
class Settings:
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql+asyncpg://col_user:col_password@database:5432/cost_of_living"
    )
    REDIS_URL: str = os.getenv(
        "REDIS_URL",
        "redis://caching-service:6379/0"
    )
    APP_ENV: str = os.getenv("APP_ENV", "development")
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "info")

settings = Settings()

# ============================================================================
# Database Connection Pool
# ============================================================================
db_pool: Optional[asyncpg.Pool] = None
redis_client: Optional[redis.Redis] = None

async def get_db_pool() -> asyncpg.Pool:
    """Get or create database connection pool."""
    global db_pool
    if db_pool is None:
        db_pool = await asyncpg.create_pool(
            settings.DATABASE_URL.replace("postgresql+asyncpg://", "postgresql://"),
            min_size=5,
            max_size=20,
            command_timeout=60
        )
    return db_pool

async def get_redis() -> redis.Redis:
    """Get or create Redis client."""
    global redis_client
    if redis_client is None:
        redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
    return redis_client

# ============================================================================
# Pydantic Models
# ============================================================================
class CityBase(BaseModel):
    name: str
    state: str
    country: str = "USA"
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class City(CityBase):
    id: int
    population: Optional[int] = None
    median_income: Optional[float] = None
    cost_of_living_index: Optional[float] = None
    
    class Config:
        from_attributes = True

class CostItem(BaseModel):
    category: str
    item_name: str
    average_price: float
    currency: str = "USD"
    data_year: int

class QueryRequest(BaseModel):
    city_ids: Optional[List[int]] = None
    states: Optional[List[str]] = None
    categories: Optional[List[str]] = None
    year: Optional[int] = None
    metrics: List[str] = Field(default=["cost_of_living_index"])

class QueryResponse(BaseModel):
    data: List[Dict[str, Any]]
    total_count: int
    query_time_ms: float

# ============================================================================
# Lifespan Context Manager
# ============================================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application lifespan."""
    # Startup
    logger.info("Starting Data Service", env=settings.APP_ENV)
    
    # Initialize database pool
    await get_db_pool()
    logger.info("Database pool initialized")
    
    # Initialize Redis
    await get_redis()
    logger.info("Redis client initialized")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Data Service")
    if db_pool:
        await db_pool.close()
    if redis_client:
        await redis_client.close()

# ============================================================================
# FastAPI Application
# ============================================================================
app = FastAPI(
    title="Cost of Living Data Service",
    description="Core data operations and ETL endpoints",
    version="1.0.0",
    lifespan=lifespan
)

# Add middleware
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================================
# Health Check
# ============================================================================
@app.get("/health")
async def health_check():
    """Service health check endpoint."""
    health_status = {
        "status": "healthy",
        "service": "data-service",
        "timestamp": time.time(),
        "version": "1.0.0"
    }
    
    # Check database
    try:
        pool = await get_db_pool()
        async with pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        health_status["database"] = "connected"
    except Exception as e:
        health_status["database"] = f"error: {str(e)}"
        health_status["status"] = "degraded"
    
    # Check Redis
    try:
        r = await get_redis()
        await r.ping()
        health_status["redis"] = "connected"
    except Exception as e:
        health_status["redis"] = f"error: {str(e)}"
    
    return health_status

# ============================================================================
# Root Endpoint
# ============================================================================
@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "service": "Cost of Living Data Service",
        "version": "1.0.0",
        "environment": settings.APP_ENV,
        "endpoints": {
            "health": "/health",
            "cities": "/api/v1/cities",
            "query": "/api/v1/query",
            "metrics": "/api/v1/metrics",
            "docs": "/docs"
        }
    }

# ============================================================================
# Cities Endpoints
# ============================================================================
@app.get("/api/v1/cities", response_model=List[City])
async def list_cities(
    state: Optional[str] = None,
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0)
):
    """List cities with optional filtering."""
    pool = await get_db_pool()
    
    query = """
        SELECT id, name, state, country, 
               latitude, longitude, population,
               median_income, cost_of_living_index
        FROM cities
        WHERE 1=1
    """
    params = []
    
    if state:
        query += " AND state = $1"
        params.append(state)
    
    query += f" ORDER BY name LIMIT ${len(params) + 1} OFFSET ${len(params) + 2}"
    params.extend([limit, offset])
    
    async with pool.acquire() as conn:
        rows = await conn.fetch(query, *params)
    
    return [City(
        id=row['id'],
        name=row['name'],
        state=row['state'],
        country=row['country'],
        latitude=row['latitude'],
        longitude=row['longitude'],
        population=row['population'],
        median_income=row['median_income'],
        cost_of_living_index=row['cost_of_living_index']
    ) for row in rows]

@app.get("/api/v1/cities/{city_id}", response_model=City)
async def get_city(city_id: int):
    """Get detailed information for a specific city."""
    pool = await get_db_pool()
    
    async with pool.acquire() as conn:
        row = await conn.fetchrow("""
            SELECT id, name, state, country,
                   latitude, longitude, population,
                   median_income, cost_of_living_index
            FROM cities
            WHERE id = $1
        """, city_id)
    
    if not row:
        raise HTTPException(status_code=404, detail="City not found")
    
    return City(
        id=row['id'],
        name=row['name'],
        state=row['state'],
        country=row['country'],
        latitude=row['latitude'],
        longitude=row['longitude'],
        population=row['population'],
        median_income=row['median_income'],
        cost_of_living_index=row['cost_of_living_index']
    )

# ============================================================================
# Query Endpoints
# ============================================================================
@app.post("/api/v1/query", response_model=QueryResponse)
async def execute_query(request: QueryRequest):
    """Execute custom data query."""
    start_time = time.time()
    pool = await get_db_pool()
    
    # Build dynamic query based on request
    query_parts = ["SELECT * FROM cost_metrics WHERE 1=1"]
    params = []
    param_idx = 1
    
    if request.city_ids:
        placeholders = ', '.join(f'${i}' for i in range(param_idx, param_idx + len(request.city_ids)))
        query_parts.append(f"AND city_id IN ({placeholders})")
        params.extend(request.city_ids)
        param_idx += len(request.city_ids)
    
    if request.year:
        query_parts.append(f"AND year = ${param_idx}")
        params.append(request.year)
        param_idx += 1
    
    query = " ".join(query_parts)
    
    async with pool.acquire() as conn:
        rows = await conn.fetch(query, *params)
    
    query_time = (time.time() - start_time) * 1000
    
    return QueryResponse(
        data=[dict(row) for row in rows],
        total_count=len(rows),
        query_time_ms=round(query_time, 2)
    )

# ============================================================================
# Metrics Endpoints
# ============================================================================
@app.get("/api/v1/metrics")
async def get_metrics(
    metric_type: str = Query(..., description="Type of metric"),
    city_id: Optional[int] = None,
    year: Optional[int] = None
):
    """Get various cost of living metrics."""
    pool = await get_db_pool()
    
    # Check cache first
    cache_key = f"metrics:{metric_type}:{city_id}:{year}"
    r = await get_redis()
    cached = await r.get(cache_key)
    
    if cached:
        return JSONResponse(content={"cached": True, "data": eval(cached)})
    
    # Query database
    async with pool.acquire() as conn:
        if metric_type == "cost_of_living_index":
            rows = await conn.fetch("""
                SELECT c.name, c.state, c.cost_of_living_index
                FROM cities c
                WHERE c.cost_of_living_index IS NOT NULL
                ORDER BY c.cost_of_living_index DESC
                LIMIT 100
            """)
        elif metric_type == "housing_costs":
            rows = await conn.fetch("""
                SELECT c.name, c.state, cm.average_price, cm.category
                FROM cost_metrics cm
                JOIN cities c ON cm.city_id = c.id
                WHERE cm.category = 'housing'
                AND ($1::int IS NULL OR cm.city_id = $1)
                AND ($2::int IS NULL OR cm.year = $2)
            """, city_id, year)
        else:
            rows = []
    
    result = [dict(row) for row in rows]
    
    # Cache result for 5 minutes
    await r.setex(cache_key, 300, str(result))
    
    return {"cached": False, "data": result}

# ============================================================================
# ETL Endpoints
# ============================================================================
@app.post("/api/v1/etl/trigger")
async def trigger_etl(pipeline_name: str = "full"):
    """Trigger ETL pipeline."""
    logger.info("ETL pipeline triggered", pipeline=pipeline_name)
    
    # This would trigger the actual ETL process
    # For now, return a stub response
    return {
        "status": "triggered",
        "pipeline": pipeline_name,
        "job_id": f"etl-{int(time.time())}",
        "message": "ETL job queued for execution"
    }

@app.get("/api/v1/etl/status/{job_id}")
async def get_etl_status(job_id: str):
    """Get ETL job status."""
    # This would check actual job status
    return {
        "job_id": job_id,
        "status": "completed",
        "progress": 100,
        "records_processed": 15000
    }

# ============================================================================
# Main Entry Point
# ============================================================================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
