# ============================================================================
# Cost of Living Platform - Data Service Dockerfile
# ============================================================================
# Service: data-service
# Purpose: Database access, ETL pipelines, data APIs
# Architecture: Multi-stage build for optimized production image
# ============================================================================

# ----------------------------------------------------------------------------
# Stage 1: Builder - Compile dependencies and prepare application
# ----------------------------------------------------------------------------
FROM python:3.11-slim AS builder

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    postgresql-client \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Create virtual environment
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Install Python dependencies
COPY requirements.txt .
RUN pip install --upgrade pip && \
    pip install -r requirements.txt

# ----------------------------------------------------------------------------
# Stage 2: Production - Minimal runtime image
# ----------------------------------------------------------------------------
FROM python:3.11-slim AS production

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONFAULTHANDLER=1 \
    APP_HOME=/app \
    PATH="/opt/venv/bin:$PATH"

# Create non-root user for security
RUN groupadd -r appgroup && useradd -r -g appgroup appuser

# Install runtime dependencies only
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy virtual environment from builder
COPY --from=builder /opt/venv /opt/venv

# Set working directory
WORKDIR $APP_HOME

# Copy application code
COPY --chown=appuser:appgroup . $APP_HOME

# Create necessary directories
RUN mkdir -p $APP_HOME/logs $APP_HOME/data/cache && \
    chown -R appuser:appgroup $APP_HOME

# Switch to non-root user
USER appuser

# Expose application port
EXPOSE 8000

# Health check configuration
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# Default command
CMD ["gunicorn", "--config", "gunicorn.conf.py", "app:application"]

# ----------------------------------------------------------------------------
# Stage 3: Development - Full development environment
# ----------------------------------------------------------------------------
FROM builder AS development

ENV APP_HOME=/app \
    PATH="/opt/venv/bin:$PATH"

WORKDIR $APP_HOME

# Install development dependencies
RUN pip install pytest pytest-cov black flake8 mypy

# Copy application code
COPY . $APP_HOME

# Expose port for development server
EXPOSE 8000

# Development command with auto-reload
CMD ["python", "-m", "app", "--reload", "--host", "0.0.0.0", "--port", "8000"]
