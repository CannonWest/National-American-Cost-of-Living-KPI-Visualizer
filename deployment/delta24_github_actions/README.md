# CI/CD Pipeline for BLS Data Application

This directory contains the complete CI/CD pipeline configuration for the BLS Data Application, including GitHub Actions workflows, cloud deployment configurations, and deployment scripts.

## 📁 Directory Structure

```
delta24_github_actions/
├── .github/
│   └── workflows/
│       ├── ci.yml              # Continuous Integration workflow
│       ├── cd.yml              # Continuous Deployment workflow
│       └── data-freshness.yml  # Data freshness monitoring
├── aws-ecs/
│   ├── task-definition-staging.json
│   ├── task-definition-production.json
│   ├── ecs-service-staging.json
│   ├── ecs-service-production.json
│   ├── appspec-staging.json
│   ├── appspec-production.json
│   ├── iam-roles.json
│   └── secrets-manager.json
├── gcp-cloudrun/
│   ├── service-staging.yaml
│   ├── service-production.yaml
│   ├── cloudbuild-staging.yaml
│   ├── cloudbuild-production.yaml
│   └── iam-roles.yaml
├── scripts/
│   ├── check-data-freshness.js
│   ├── validate-data-quality.js
│   ├── deploy-aws.sh
│   └── deploy-gcp.sh
├── Dockerfile
├── .dockerignore
└── README.md
```

## 🔧 CI Pipeline (ci.yml)

The CI pipeline runs on every pull request and push to main/develop branches.

### Jobs:

1. **Lint & Format**
   - ESLint code linting
   - Prettier format checking
   - TypeScript type checking

2. **Unit Tests**
   - Jest test execution
   - Code coverage reporting (Codecov)
   - Test result artifacts

3. **Integration Tests**
   - Database integration tests
   - Redis integration tests
   - End-to-end API testing

4. **Security Scanning**
   - npm audit for dependency vulnerabilities
   - Trivy container image scanning
   - CodeQL analysis
   - GitLeaks secret detection

5. **Build Verification**
   - Production build
   - Bundle size analysis
   - Build artifact generation

6. **E2E Tests**
   - Playwright browser tests
   - Critical user journey testing

## 🚀 CD Pipeline (cd.yml)

The CD pipeline handles deployment to staging and production environments.

### Deployment Flow:

**Staging:**
1. Triggered on merge to `develop` branch
2. Build and push Docker image to ECR
3. Run database migrations
4. Deploy to ECS Fargate
5. Health check verification

**Production:**
1. Triggered on release tag creation
2. Full test suite execution
3. Database backup before migration
4. Blue/Green deployment with CodeDeploy
5. Gradual traffic shift
6. Smoke tests
7. Full traffic promotion

### Rollback:

Manual rollback via workflow dispatch:
```bash
gh workflow run cd.yml -f environment=production -f rollback=true
```

## 📊 Data Freshness Workflow (data-freshness.yml)

Daily monitoring of BLS data freshness and quality.

### Checks:

1. **BLS API Health**
   - API availability check
   - Response time monitoring

2. **Data Freshness**
   - CPI data freshness
   - Employment data freshness
   - Wage data freshness

3. **Data Quality**
   - Completeness validation
   - Range validation
   - Temporal continuity

### Alerts:

- Slack notifications on stale data
- PagerDuty alerts on critical failures
- GitHub Issues for tracking

## ☁️ AWS ECS/Fargate Deployment

### Prerequisites:

1. Create ECR repository:
```bash
aws ecr create-repository --repository-name bls-data-app
```

2. Create ECS cluster:
```bash
aws ecs create-cluster --cluster-name bls-data-cluster
```

3. Create Secrets in Secrets Manager:
```bash
aws secretsmanager create-secret \
  --name bls-data/production/database-url \
  --secret-string "your-database-url"
```

4. Create IAM roles:
```bash
# See aws-ecs/iam-roles.json for role definitions
```

### Deployment:

```bash
# Using GitHub Actions
gh workflow run cd.yml -f environment=staging

# Using deployment script
./scripts/deploy-aws.sh staging
```

## ☁️ GCP Cloud Run Deployment

### Prerequisites:

1. Enable APIs:
```bash
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable secretmanager.googleapis.com
```

2. Create Artifact Registry:
```bash
gcloud artifacts repositories create bls-data-app \
  --repository-format=docker \
  --location=us-central1
```

3. Create Secrets:
```bash
echo -n "your-database-url" | gcloud secrets create production-database-url --data-file=-
```

4. Create service accounts:
```bash
# See gcp-cloudrun/iam-roles.yaml for configuration
```

### Deployment:

```bash
# Using Cloud Build
gcloud builds submit --config=gcp-cloudrun/cloudbuild-staging.yaml

# Using deployment script
./scripts/deploy-gcp.sh staging
```

## 🔐 Environment Variables & Secrets

### Required Secrets (GitHub):

| Secret | Description |
|--------|-------------|
| `AWS_ACCESS_KEY_ID` | AWS access key |
| `AWS_SECRET_ACCESS_KEY` | AWS secret key |
| `DATABASE_URL` | Database connection string |
| `BLS_API_KEY` | BLS API registration key |
| `REDIS_URL` | Redis connection string |
| `JWT_SECRET` | JWT signing secret |
| `SLACK_WEBHOOK_URL` | Slack webhook for notifications |
| `CODECOV_TOKEN` | Codecov upload token |

### Required Secrets (AWS Secrets Manager):

- `bls-data/production/database-url`
- `bls-data/staging/database-url`
- `bls-data/bls-api-key`
- `bls-data/production/redis-url`
- `bls-data/staging/redis-url`
- `bls-data/production/jwt-secret`
- `bls-data/staging/jwt-secret`

### Required Secrets (GCP Secret Manager):

- `production-database-url`
- `staging-database-url`
- `bls-api-key`
- `production-redis-url`
- `staging-redis-url`
- `production-jwt-secret`
- `staging-jwt-secret`

## 🐳 Docker

### Build:

```bash
docker build -t bls-data-app:latest .
```

### Run locally:

```bash
docker run -p 3000:3000 \
  -e DATABASE_URL=your-db-url \
  -e BLS_API_KEY=your-api-key \
  bls-data-app:latest
```

## 📈 Monitoring & Observability

### CloudWatch (AWS):
- Container metrics
- Application logs
- Custom dashboards

### Cloud Monitoring (GCP):
- Request metrics
- Error reporting
- Custom metrics

### Health Endpoints:
- `/health` - Basic health check
- `/api/health` - API health check
- `/api/metrics` - Prometheus metrics

## 🔄 Rollback Procedures

### AWS ECS:

```bash
# Via GitHub Actions
gh workflow run cd.yml -f environment=production -f rollback=true

# Via AWS CLI
aws ecs update-service \
  --cluster bls-data-cluster \
  --service bls-data-service-production \
  --task-definition bls-data-production:PREVIOUS_REVISION \
  --force-new-deployment
```

### GCP Cloud Run:

```bash
# Via deployment script
./scripts/deploy-gcp.sh production --rollback

# Via gcloud CLI
gcloud run services update-traffic bls-data-app-production \
  --to-revisions PREVIOUS_REVISION=100 \
  --region=us-central1
```

## 📝 License

Copyright (c) 2024 - All rights reserved.
