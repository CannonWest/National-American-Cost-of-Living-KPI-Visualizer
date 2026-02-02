# ============================================================================
# Cost of Living Platform - Caching Service Dockerfile
# ============================================================================
# Service: caching-service
# Purpose: Redis cache for performance optimization
# Architecture: Redis with custom configuration and monitoring
# ============================================================================

FROM redis:7.2-alpine

# Install additional tools
RUN apk add --no-cache \
    curl \
    bind-tools \
    tzdata

# Create redis user directories
RUN mkdir -p /etc/redis /data /var/log/redis && \
    chown -R redis:redis /etc/redis /data /var/log/redis

# Copy custom Redis configuration
COPY redis.conf /etc/redis/redis.conf

# Copy entrypoint script
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Set proper permissions
RUN chown redis:redis /etc/redis/redis.conf

# Switch to non-root user
USER redis

# Expose Redis port
EXPOSE 6379

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD redis-cli ping || exit 1

# Use custom entrypoint
ENTRYPOINT ["docker-entrypoint.sh"]

# Default command
CMD ["redis-server", "/etc/redis/redis.conf"]
