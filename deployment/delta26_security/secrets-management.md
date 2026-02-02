# Secrets Management Guide
## Agent Delta-26: Security Implementation

### Overview

This document outlines the secrets management approach for the Climate Data Platform, ensuring sensitive information (API keys, database credentials, encryption keys) is securely stored and accessed.

---

## Secrets Management Architecture

### 1. Environment-Based Secrets (Development)

For local development, use `.env` files that are **never committed to version control**.

```bash
# .env.example (committed to repo)
# Copy this to .env and fill in actual values

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/climate_data
REDIS_URL=redis://localhost:6379

# API Keys (use strong, unique values)
API_KEY_STANDARD=cdp_std_[generate_random_32_chars]
API_KEY_PREMIUM=cdp_prem_[generate_random_32_chars]

# JWT Secrets
JWT_SECRET=[generate_random_64_chars]
JWT_REFRESH_SECRET=[generate_random_64_chars]

# Encryption
ENCRYPTION_KEY=[generate_random_32_chars]

# External Services
SENDGRID_API_KEY=SG.xxx
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...

# Monitoring
SENTRY_DSN=https://...
```

**Security Requirements:**
- `.env` files must be in `.gitignore`
- Use different secrets for each environment
- Rotate secrets every 90 days
- Never share secrets via email or chat

---

### 2. Production Secrets Management

#### Option A: HashiCorp Vault (Recommended)

```hcl
# Vault configuration
vault secrets enable -path=secret kv-v2

# Store secrets
vault kv put secret/climate-data-platform/production \
    database_url="postgresql://..." \
    api_key_standard="cdp_std_..." \
    jwt_secret="..."

# Application integration
const Vault = require('node-vault');
const vault = Vault({ apiVersion: 'v1', endpoint: 'https://vault.internal:8200' });

async function getSecret(path) {
    const result = await vault.read(`secret/data/climate-data-platform/${path}`);
    return result.data.data;
}
```

#### Option B: AWS Secrets Manager

```javascript
// AWS Secrets Manager integration
const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');

const client = new SecretsManagerClient({ region: process.env.AWS_REGION });

async function getSecret(secretName) {
    const command = new GetSecretValueCommand({ SecretId: secretName });
    const response = await client.send(command);
    return JSON.parse(response.SecretString);
}

// Usage
const secrets = await getSecret('climate-data-platform/production');
```

#### Option C: Kubernetes Secrets

```yaml
# secrets.yaml
apiVersion: v1
kind: Secret
metadata:
  name: climate-data-platform-secrets
  namespace: production
type: Opaque
stringData:
  database-url: "postgresql://..."
  api-key-standard: "cdp_std_..."
  jwt-secret: "..."
---
# Deployment reference
apiVersion: apps/v1
kind: Deployment
spec:
  template:
    spec:
      containers:
        - name: api
          envFrom:
            - secretRef:
                name: climate-data-platform-secrets
```

---

### 3. Secret Rotation Policy

| Secret Type | Rotation Frequency | Method |
|-------------|-------------------|--------|
| API Keys | 90 days | Automated via CI/CD |
| Database Passwords | 90 days | Manual with maintenance window |
| JWT Secrets | 180 days | Blue-green deployment |
| Encryption Keys | 365 days | Key versioning |
| External Service Keys | Per provider policy | Manual |

**Rotation Procedure:**
1. Generate new secret
2. Update in secrets manager
3. Deploy application with new secret reference
4. Verify application functionality
5. Revoke old secret after 24-hour grace period

---

### 4. API Key Management

```javascript
// api-key-manager.js
const crypto = require('crypto');

class ApiKeyManager {
    constructor(secretsClient) {
        this.secrets = secretsClient;
        this.keyPrefix = {
            standard: 'cdp_std_',
            premium: 'cdp_prem_',
            enterprise: 'cdp_ent_'
        };
    }

    generateKey(tier = 'standard') {
        const prefix = this.keyPrefix[tier];
        const randomPart = crypto.randomBytes(16).toString('hex');
        return `${prefix}${randomPart}`;
    }

    async storeKey(key, metadata) {
        const keyHash = crypto.createHash('sha256').update(key).digest('hex');
        await this.secrets.store(`api-keys/${keyHash}`, {
            tier: metadata.tier,
            createdAt: new Date().toISOString(),
            expiresAt: metadata.expiresAt,
            owner: metadata.owner,
            active: true
        });
    }

    async validateKey(key) {
        const keyHash = crypto.createHash('sha256').update(key).digest('hex');
        const metadata = await this.secrets.get(`api-keys/${keyHash}`);
        
        if (!metadata || !metadata.active) {
            return { valid: false, reason: 'Key not found or inactive' };
        }
        
        if (new Date(metadata.expiresAt) < new Date()) {
            return { valid: false, reason: 'Key expired' };
        }
        
        return { valid: true, tier: metadata.tier };
    }

    async revokeKey(key) {
        const keyHash = crypto.createHash('sha256').update(key).digest('hex');
        await this.secrets.update(`api-keys/${keyHash}`, { active: false });
    }
}

module.exports = ApiKeyManager;
```

---

### 5. Database Credential Management

```javascript
// database-credentials.js
class DatabaseCredentialManager {
    constructor() {
        this.credentials = null;
        this.lastRefresh = null;
        this.refreshInterval = 3600000; // 1 hour
    }

    async getCredentials() {
        // Refresh if needed
        if (!this.credentials || this.shouldRefresh()) {
            this.credentials = await this.fetchFromVault();
            this.lastRefresh = Date.now();
        }
        return this.credentials;
    }

    shouldRefresh() {
        return Date.now() - this.lastRefresh > this.refreshInterval;
    }

    async fetchFromVault() {
        // Implementation depends on secrets manager
        const secret = await vault.read('secret/data/database/credentials');
        return {
            host: secret.data.host,
            port: secret.data.port,
            database: secret.data.database,
            user: secret.data.user,
            password: secret.data.password,
            ssl: { rejectUnauthorized: true }
        };
    }
}
```

---

### 6. Security Best Practices

#### Do's:
- ✅ Use strong, randomly generated secrets (min 32 characters)
- ✅ Store secrets in dedicated secrets management systems
- ✅ Encrypt secrets at rest and in transit
- ✅ Use least-privilege access for secrets
- ✅ Log all secret access (but not the secrets themselves)
- ✅ Rotate secrets regularly
- ✅ Use different secrets for each environment

#### Don'ts:
- ❌ Never commit secrets to version control
- ❌ Never log secrets or include them in error messages
- ❌ Never hardcode secrets in source code
- ❌ Never share secrets via insecure channels
- ❌ Never use default or weak secrets
- ❌ Never expose secrets in client-side code

---

### 7. Secret Detection

```yaml
# .github/workflows/secret-detection.yml
name: Secret Detection

on: [push, pull_request]

jobs:
  detect-secrets:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
        with:
          fetch-depth: 0

      - name: Detect secrets with GitLeaks
        uses: zricethezav/gitleaks-action@master
        with:
          config-path: .gitleaks.toml

      - name: Detect secrets with TruffleHog
        uses: trufflesecurity/trufflehog@main
        with:
          path: ./
          base: main
          head: HEAD
          extra_args: --debug --only-verified
```

---

### 8. Incident Response

If a secret is compromised:

1. **Immediate (0-15 minutes)**
   - Revoke the compromised secret
   - Rotate to new secret
   - Check access logs for unauthorized usage

2. **Short-term (15-60 minutes)**
   - Audit all systems using the secret
   - Update all dependent services
   - Notify security team

3. **Long-term (1-24 hours)**
   - Conduct post-incident review
   - Update security procedures
   - Document lessons learned
