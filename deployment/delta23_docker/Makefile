# ============================================================================
# Cost of Living Platform - Makefile
# ============================================================================
# Common commands for managing the microservices architecture
# ============================================================================

.PHONY: help build up down logs clean dev prod migrate test

# Default target
.DEFAULT_GOAL := help

# Variables
COMPOSE_FILE := docker-compose.yml
COMPOSE_PROD_FILE := docker-compose.prod.yml
PROJECT_NAME := cost-of-living

# ----------------------------------------------------------------------------
# Help
# ----------------------------------------------------------------------------
help: ## Show this help message
	@echo "Cost of Living Platform - Available Commands:"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'

# ----------------------------------------------------------------------------
# Development Commands
# ----------------------------------------------------------------------------
build: ## Build all Docker images
	docker-compose -f $(COMPOSE_FILE) build

build-no-cache: ## Build all Docker images without cache
	docker-compose -f $(COMPOSE_FILE) build --no-cache

up: ## Start all services in detached mode
	docker-compose -f $(COMPOSE_FILE) up -d

up-fg: ## Start all services in foreground mode
	docker-compose -f $(COMPOSE_FILE) up

down: ## Stop and remove all containers
	docker-compose -f $(COMPOSE_FILE) down

down-volumes: ## Stop containers and remove volumes
	docker-compose -f $(COMPOSE_FILE) down -v

restart: ## Restart all services
	docker-compose -f $(COMPOSE_FILE) restart

ps: ## List running containers
	docker-compose -f $(COMPOSE_FILE) ps

logs: ## View logs from all services
	docker-compose -f $(COMPOSE_FILE) logs -f

logs-%: ## View logs from specific service (e.g., make logs-data-service)
	docker-compose -f $(COMPOSE_FILE) logs -f $*

# ----------------------------------------------------------------------------
# Service-Specific Commands
# ----------------------------------------------------------------------------
dev-data: ## Run data service in development mode
	DATA_SERVICE_TARGET=development docker-compose -f $(COMPOSE_FILE) up data-service

dev-viz: ## Run visualization service in development mode
	VIZ_TARGET=development docker-compose -f $(COMPOSE_FILE) up visualization-service

dev-gateway: ## Run API gateway in development mode
	GATEWAY_TARGET=development docker-compose -f $(COMPOSE_FILE) up api-gateway

# ----------------------------------------------------------------------------
# Database Commands
# ----------------------------------------------------------------------------
migrate: ## Run database migrations
	docker-compose -f $(COMPOSE_FILE) --profile migrate run --rm db-migrate

migrate-create: ## Create new migration (usage: make migrate-create msg="description")
	docker-compose -f $(COMPOSE_FILE) exec data-service alembic revision --autogenerate -m "$(msg)"

db-shell: ## Open PostgreSQL shell
	docker-compose -f $(COMPOSE_FILE) exec database psql -U col_user -d cost_of_living

db-backup: ## Backup database to file
	docker-compose -f $(COMPOSE_FILE) exec database pg_dump -U col_user cost_of_living > backup_$$(date +%Y%m%d_%H%M%S).sql

db-restore: ## Restore database from file (usage: make db-restore file=backup.sql)
	cat $(file) | docker-compose -f $(COMPOSE_FILE) exec -T database psql -U col_user -d cost_of_living

# ----------------------------------------------------------------------------
# ETL Commands
# ----------------------------------------------------------------------------
etl: ## Run ETL pipeline
	docker-compose -f $(COMPOSE_FILE) --profile etl run --rm etl-service

etl-status: ## Check ETL job status
	docker-compose -f $(COMPOSE_FILE) exec data-service python -m etl.status

# ----------------------------------------------------------------------------
# Cache Commands
# ----------------------------------------------------------------------------
cache-clear: ## Clear Redis cache
	docker-compose -f $(COMPOSE_FILE) exec caching-service redis-cli FLUSHALL

cache-stats: ## Show Redis statistics
	docker-compose -f $(COMPOSE_FILE) exec caching-service redis-cli INFO stats

cache-keys: ## List Redis keys
	docker-compose -f $(COMPOSE_FILE) exec caching-service redis-cli KEYS '*'

# ----------------------------------------------------------------------------
# Testing Commands
# ----------------------------------------------------------------------------
test: ## Run all tests
	docker-compose -f $(COMPOSE_FILE) exec data-service pytest

test-cov: ## Run tests with coverage
	docker-compose -f $(COMPOSE_FILE) exec data-service pytest --cov=app --cov-report=html

test-unit: ## Run unit tests only
	docker-compose -f $(COMPOSE_FILE) exec data-service pytest -m unit

test-integration: ## Run integration tests only
	docker-compose -f $(COMPOSE_FILE) exec data-service pytest -m integration

# ----------------------------------------------------------------------------
# Code Quality Commands
# ----------------------------------------------------------------------------
lint: ## Run linters
	docker-compose -f $(COMPOSE_FILE) exec data-service flake8 app
	docker-compose -f $(COMPOSE_FILE) exec visualization-service npm run lint

format: ## Format code
	docker-compose -f $(COMPOSE_FILE) exec data-service black app

type-check: ## Run type checking
	docker-compose -f $(COMPOSE_FILE) exec data-service mypy app

# ----------------------------------------------------------------------------
# Production Commands
# ----------------------------------------------------------------------------
prod-deploy: ## Deploy to production (Docker Swarm)
	docker stack deploy -c $(COMPOSE_PROD_FILE) $(PROJECT_NAME)

prod-remove: ## Remove production stack
	docker stack rm $(PROJECT_NAME)

prod-ps: ## List production services
	docker stack ps $(PROJECT_NAME)

prod-services: ## List production stack services
	docker stack services $(PROJECT_NAME)

# ----------------------------------------------------------------------------
# Maintenance Commands
# ----------------------------------------------------------------------------
clean: ## Remove stopped containers and unused images
	docker system prune -f

clean-all: ## Remove all containers, images, and volumes
	docker-compose -f $(COMPOSE_FILE) down -v --rmi all
	docker system prune -af

update: ## Pull latest images and restart
	docker-compose -f $(COMPOSE_FILE) pull
	docker-compose -f $(COMPOSE_FILE) up -d

# ----------------------------------------------------------------------------
# Monitoring Commands
# ----------------------------------------------------------------------------
monitor: ## Open monitoring dashboard
	@echo "Prometheus: http://localhost:9090"
	@echo "Grafana: http://localhost:3000"

health: ## Check health of all services
	@echo "Checking service health..."
	@curl -s http://localhost:8080/health | jq .
	@curl -s http://localhost:8000/health | jq .

# ----------------------------------------------------------------------------
# Utility Commands
# ----------------------------------------------------------------------------
shell-data: ## Open shell in data service
	docker-compose -f $(COMPOSE_FILE) exec data-service /bin/sh

shell-gateway: ## Open shell in API gateway
	docker-compose -f $(COMPOSE_FILE) exec api-gateway /bin/sh

shell-db: ## Open shell in database
	docker-compose -f $(COMPOSE_FILE) exec database /bin/sh

env: ## Create .env file from example
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo "Created .env file from .env.example"; \
		echo "Please edit .env with your configuration"; \
	else \
		echo ".env file already exists"; \
	fi

# ----------------------------------------------------------------------------
# CI/CD Commands
# ----------------------------------------------------------------------------
ci-build: ## Build images for CI
	docker-compose -f $(COMPOSE_FILE) build

ci-test: ## Run tests in CI
	docker-compose -f $(COMPOSE_FILE) up -d database caching-service
	sleep 10
	docker-compose -f $(COMPOSE_FILE) run --rm data-service pytest

ci-push: ## Push images to registry (set REGISTRY env var)
	docker tag $(PROJECT_NAME)_data-service $(REGISTRY)/$(PROJECT_NAME)/data-service:latest
	docker tag $(PROJECT_NAME)_api-gateway $(REGISTRY)/$(PROJECT_NAME)/api-gateway:latest
	docker tag $(PROJECT_NAME)_visualization-service $(REGISTRY)/$(PROJECT_NAME)/visualization-service:latest
	docker push $(REGISTRY)/$(PROJECT_NAME)/data-service:latest
	docker push $(REGISTRY)/$(PROJECT_NAME)/api-gateway:latest
	docker push $(REGISTRY)/$(PROJECT_NAME)/visualization-service:latest
