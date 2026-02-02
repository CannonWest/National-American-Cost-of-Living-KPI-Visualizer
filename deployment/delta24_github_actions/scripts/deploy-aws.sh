#!/bin/bash
# =============================================================================
# AWS ECS Deployment Script
# =============================================================================
# This script handles deployment to AWS ECS/Fargate.
# Usage: ./deploy-aws.sh [staging|production] [--rollback]
# =============================================================================

set -e

# Configuration
AWS_REGION="${AWS_REGION:-us-east-1}"
ECR_REPOSITORY="${ECR_REPOSITORY:-bls-data-app}"
ECS_CLUSTER="${ECS_CLUSTER:-bls-data-cluster}"
ECS_SERVICE_STAGING="${ECS_SERVICE_STAGING:-bls-data-service-staging}"
ECS_SERVICE_PRODUCTION="${ECS_SERVICE_PRODUCTION:-bls-data-service-production}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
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

# Show usage
usage() {
    echo "Usage: $0 [staging|production] [--rollback]"
    echo ""
    echo "Options:"
    echo "  staging      Deploy to staging environment"
    echo "  production   Deploy to production environment"
    echo "  --rollback   Rollback to previous version"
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
    ECS_SERVICE=$ECS_SERVICE_STAGING
    TASK_FAMILY="bls-data-staging"
elif [ "$ENVIRONMENT" == "production" ]; then
    ECS_SERVICE=$ECS_SERVICE_PRODUCTION
    TASK_FAMILY="bls-data-production"
else
    log_error "Invalid environment: $ENVIRONMENT"
    usage
fi

log_info "Starting deployment to $ENVIRONMENT..."
log_info "Service: $ECS_SERVICE"
log_info "Cluster: $ECS_CLUSTER"
log_info "Region: $AWS_REGION"

# Check AWS CLI
if ! command -v aws &> /dev/null; then
    log_error "AWS CLI is not installed"
    exit 1
fi

# Check AWS credentials
if ! aws sts get-caller-identity &> /dev/null; then
    log_error "AWS credentials not configured"
    exit 1
fi

# Get AWS account ID
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
log_info "AWS Account ID: $AWS_ACCOUNT_ID"

# Rollback function
rollback() {
    log_warn "Rolling back to previous version..."
    
    # Get previous task definition
    PREVIOUS_TASK_DEF=$(aws ecs describe-services \
        --cluster $ECS_CLUSTER \
        --services $ECS_SERVICE \
        --query 'services[0].deployments[?status==`ACTIVE`].[taskDefinition]' \
        --output text | head -1)
    
    if [ -z "$PREVIOUS_TASK_DEF" ]; then
        log_error "No previous task definition found"
        exit 1
    fi
    
    log_info "Rolling back to: $PREVIOUS_TASK_DEF"
    
    # Update service with previous task definition
    aws ecs update-service \
        --cluster $ECS_CLUSTER \
        --service $ECS_SERVICE \
        --task-definition $PREVIOUS_TASK_DEF \
        --force-new-deployment
    
    # Wait for service to stabilize
    log_info "Waiting for service to stabilize..."
    aws ecs wait services-stable \
        --cluster $ECS_CLUSTER \
        --services $ECS_SERVICE
    
    log_info "Rollback completed successfully!"
}

# Deploy function
deploy() {
    log_info "Building and pushing Docker image..."
    
    # Get ECR login token
    aws ecr get-login-password --region $AWS_REGION | \
        docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com
    
    # Build image
    IMAGE_TAG=$(git rev-parse --short HEAD)-$ENVIRONMENT
    IMAGE_URI=$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPOSITORY:$IMAGE_TAG
    
    docker build \
        --build-arg NODE_ENV=$ENVIRONMENT \
        --build-arg BUILD_DATE=$(date -u +'%Y-%m-%dT%H:%M:%SZ') \
        --build-arg VCS_REF=$(git rev-parse HEAD) \
        -t $IMAGE_URI \
        -t $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPOSITORY:$ENVIRONMENT-latest \
        .
    
    # Push image
    docker push $IMAGE_URI
    docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPOSITORY:$ENVIRONMENT-latest
    
    log_info "Image pushed: $IMAGE_URI"
    
    # Get current task definition
    log_info "Getting current task definition..."
    aws ecs describe-task-definition \
        --task-definition $TASK_FAMILY \
        --query taskDefinition > task-definition.json
    
    # Update task definition with new image
    log_info "Updating task definition..."
    jq --arg IMAGE "$IMAGE_URI" \
        '.containerDefinitions[0].image = $IMAGE' \
        task-definition.json > new-task-definition.json
    
    # Register new task definition
    log_info "Registering new task definition..."
    NEW_TASK_DEF_ARN=$(aws ecs register-task-definition \
        --cli-input-json file://new-task-definition.json \
        --query 'taskDefinition.taskDefinitionArn' \
        --output text)
    
    log_info "New task definition: $NEW_TASK_DEF_ARN"
    
    # Update service
    log_info "Updating ECS service..."
    aws ecs update-service \
        --cluster $ECS_CLUSTER \
        --service $ECS_SERVICE \
        --task-definition $NEW_TASK_DEF_ARN \
        --force-new-deployment
    
    # Wait for deployment to complete
    log_info "Waiting for service to stabilize..."
    aws ecs wait services-stable \
        --cluster $ECS_CLUSTER \
        --services $ECS_SERVICE
    
    log_info "Deployment completed successfully!"
    
    # Cleanup
    rm -f task-definition.json new-task-definition.json
}

# Health check function
health_check() {
    log_info "Running health check..."
    
    # Get service URL (you'll need to configure this based on your setup)
    if [ "$ENVIRONMENT" == "staging" ]; then
        SERVICE_URL="https://staging.bls-data-app.example.com"
    else
        SERVICE_URL="https://bls-data-app.example.com"
    fi
    
    # Wait for service to be ready
    sleep 30
    
    # Health check
    for i in {1..10}; do
        STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$SERVICE_URL/health" || echo "000")
        if [ "$STATUS" == "200" ]; then
            log_info "Health check passed!"
            return 0
        fi
        log_warn "Attempt $i: Health check returned $STATUS, retrying..."
        sleep 10
    done
    
    log_error "Health check failed after 10 attempts"
    return 1
}

# Main execution
if [ "$ROLLBACK" == true ]; then
    rollback
else
    deploy
    
    # Run health check
    if ! health_check; then
        log_error "Health check failed! Consider rolling back."
        log_info "To rollback, run: $0 $ENVIRONMENT --rollback"
        exit 1
    fi
fi

log_info "Deployment script completed!"
