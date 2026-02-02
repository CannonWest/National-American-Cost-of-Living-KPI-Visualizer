# ============================================================================
# Cost of Living Platform - API Gateway Dockerfile
# ============================================================================
# Service: api-gateway
# Purpose: Routing, authentication, rate limiting, load balancing
# Architecture: Multi-stage build with Kong/Nginx hybrid approach
# ============================================================================

# ----------------------------------------------------------------------------
# Stage 1: Builder - Compile dependencies
# ----------------------------------------------------------------------------
FROM python:3.11-slim AS builder

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libssl-dev \
    && rm -rf /var/lib/apt/lists/*

RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

COPY requirements.txt .
RUN pip install --upgrade pip && \
    pip install -r requirements.txt

# ----------------------------------------------------------------------------
# Stage 2: Production - API Gateway Runtime
# ----------------------------------------------------------------------------
FROM python:3.11-slim AS production

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    APP_HOME=/app \
    PATH="/opt/venv/bin:$PATH"

# Create non-root user
RUN groupadd -r gateway && useradd -r -g gateway gateway

# Install runtime dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copy virtual environment
COPY --from=builder /opt/venv /opt/venv

WORKDIR $APP_HOME

# Copy application code
COPY --chown=gateway:gateway . $APP_HOME

# Create log directory
RUN mkdir -p $APP_HOME/logs && \
    chown -R gateway:gateway $APP_HOME

USER gateway

# Expose gateway port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:8080/health || exit 1

CMD ["gunicorn", "--config", "gunicorn.conf.py", "gateway:app"]

# ----------------------------------------------------------------------------
# Stage 3: Development
# ----------------------------------------------------------------------------
FROM builder AS development

ENV APP_HOME=/app \
    PATH="/opt/venv/bin:$PATH"

WORKDIR $APP_HOME

RUN pip install pytest pytest-asyncio httpx

COPY . $APP_HOME

EXPOSE 8080

CMD ["python", "-m", "gateway", "--reload", "--host", "0.0.0.0", "--port", "8080"]
