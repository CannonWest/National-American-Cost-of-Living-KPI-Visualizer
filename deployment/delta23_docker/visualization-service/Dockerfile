# ============================================================================
# Cost of Living Platform - Visualization Service Dockerfile
# ============================================================================
# Service: visualization-service
# Purpose: Frontend React application with interactive dashboards
# Architecture: Multi-stage build with Nginx production server
# ============================================================================

# ----------------------------------------------------------------------------
# Stage 1: Dependencies - Install and cache node_modules
# ----------------------------------------------------------------------------
FROM node:20-alpine AS dependencies

# Set working directory
WORKDIR /app

# Copy package files for dependency installation
COPY package*.json ./

# Install dependencies with exact versions
RUN npm ci --only=production && \
    npm cache clean --force

# ----------------------------------------------------------------------------
# Stage 2: Builder - Build the React application
# ----------------------------------------------------------------------------
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Copy dependencies from previous stage
COPY --from=dependencies /app/node_modules ./node_modules

# Copy package files and source code
COPY package*.json ./
COPY . .

# Set build-time environment variables
ARG REACT_APP_API_GATEWAY_URL
ARG REACT_APP_DATA_SERVICE_URL
ARG REACT_APP_VERSION
ARG REACT_APP_ENVIRONMENT

ENV REACT_APP_API_GATEWAY_URL=$REACT_APP_API_GATEWAY_URL \
    REACT_APP_DATA_SERVICE_URL=$REACT_APP_DATA_SERVICE_URL \
    REACT_APP_VERSION=$REACT_APP_VERSION \
    REACT_APP_ENVIRONMENT=$REACT_APP_ENVIRONMENT \
    NODE_ENV=production \
    GENERATE_SOURCEMAP=false

# Build the application
RUN npm run build

# ----------------------------------------------------------------------------
# Stage 3: Production - Nginx server with optimized build
# ----------------------------------------------------------------------------
FROM nginx:1.25-alpine AS production

# Install curl for health checks
RUN apk add --no-cache curl

# Remove default nginx configuration
RUN rm /etc/nginx/conf.d/default.conf

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/conf.d/

# Copy built application from builder stage
COPY --from=builder /app/build /usr/share/nginx/html

# Create nginx user and set permissions
RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chmod -R 755 /usr/share/nginx/html && \
    chown -R nginx:nginx /var/cache/nginx && \
    chown -R nginx:nginx /var/log/nginx && \
    chown -R nginx:nginx /etc/nginx/conf.d

# Switch to non-root user
USER nginx

# Expose HTTP port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:80/health || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]

# ----------------------------------------------------------------------------
# Stage 4: Development - Development server with hot reload
# ----------------------------------------------------------------------------
FROM node:20-alpine AS development

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including devDependencies)
RUN npm install

# Copy source code
COPY . .

# Expose development server port
EXPOSE 3000

# Start development server with hot reload
CMD ["npm", "start"]
