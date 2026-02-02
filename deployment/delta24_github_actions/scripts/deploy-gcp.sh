#!/bin/bash
# =============================================================================
# GCP Cloud Run Deployment Script
# =============================================================================
# This script handles deployment to Google Cloud Run.
# Usage: ./deploy-gcp.sh [staging|production] [--rollback]
# =============================================================================

set -e

# Configuration
PROJECT_ID="${PROJECT_ID:-YOUR_PROJECT_ID}"
REGION="${REGION:-us-central1}"
SERVICE_NAME_STAGING="bls-data-app-staging"
SERVICE_NAME_PRODUCTION="bls-data-app-production"
REPO_NAME="bls-data-app"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

log_step() {
    echo -e "${BLUE}[STEP]${NC} $1"
}

# Show usage
usage() {
    echo "Usage: $0 [staging|production] [--rollback]"
    echo ""
    echo "Options:"
    echo "  staging      Deploy to staging environment"
    echo "  production   Deploy to production environment"
    echo "  --rollback   Rollback to previous revision"
    echo ""
    echo "Environment Variables:"
    echo "  PROJECT_ID   GCP Project ID (required)"
    echo "  REGION       GCP Region (default: us-central1)"
    echo ""
    exit 1
}

# Validate arguments
if [ $# -lt 1 ]; then
    usage
fi

ENVIRONMENT=$1
ROLLBACK=false

if [ "$2" == "--rollback" ]; then
    ROLLBACK=true
fi

# Set service name based on environment
if [ "$ENVIRONMENT" == "staging" ]; then
    SERVICE_NAME=$SERVICE_NAME_STAGING
    IMAGE_TAG="staging"
elif [ "$ENVIRONMENT" == "production" ]; then
    SERVICE_NAME=$SERVICE_NAME_PRODUCTION
    IMAGE_TAG="production"
else
    log_error "Invalid environment: $ENVIRONMENT"
    usage
fi

# Validate PROJECT_ID
if [ "$PROJECT_ID" == "YOUR_PROJECT_ID" ] || [ -z "$PROJECT_ID" ]; then
    log_error "Please set PROJECT_ID environment variable"
    exit 1
fi

log_info "Starting deployment to GCP Cloud Run..."
log_info "Environment: $ENVIRONMENT"
log_info "Service: $SERVICE_NAME"
log_info "Project: $PROJECT_ID"
log_info "Region: $REGION"

# Check gcloud CLI
if ! command -v gcloud &> /dev/null; then
    log_error "gcloud CLI is not installed"
    exit 1
fi

# Check gcloud authentication
if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q "@"; then
    log_error "Not authenticated with gcloud"
    log_info "Run: gcloud auth login"
    exit 1
fi

# Set project
gcloud config set project $PROJECT_ID

# Rollback function
rollback() {
    log_warn "Rolling back to previous revision..."
    
    # Get list of revisions sorted by creation time
    REVISIONS=$(gcloud run revisions list \
        --service=$SERVICE_NAME \
        --region=$REGION \
        --format="value(metadata.name)" \
        --sort-by="~metadata.creationTimestamp" | head -2)
    
    # Get the second most recent revision (previous)
    PREVIOUS_REVISION=$(echo "$REVISIONS" | tail -1)
    
    if [ -z "$PREVIOUS_REVISION" ]; then
        log_error "No previous revision found"
        exit 1
    fi
    
    log_info "Rolling back to revision: $PREVIOUS_REVISION"
    
    # Rollback to previous revision
    gcloud run services update-traffic $SERVICE_NAME \
        --to-revisions $PREVIOUS_REVISION=100 \
        --region=$REGION \
        --platform=managed
    
    log_info "Rollback completed successfully!"
}

# Build and deploy function
deploy() {
    log_step "Step 1: Building Docker image..."
    
    # Set image URI
    IMAGE_URI="$REGION-docker.pkg.dev/$PROJECT_ID/$REPO_NAME/$IMAGE_TAG:$COMMIT_SHA"
    LATEST_URI="$REGION-docker.pkg.dev/$PROJECT_ID/$REPO_NAME/$IMAGE_TAG:latest"
    
    # Configure Docker auth for Artifact Registry
    log_info "Configuring Docker authentication..."
    gcloud auth configure-docker $REGION-docker.pkg.dev --quiet
    
    # Build image using Cloud Build
    log_info "Building image with Cloud Build..."
    COMMIT_SHA=$(git rev-parse --short HEAD)
    
    gcloud builds submit \
        --config=cloudbuild-$ENVIRONMENT.yaml \
        --substitutions=_REGION=$REGION,COMMIT_SHA=$COMMIT_SHA,TAG_NAME=$IMAGE_TAG \
        .
    
    log_info "Image built and pushed successfully!"
    
    # Alternative: Local Docker build
    # docker build \
    #     --build-arg NODE_ENV=$ENVIRONMENT \
    #     -t $IMAGE_URI \
    #     -t $LATEST_URI \
    #     .
    # docker push $IMAGE_URI
    # docker push $LATEST_URI
}

# Deploy to Cloud Run
deploy_cloud_run() {
    log_step "Step 2: Deploying to Cloud Run..."
    
    COMMIT_SHA=$(git rev-parse --short HEAD)
    IMAGE_URI="$REGION-docker.pkg.dev/$PROJECT_ID/$REPO_NAME/$IMAGE_TAG:$COMMIT_SHA"
    
    # Deploy new revision without traffic for staging
    if [ "$ENVIRONMENT" == "staging" ]; then
        gcloud run deploy $SERVICE_NAME \
            --image=$IMAGE_URI \
            --region=$REGION \
            --platform=managed \
            --no-traffic \
            --tag=staging-$COMMIT_SHA
        
        # Run smoke tests
        log_step "Step 3: Running smoke tests..."
        SERVICE_URL=$(gcloud run services describe $SERVICE_NAME \
            --region=$REGION \
            --format='value(status.traffic[?tag==`staging-'$COMMIT_SHA'`].url)' \
            --platform=managed)
        
        log_info "Testing service at: $SERVICE_URL"
        sleep 30
        
        # Health check
        if curl -sf "$SERVICE_URL/health"; then
            log_info "Health check passed!"
        else
            log_error "Health check failed!"
            exit 1
        fi
        
        # Promote to receive traffic
        log_info "Promoting to receive traffic..."
        gcloud run services update-traffic $SERVICE_NAME \
            --to-latest \
            --region=$REGION \
            --platform=managed
    else
        # Production deployment with gradual rollout
        gcloud run deploy $SERVICE_NAME \
            --image=$IMAGE_URI \
            --region=$REGION \
            --platform=managed \
            --no-traffic \
            --tag=canary-$COMMIT_SHA
        
        # Run smoke tests on canary
        log_step "Step 3: Running smoke tests on canary..."
        CANARY_URL=$(gcloud run services describe $SERVICE_NAME \
            --region=$REGION \
            --format='value(status.traffic[?tag==`canary-'$COMMIT_SHA'`].url)' \
            --platform=managed)
        
        log_info "Testing canary at: $CANARY_URL"
        sleep 30
        
        # Health check
        if curl -sf "$CANARY_URL/health"; then
            log_info "Canary health check passed!"
        else
            log_error "Canary health check failed!"
            exit 1
        fi
        
        # Gradual traffic shift (10%)
        log_info "Shifting 10% traffic to canary..."
        gcloud run services update-traffic $SERVICE_NAME \
            --to-tags canary-$COMMIT_SHA=10 \
            --region=$REGION \
            --platform=managed
        
        # Monitor for 5 minutes
        log_info "Monitoring canary for 5 minutes..."
        sleep 300
        
        # Full traffic shift
        log_info "Shifting 100% traffic to new revision..."
        gcloud run services update-traffic $SERVICE_NAME \
            --to-latest \
            --region=$REGION \
            --platform=managed
    fi
    
    log_info "Deployment completed successfully!"
}

# Database migration function
run_migrations() {
    log_step "Step 4: Running database migrations..."
    
    # Get database URL from Secret Manager
    DATABASE_URL=$(gcloud secrets versions access latest \
        --secret="$ENVIRONMENT-database-url" \
        --project=$PROJECT_ID)
    
    # Install dependencies
    npm install -g pnpm
    pnpm install --frozen-lockfile
    
    # Run migrations
    export DATABASE_URL
    pnpm prisma migrate deploy
    
    log_info "Database migrations completed!"
}

# Cleanup old revisions
cleanup_revisions() {
    log_step "Step 5: Cleaning up old revisions..."
    
    # Get list of revisions (keep last 5)
    REVISIONS=$(gcloud run revisions list \
        --service=$SERVICE_NAME \
        --region=$REGION \
        --format="value(metadata.name)" \
        --sort-by="~metadata.creationTimestamp" | tail -n +6)
    
    # Delete old revisions
    for revision in $REVISIONS; do
        log_info "Deleting old revision: $revision"
        gcloud run revisions delete $revision \
            --region=$REGION \
            --platform=managed \
            --quiet || true
    done
    
    log_info "Cleanup completed!"
}

# Main execution
if [ "$ROLLBACK" == true ]; then
    rollback
else
    deploy
    deploy_cloud_run
    
    # Run migrations for production
    if [ "$ENVIRONMENT" == "production" ]; then
        run_migrations
    fi
    
    # Cleanup old revisions
    cleanup_revisions
fi

log_info "Deployment script completed!"
