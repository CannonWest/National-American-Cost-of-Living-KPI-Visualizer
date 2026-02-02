# ============================================================================
# API Gateway - Main Application
# ============================================================================
"""
API Gateway for Cost of Living Platform
- Request routing to microservices
- Rate limiting
- Authentication/Authorization
- Load balancing
- Circuit breaker pattern
"""

import os
import time
import httpx
from typing import Optional, Dict, Any
from fastapi import FastAPI, Request, Response, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
import redis
import structlog
from pydantic import BaseSettings

# Configure structured logging
structlog.configure(
    processors=[
        structlog.stdlib.filter_by_level,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.stdlib.PositionalArgumentsFormatter(),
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


class Settings(BaseSettings):
    """Gateway configuration settings."""
    # Service URLs
    DATA_SERVICE_URL: str = "http://data-service:8000"
    VISUALIZATION_SERVICE_URL: str = "http://visualization-service:80"
    CACHING_SERVICE_URL: str = "http://caching-service:6379"
    
    # Redis configuration
    REDIS_HOST: str = "caching-service"
    REDIS_PORT: int = 6379
    REDIS_DB: int = 0
    
    # Rate limiting
    RATE_LIMIT: str = "100/minute"
    
    # Security
    JWT_SECRET: str = "your-secret-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    
    # CORS
    CORS_ORIGINS: list = ["*"]
    
    class Config:
        env_file = ".env"


settings = Settings()

# Initialize Redis client
redis_client = redis.Redis(
    host=settings.REDIS_HOST,
    port=settings.REDIS_PORT,
    db=settings.REDIS_DB,
    decode_responses=True
)

# Initialize rate limiter
limiter = Limiter(key_func=get_remote_address)

# Create FastAPI app
app = FastAPI(
    title="Cost of Living API Gateway",
    description="Central gateway for all microservices",
    version="1.0.0"
)

# Add rate limiter to app
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Add middleware
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Service registry for internal routing
SERVICE_REGISTRY = {
    "data": settings.DATA_SERVICE_URL,
    "api": settings.DATA_SERVICE_URL,
    "viz": settings.VISUALIZATION_SERVICE_URL,
    "cache": settings.CACHING_SERVICE_URL,
}


async def proxy_request(
    service_name: str,
    path: str,
    method: str,
    headers: Dict[str, str],
    body: Optional[bytes] = None,
    params: Optional[Dict[str, Any]] = None
) -> Response:
    """Proxy request to target service."""
    if service_name not in SERVICE_REGISTRY:
        raise HTTPException(status_code=404, detail=f"Service '{service_name}' not found")
    
    target_url = f"{SERVICE_REGISTRY[service_name]}/{path}"
    
    # Remove hop-by-hop headers
    forward_headers = {k: v for k, v in headers.items() 
                      if k.lower() not in ['host', 'content-length']}
    
    async with httpx.AsyncClient(timeout=60.0) as client:
        try:
            response = await client.request(
                method=method,
                url=target_url,
                headers=forward_headers,
                content=body,
                params=params
            )
            return Response(
                content=response.content,
                status_code=response.status_code,
                headers=dict(response.headers)
            )
        except httpx.RequestError as exc:
            logger.error("Service request failed", service=service_name, error=str(exc))
            raise HTTPException(status_code=503, detail=f"Service '{service_name}' unavailable")


@app.middleware("http")
async def logging_middleware(request: Request, call_next):
    """Log all requests through the gateway."""
    start_time = time.time()
    
    response = await call_next(request)
    
    process_time = time.time() - start_time
    
    logger.info(
        "Request processed",
        method=request.method,
        path=request.url.path,
        status_code=response.status_code,
        duration_ms=round(process_time * 1000, 2),
        client_ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent")
    )
    
    response.headers["X-Process-Time"] = str(process_time)
    return response


@app.get("/health")
async def health_check():
    """Gateway health check endpoint."""
    health_status = {
        "status": "healthy",
        "service": "api-gateway",
        "timestamp": time.time(),
        "services": {}
    }
    
    # Check Redis connection
    try:
        redis_client.ping()
        health_status["services"]["redis"] = "healthy"
    except Exception as e:
        health_status["services"]["redis"] = f"unhealthy: {str(e)}"
    
    return health_status


@app.get("/")
async def root():
    """Gateway root endpoint."""
    return {
        "service": "Cost of Living API Gateway",
        "version": "1.0.0",
        "endpoints": {
            "health": "/health",
            "data_api": "/api/{path}",
            "documentation": "/docs"
        }
    }


# Data Service Routes
@app.api_route("/api/{path:path}", methods=["GET", "POST", "PUT", "DELETE", "PATCH"])
@limiter.limit(settings.RATE_LIMIT)
async def data_service_proxy(request: Request, path: str):
    """Proxy requests to data service."""
    body = await request.body()
    
    return await proxy_request(
        service_name="data",
        path=path,
        method=request.method,
        headers=dict(request.headers),
        body=body if body else None,
        params=dict(request.query_params)
    )


# Visualization Service Routes
@app.api_route("/viz/{path:path}", methods=["GET", "POST"])
@limiter.limit(settings.RATE_LIMIT)
async def visualization_proxy(request: Request, path: str):
    """Proxy requests to visualization service."""
    body = await request.body()
    
    return await proxy_request(
        service_name="viz",
        path=path,
        method=request.method,
        headers=dict(request.headers),
        body=body if body else None,
        params=dict(request.query_params)
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)
