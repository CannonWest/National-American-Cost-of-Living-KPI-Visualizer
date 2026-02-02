#!/bin/sh
# ============================================================================
# Redis Docker Entrypoint Script
# ============================================================================

set -e

# ----------------------------------------------------------------------------
# Environment Variable Configuration
# ----------------------------------------------------------------------------

# Set Redis password from environment
if [ -n "$REDIS_PASSWORD" ]; then
    echo "Setting Redis password..."
    sed -i "s/# requirepass.*/requirepass $REDIS_PASSWORD/" /etc/redis/redis.conf
fi

# Set maxmemory from environment
if [ -n "$REDIS_MAXMEMORY" ]; then
    echo "Setting Redis maxmemory to $REDIS_MAXMEMORY..."
    sed -i "s/^maxmemory .*/maxmemory $REDIS_MAXMEMORY/" /etc/redis/redis.conf
fi

# Set maxmemory-policy from environment
if [ -n "$REDIS_MAXMEMORY_POLICY" ]; then
    echo "Setting Redis maxmemory-policy to $REDIS_MAXMEMORY_POLICY..."
    sed -i "s/^maxmemory-policy .*/maxmemory-policy $REDIS_MAXMEMORY_POLICY/" /etc/redis/redis.conf
fi

# Configure persistence based on environment
if [ "$REDIS_PERSISTENCE" = "disabled" ]; then
    echo "Disabling Redis persistence..."
    sed -i "s/^save /# save /" /etc/redis/redis.conf
    sed -i "s/^appendonly yes/appendonly no/" /etc/redis/redis.conf
fi

# ----------------------------------------------------------------------------
# Data Directory Setup
# ----------------------------------------------------------------------------

# Ensure data directory exists and has correct permissions
if [ ! -d "/data" ]; then
    mkdir -p /data
fi

# ----------------------------------------------------------------------------
# Execute Redis
# ----------------------------------------------------------------------------

# If first argument is 'redis-server', execute with remaining arguments
if [ "$1" = 'redis-server' ]; then
    echo "Starting Redis server..."
    exec "$@"
fi

# Otherwise, execute the provided command
exec "$@"
