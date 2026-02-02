# Cost of Living Platform - Microservices Architecture

## Overview

This repository contains the containerized microservices architecture for the Cost of Living Platform. The architecture follows modern cloud-native principles with service decomposition, horizontal scalability, and high availability.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐             │
│  │   Web Browser   │  │   Mobile App    │  │   API Clients   │             │
│  └────────┬────────┘  └────────┬────────┘  └────────┬────────┘             │
└───────────┼────────────────────┼────────────────────┼──────────────────────┘
            │                    │                    │
            └────────────────────┼────────────────────┘
                                 │
┌────────────────────────────────┼────────────────────────────────────────────┐
│                           API GATEWAY LAYER                                  │
│  ┌─────────────────────────────┴─────────────────────────────────────────┐  │
│  │                        API Gateway (Port 8080)                         │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │  │
│  │  │   Routing   │  │ Rate Limit  │  │    Auth     │  │   Logging   │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘  │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────┬─────────────────────────────────────────────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         │                       │                       │
┌────────┴────────┐  ┌──────────┴──────────┐  ┌────────┴────────┐
│  DATA SERVICE   │  │ VISUALIZATION SVC   │  │ CACHING SERVICE │
│   (Port 8000)   │  │     (Port 80)       │  │   (Port 6379)   │
│                 │  │                     │  │                 │
│ ┌─────────────┐ │  │ ┌─────────────────┐ │  │ ┌─────────────┐ │
│ │  REST API   │ │  │ │   React App     │ │  │ │    Redis    │ │
│ ├─────────────┤ │  │ ├─────────────────┤ │  │ ├─────────────┤ │
│ │  ETL Jobs   │ │  │ │   D3 Charts     │ │  │ │   Cache     │ │
│ ├─────────────┤ │  │ ├─────────────────┤ │  │ ├─────────────┤ │
│ │   Models    │ │  │ │  Leaflet Maps   │ │  │ │   Session   │ │
│ └─────────────┘ │  │ └─────────────────┘ │  │ └─────────────┘ │
└────────┬────────┘  └─────────────────────┘  └─────────────────┘
         │
┌────────┴────────┐
│    DATABASE     │
│   (Port 5432)   │
│                 │
│  ┌───────────┐  │
│  │ PostgreSQL│  │
│  │  Primary  │  │
│  └───────────┘  │
│  ┌───────────┐  │
│  │  Replica  │  │  (Future: Read Replicas)
│  │  (Read)   │  │
│  └───────────┘  │
└─────────────────┘
```

## Services Overview

### 1. Data Service (`data-service/`)
- **Purpose**: Core data operations, ETL pipelines, and API endpoints
- **Technology**: Python 3.11, FastAPI, SQLAlchemy, Pandas
- **Port**: 8000
- **Key Features**:
  - Async database operations with asyncpg
  - ETL pipeline framework
  - RESTful API with automatic documentation
  - Database migrations with Alembic

### 2. Visualization Service (`visualization-service/`)
- **Purpose**: Frontend React application with interactive dashboards
- **Technology**: React 18, TypeScript, D3.js, Chart.js, Leaflet
- **Port**: 80 (Nginx)
- **Key Features**:
  - Interactive data visualizations
  - Geographic mapping with Leaflet
  - Responsive design
  - Optimized production build

### 3. API Gateway (`api-gateway/`)
- **Purpose**: Central routing, rate limiting, authentication
- **Technology**: Python 3.11, FastAPI, Redis
- **Port**: 8080
- **Key Features**:
  - Request routing to microservices
  - Rate limiting (100 requests/minute default)
  - JWT authentication
  - Request/response logging
  - Circuit breaker pattern

### 4. Caching Service (`caching-service/`)
- **Purpose**: High-performance caching layer
- **Technology**: Redis 7.2
- **Port**: 6379
- **Key Features**:
  - In-memory data caching
  - Session storage
  - Rate limiting counter storage
  - Pub/Sub messaging (future)

### 5. Database (PostgreSQL)
- **Purpose**: Primary data persistence
- **Technology**: PostgreSQL 16
- **Port**: 5432
- **Features**:
  - Optimized for analytical queries
  - Connection pooling support
  - Future: Read replicas for scaling

## Quick Start

### Prerequisites
- Docker Engine 24.0+
- Docker Compose 2.20+
- 4GB RAM minimum

### Local Development

1. **Clone and navigate to the directory**:
```bash
cd deployment/delta23_docker
```

2. **Create environment file**:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Start all services**:
```bash
docker-compose up -d
```

4. **Verify services are running**:
```bash
docker-compose ps
```

5. **Access the application**:
   - Frontend: http://localhost
   - API Gateway: http://localhost:8080
   - Data Service: http://localhost:8000
   - API Documentation: http://localhost:8000/docs

### Development Mode

Run services in development mode with hot-reload:

```bash
# Data Service with auto-reload
DATA_SERVICE_TARGET=development docker-compose up data-service

# Visualization Service with hot-reload
VIZ_TARGET=development docker-compose up visualization-service

# API Gateway with auto-reload
GATEWAY_TARGET=development docker-compose up api-gateway
```

### Database Migrations

```bash
# Run migrations
docker-compose --profile migrate run --rm db-migrate

# Create new migration (inside data-service container)
docker-compose exec data-service alembic revision --autogenerate -m "description"
```

### ETL Pipeline

```bash
# Run ETL pipeline on demand
docker-compose --profile etl run --rm etl-service
```

## Service Communication

### Internal API Contracts

#### Data Service API
```
GET    /health              - Health check
GET    /api/v1/cities       - List all cities
GET    /api/v1/cities/{id}  - Get city details
POST   /api/v1/query        - Execute data query
GET    /api/v1/metrics      - Get cost metrics
POST   /api/v1/etl/trigger  - Trigger ETL job
```

#### API Gateway Endpoints
```
GET    /health              - Gateway health check
GET    /api/{path}          - Proxy to data service
GET    /viz/{path}          - Proxy to visualization service
```

### Service Discovery

Services communicate via Docker Compose internal DNS:
- `database:5432` - PostgreSQL
- `caching-service:6379` - Redis
- `data-service:8000` - Data API
- `api-gateway:8080` - Gateway
- `visualization-service:80` - Frontend

## Scalability Design

### Horizontal Scaling

#### Data Service
```yaml
# Scale to 3 instances
docker-compose up -d --scale data-service=3
```

#### API Gateway
```yaml
# Scale to 2 instances
docker-compose up -d --scale api-gateway=2
```

### Load Balancing

For production, deploy with Kubernetes or Docker Swarm:

```yaml
# Kubernetes HorizontalPodAutoscaler example
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: data-service-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: data-service
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

### Database Read Replicas

Future architecture for query scaling:

```
┌─────────────────┐
│  Write Queries  │
└────────┬────────┘
         │
┌────────▼────────┐
│  Primary DB     │
│  (Writes Only)  │
└────────┬────────┘
         │ Replication
    ┌────┴────┐
    │         │
┌───▼───┐ ┌───▼───┐
│Replica│ │Replica│
│  #1   │ │  #2   │
└───┬───┘ └───┬───┘
    │         │
    └────┬────┘
         │
┌────────▼────────┐
│  Read Queries   │
└─────────────────┘
```

## Monitoring & Observability

### Health Checks

All services expose health check endpoints:
- Gateway: `GET /health`
- Data Service: `GET /health`
- Visualization: `GET /health`
- Redis: `redis-cli ping`
- PostgreSQL: `pg_isready`

### Logging

Structured JSON logging with structlog:
```json
{
  "timestamp": "2024-01-15T10:30:00Z",
  "level": "info",
  "service": "api-gateway",
  "method": "GET",
  "path": "/api/cities",
  "status_code": 200,
  "duration_ms": 45.2
}
```

### Metrics (Future)

Prometheus metrics endpoints:
- `/metrics` - Application metrics
- Request counts, latency histograms
- Database connection pool stats
- Cache hit/miss ratios

## Security

### Best Practices Implemented
1. **Non-root containers** - All services run as unprivileged users
2. **Network isolation** - Internal Docker network with static IPs
3. **Secret management** - Environment variables for sensitive data
4. **Health checks** - Prevents routing to unhealthy instances
5. **Resource limits** - CPU and memory constraints per service

### Production Security Checklist
- [ ] Change all default passwords
- [ ] Enable Redis AUTH
- [ ] Configure TLS/SSL certificates
- [ ] Set up JWT secret rotation
- [ ] Enable PostgreSQL SSL
- [ ] Configure firewall rules
- [ ] Set up log aggregation
- [ ] Enable audit logging

## Troubleshooting

### Common Issues

**Services failing to start:**
```bash
# Check logs
docker-compose logs -f [service-name]

# Restart specific service
docker-compose restart data-service
```

**Database connection issues:**
```bash
# Verify database is healthy
docker-compose exec database pg_isready -U col_user

# Check connection from data service
docker-compose exec data-service python -c "import asyncpg; print('OK')"
```

**Cache issues:**
```bash
# Clear Redis cache
docker-compose exec caching-service redis-cli FLUSHALL

# Check cache stats
docker-compose exec caching-service redis-cli INFO stats
```

### Performance Tuning

**Database:**
- Adjust `shared_buffers` based on available RAM
- Enable query caching with Redis
- Add indexes for frequent queries

**API Gateway:**
- Increase worker count for high traffic
- Enable response caching
- Adjust rate limits

**Redis:**
- Increase `maxmemory` for larger datasets
- Tune eviction policy for use case

## Future Enhancements

### Planned Features
1. **Message Queue** - RabbitMQ/Redis Streams for async processing
2. **Search Service** - Elasticsearch for full-text search
3. **Analytics** - ClickHouse for time-series analytics
4. **CDN** - CloudFront/CloudFlare for static assets
5. **Service Mesh** - Istio for advanced traffic management

### County-Level Expansion

Architecture supports horizontal scaling for county data:

```
┌─────────────────────────────────────────────────────────────┐
│                    Regional Shards                           │
┌──────────────┬──────────────┬──────────────┬───────────────┐
│   West       │   Midwest    │   Northeast  │    South      │
│  (Shard 1)   │  (Shard 2)   │  (Shard 3)   │   (Shard 4)   │
└──────────────┴──────────────┴──────────────┴───────────────┘
         │              │              │              │
         └──────────────┴──────────────┴──────────────┘
                              │
                    ┌─────────┴─────────┐
                    │   Global Router   │
                    └───────────────────┘
```

## Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/new-feature`
3. Commit changes: `git commit -am 'Add new feature'`
4. Push to branch: `git push origin feature/new-feature`
5. Submit pull request

## License

MIT License - See LICENSE file for details

## Support

For issues and questions:
- Create GitHub issue
- Contact: support@costofliving.platform

---

**Version**: 1.0.0  
**Last Updated**: 2024-01-15  
**Maintained by**: Platform Engineering Team
