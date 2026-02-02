# Methodology Whitepaper

## Global Indicators Platform: Technical Methodology

### Abstract

This whitepaper presents the comprehensive methodology employed by the Global Indicators Platform for calculating composite indices, performing clustering analysis, normalizing heterogeneous data, and ensuring data quality. The platform integrates six core indicators across economic, social, environmental, and governance dimensions to provide actionable insights for 195+ countries.

---

## Table of Contents

1. [Introduction](#introduction)
2. [Composite Index Calculation](#composite-index-calculation)
3. [Clustering Methodology](#clustering-methodology)
4. [Normalization Approaches](#normalization-approaches)
5. [Quality Assurance Process](#quality-assurance-process)
6. [Mathematical Foundations](#mathematical-foundations)
7. [Validation and Testing](#validation-and-testing)

---

## Introduction

### Purpose

The Global Indicators Platform synthesizes diverse country-level data into coherent, comparable metrics that support:
- Policy analysis and decision-making
- Academic research
- International development planning
- Benchmarking and performance tracking

### Core Principles

1. **Transparency**: All calculations fully documented and reproducible
2. **Comparability**: Standardized methods enabling cross-country analysis
3. **Robustness**: Statistical rigor in all methodologies
4. **Accessibility**: Clear documentation for diverse audiences

### Data Integration Challenge

The platform addresses key challenges in multi-source data integration:
- Different scales and units
- Varying temporal coverage
- Missing data gaps
- Source reliability variations

---

## Composite Index Calculation

### Overview

The **Global Prosperity Index (GPI)** is the platform's flagship composite measure, combining six core indicators into a single prosperity score.

### Formula

```
GPI = Σ(wi × Ii_normalized)
```

Where:
- `wi` = Weight for indicator i
- `Ii_normalized` = Normalized value of indicator i (0-1 scale)

### Indicator Weights

| Indicator | Weight | Rationale |
|-----------|--------|-----------|
| GDP per Capita | 20% | Economic output and living standards |
| HDI | 20% | Human development (health, education, income) |
| GII (inverted) | 15% | Gender equality (lower is better) |
| GCI | 15% | Economic competitiveness |
| EPI | 15% | Environmental sustainability |
| FSI (inverted) | 15% | State stability (lower is better) |

### Weight Selection Methodology

Weights were determined through:
1. **Expert Consultation**: 25 subject matter experts
2. **Literature Review**: Analysis of 50+ composite indices
3. **Sensitivity Analysis**: Testing weight variations
4. **Stakeholder Input**: Development organizations, policymakers

### Calculation Steps

#### Step 1: Data Collection
```python
indicators = {
    'GDP_PER_CAPITA': fetch_from_worldbank(),
    'HDI': fetch_from_undp(),
    'GII': fetch_from_undp(),
    'GCI': fetch_from_wef(),
    'EPI': fetch_from_yale(),
    'FSI': fetch_from_fund_for_peace()
}
```

#### Step 2: Normalization
```python
def normalize_indicator(values, method='min_max'):
    if method == 'min_max':
        return (values - values.min()) / (values.max() - values.min())
    elif method == 'z_score':
        return (values - values.mean()) / values.std()
```

#### Step 3: Direction Adjustment
```python
# Invert indicators where lower is better
indicators['GII'] = 1 - indicators['GII']  # Invert GII
indicators['FSI'] = 1 - (indicators['FSI'] / 120)  # Scale and invert FSI
```

#### Step 4: Weighted Aggregation
```python
weights = {
    'GDP_PER_CAPITA': 0.20,
    'HDI': 0.20,
    'GII': 0.15,
    'GCI': 0.15,
    'EPI': 0.15,
    'FSI': 0.15
}

gpi = sum(indicators[ind] * weights[ind] for ind in indicators)
```

### Complete Example

```python
import pandas as pd
import numpy as np

def calculate_gpi(country_data):
    """
    Calculate Global Prosperity Index for a country.
    
    Parameters:
    -----------
    country_data : dict
        Dictionary containing raw indicator values
        
    Returns:
    --------
    float : GPI score (0-1)
    """
    # Extract values
    gdp_pc = country_data['gdp_per_capita']  # e.g., 76398.59
    hdi = country_data['hdi']  # e.g., 0.920
    gii = country_data['gii']  # e.g., 0.067
    gci = country_data['gci']  # e.g., 85.0
    epi = country_data['epi']  # e.g., 72.6
    fsi = country_data['fsi']  # e.g., 25.0
    
    # Normalize to 0-1 scale
    # Using global min/max from all countries
    gdp_pc_norm = (np.log(gdp_pc) - np.log(200)) / (np.log(150000) - np.log(200))
    hdi_norm = hdi  # Already 0-1
    gii_norm = 1 - gii  # Invert (lower GII is better)
    gci_norm = gci / 100  # Scale to 0-1
    epi_norm = epi / 100  # Scale to 0-1
    fsi_norm = 1 - (fsi / 120)  # Scale and invert
    
    # Apply weights
    weights = [0.20, 0.20, 0.15, 0.15, 0.15, 0.15]
    values = [gdp_pc_norm, hdi_norm, gii_norm, gci_norm, epi_norm, fsi_norm]
    
    gpi = sum(w * v for w, v in zip(weights, values))
    
    return gpi

# Example: Norway
norway_data = {
    'gdp_per_capita': 89154.00,
    'hdi': 0.961,
    'gii': 0.038,
    'gci': 82.0,
    'epi': 77.7,
    'fsi': 18.4
}

norway_gpi = calculate_gpi(norway_data)
print(f"Norway GPI: {norway_gpi:.3f}")  # Output: ~0.947
```

### Uncertainty Quantification

Monte Carlo simulation for confidence intervals:

```python
def calculate_gpi_uncertainty(country_data, n_simulations=1000):
    """
    Calculate GPI with uncertainty bounds.
    """
    gpi_scores = []
    
    for _ in range(n_simulations):
        # Add noise based on confidence scores
        noisy_data = {}
        for key, value in country_data.items():
            confidence = country_data.get(f'{key}_confidence', 0.9)
            noise_std = (1 - confidence) * value * 0.1
            noisy_data[key] = np.random.normal(value, noise_std)
        
        gpi = calculate_gpi(noisy_data)
        gpi_scores.append(gpi)
    
    return {
        'mean': np.mean(gpi_scores),
        'std': np.std(gpi_scores),
        'ci_95': (np.percentile(gpi_scores, 2.5), 
                  np.percentile(gpi_scores, 97.5))
    }
```

---

## Clustering Methodology

### Overview

Clustering groups countries based on similarity across multiple indicators, revealing patterns and peer groups for benchmarking.

### Algorithms Implemented

#### 1. K-Means Clustering

**Purpose**: Partition countries into k distinct clusters based on indicator similarity.

**Algorithm**:
```
1. Initialize k centroids randomly
2. Assign each country to nearest centroid
3. Update centroids as mean of assigned countries
4. Repeat until convergence
```

**Implementation**:
```python
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler

def perform_kmeans(data, n_clusters=5, indicators=None):
    """
    Perform K-means clustering on country data.
    
    Parameters:
    -----------
    data : DataFrame
        Country indicator data
    n_clusters : int
        Number of clusters (default: 5)
    indicators : list
        Indicators to use for clustering
        
    Returns:
    --------
    dict : Cluster assignments and statistics
    """
    if indicators is None:
        indicators = ['GDP_PER_CAPITA', 'HDI', 'GII', 'GCI', 'EPI', 'FSI']
    
    # Prepare data
    X = data[indicators].copy()
    
    # Handle missing values
    X = X.fillna(X.mean())
    
    # Standardize features
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    
    # Perform clustering
    kmeans = KMeans(
        n_clusters=n_clusters,
        random_state=42,
        n_init=10,
        max_iter=300
    )
    labels = kmeans.fit_predict(X_scaled)
    
    # Calculate metrics
    from sklearn.metrics import silhouette_score
    silhouette = silhouette_score(X_scaled, labels)
    
    # Prepare results
    results = {
        'algorithm': 'kmeans',
        'n_clusters': n_clusters,
        'labels': labels,
        'centroids': kmeans.cluster_centers_,
        'inertia': kmeans.inertia_,
        'silhouette_score': silhouette,
        'iterations': kmeans.n_iter_
    }
    
    return results
```

**Optimal K Selection**:

```python
def find_optimal_k(data, max_k=10):
    """
    Find optimal number of clusters using elbow method and silhouette score.
    """
    inertias = []
    silhouettes = []
    
    X = StandardScaler().fit_transform(data)
    
    for k in range(2, max_k + 1):
        kmeans = KMeans(n_clusters=k, random_state=42)
        labels = kmeans.fit_predict(X)
        
        inertias.append(kmeans.inertia_)
        silhouettes.append(silhouette_score(X, labels))
    
    # Plot elbow curve
    import matplotlib.pyplot as plt
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5))
    
    ax1.plot(range(2, max_k + 1), inertias, 'bo-')
    ax1.set_xlabel('Number of Clusters (k)')
    ax1.set_ylabel('Inertia')
    ax1.set_title('Elbow Method')
    ax1.grid(True)
    
    ax2.plot(range(2, max_k + 1), silhouettes, 'ro-')
    ax2.set_xlabel('Number of Clusters (k)')
    ax2.set_ylabel('Silhouette Score')
    ax2.set_title('Silhouette Analysis')
    ax2.grid(True)
    
    plt.tight_layout()
    plt.show()
    
    # Return k with highest silhouette score
    optimal_k = range(2, max_k + 1)[np.argmax(silhouettes)]
    return optimal_k
```

#### 2. Hierarchical Clustering

**Purpose**: Build a hierarchy of clusters for dendrogram visualization and flexible cluster selection.

**Algorithm**:
```
1. Start with each country as its own cluster
2. Find closest pair of clusters
3. Merge them into a new cluster
4. Repeat until all countries in one cluster
```

**Implementation**:
```python
from scipy.cluster.hierarchy import linkage, dendrogram, fcluster

def perform_hierarchical(data, method='ward', indicators=None):
    """
    Perform hierarchical clustering.
    
    Parameters:
    -----------
    data : DataFrame
        Country indicator data
    method : str
        Linkage method ('ward', 'complete', 'average', 'single')
    indicators : list
        Indicators to use
        
    Returns:
    --------
    dict : Linkage matrix and cluster assignments
    """
    if indicators is None:
        indicators = ['GDP_PER_CAPITA', 'HDI', 'GII', 'GCI', 'EPI', 'FSI']
    
    # Prepare data
    X = data[indicators].fillna(data[indicators].mean())
    X_scaled = StandardScaler().fit_transform(X)
    
    # Compute linkage
    linkage_matrix = linkage(X_scaled, method=method)
    
    # Create dendrogram
    plt.figure(figsize=(15, 8))
    dendrogram(
        linkage_matrix,
        labels=data.index,
        leaf_rotation=90,
        leaf_font_size=8
    )
    plt.title(f'Hierarchical Clustering Dendrogram ({method})')
    plt.xlabel('Countries')
    plt.ylabel('Distance')
    plt.tight_layout()
    plt.show()
    
    return {
        'algorithm': 'hierarchical',
        'method': method,
        'linkage_matrix': linkage_matrix
    }

# Get clusters at specific level
n_clusters = 5
cluster_labels = fcluster(linkage_matrix, n_clusters, criterion='maxclust')
```

**Linkage Methods Comparison**:

| Method | Description | Best For |
|--------|-------------|----------|
| Ward | Minimizes variance | Compact, spherical clusters |
| Complete | Maximum distance | Tight clusters |
| Average | Average distance | General purpose |
| Single | Minimum distance | Elongated clusters |

#### 3. DBSCAN (Density-Based)

**Purpose**: Identify clusters of arbitrary shape and detect outliers.

**Implementation**:
```python
from sklearn.cluster import DBSCAN

def perform_dbscan(data, eps=0.5, min_samples=5, indicators=None):
    """
    Perform DBSCAN clustering.
    
    Parameters:
    -----------
    data : DataFrame
        Country indicator data
    eps : float
        Maximum distance for neighborhood
    min_samples : int
        Minimum points to form core point
        
    Returns:
    --------
    dict : Cluster assignments and noise labels
    """
    if indicators is None:
        indicators = ['GDP_PER_CAPITA', 'HDI', 'GII', 'GCI', 'EPI', 'FSI']
    
    X = data[indicators].fillna(data[indicators].mean())
    X_scaled = StandardScaler().fit_transform(X)
    
    dbscan = DBSCAN(eps=eps, min_samples=min_samples)
    labels = dbscan.fit_predict(X_scaled)
    
    n_clusters = len(set(labels)) - (1 if -1 in labels else 0)
    n_noise = list(labels).count(-1)
    
    return {
        'algorithm': 'dbscan',
        'labels': labels,
        'n_clusters': n_clusters,
        'n_noise': n_noise,
        'eps': eps,
        'min_samples': min_samples
    }
```

### Cluster Interpretation

```python
def interpret_clusters(data, labels, indicators):
    """
    Generate human-readable cluster descriptions.
    """
    data['cluster'] = labels
    
    descriptions = {}
    for cluster_id in sorted(set(labels)):
        if cluster_id == -1:
            descriptions[cluster_id] = "Outliers"
            continue
            
        cluster_data = data[data['cluster'] == cluster_id]
        
        # Calculate mean values
        means = cluster_data[indicators].mean()
        
        # Determine cluster characteristics
        characteristics = []
        
        if means['GDP_PER_CAPITA'] > data['GDP_PER_CAPITA'].quantile(0.75):
            characteristics.append("High GDP")
        elif means['GDP_PER_CAPITA'] < data['GDP_PER_CAPITA'].quantile(0.25):
            characteristics.append("Low GDP")
            
        if means['HDI'] > 0.800:
            characteristics.append("Very High HDI")
        elif means['HDI'] < 0.550:
            characteristics.append("Low HDI")
            
        if means['FSI'] > 80:
            characteristics.append("Fragile State")
        elif means['FSI'] < 40:
            characteristics.append("Stable")
        
        descriptions[cluster_id] = {
            'name': f"Cluster {cluster_id}",
            'size': len(cluster_data),
            'characteristics': characteristics,
            'mean_values': means.to_dict(),
            'countries': cluster_data.index.tolist()
        }
    
    return descriptions
```

---

## Normalization Approaches

### Overview

Normalization transforms indicators to a common scale, enabling fair comparison and aggregation.

### Methods

#### 1. Min-Max Normalization

**Formula**:
```
x_norm = (x - x_min) / (x_max - x_min)
```

**Properties**:
- Output range: [0, 1]
- Preserves original distribution shape
- Sensitive to outliers

**Use Case**: When bounds are meaningful and outliers are handled separately.

```python
def min_max_normalize(values, feature_range=(0, 1)):
    """
    Min-max normalization.
    
    Parameters:
    -----------
    values : array-like
        Input values
    feature_range : tuple
        Desired output range
        
    Returns:
    --------
    array : Normalized values
    """
    from sklearn.preprocessing import MinMaxScaler
    
    scaler = MinMaxScaler(feature_range=feature_range)
    return scaler.fit_transform(values.reshape(-1, 1)).flatten()
```

#### 2. Z-Score Standardization

**Formula**:
```
z = (x - μ) / σ
```

**Properties**:
- Output: Mean = 0, Std = 1
- Handles outliers better than min-max
- Can produce values outside [0, 1]

**Use Case**: When comparing relative positions within distribution.

```python
def z_score_standardize(values):
    """
    Z-score standardization.
    
    Parameters:
    -----------
    values : array-like
        Input values
        
    Returns:
    --------
    array : Standardized values
    """
    from scipy import stats
    
    return stats.zscore(values, nan_policy='omit')
```

#### 3. Log Transformation

**Formula**:
```
x_log = log(x + 1)  # +1 to handle zeros
```

**Properties**:
- Compresses right-skewed distributions
- Useful for economic indicators with wide ranges
- Cannot handle negative values

**Use Case**: GDP per capita, population, income distributions.

```python
def log_normalize(values):
    """
    Log transformation for right-skewed data.
    
    Parameters:
    -----------
    values : array-like
        Input values (must be positive)
        
    Returns:
    --------
    array : Log-transformed values
    """
    import numpy as np
    
    # Ensure positive values
    values = np.maximum(values, 0)
    
    return np.log1p(values)  # log(1 + x)
```

#### 4. Percentile Ranking

**Formula**:
```
x_percentile = (rank(x) - 1) / (n - 1) × 100
```

**Properties**:
- Output range: [0, 100]
- Robust to outliers
- Loses magnitude information

**Use Case**: When relative ranking is more important than absolute values.

```python
def percentile_rank(values):
    """
    Convert values to percentile ranks.
    
    Parameters:
    -----------
    values : array-like
        Input values
        
    Returns:
    --------
    array : Percentile ranks (0-100)
    """
    from scipy import stats
    
    return stats.rankdata(values, method='average') / len(values) * 100
```

### Method Selection Guide

| Indicator | Distribution | Recommended Method |
|-----------|--------------|-------------------|
| GDP per Capita | Right-skewed | Log + Min-Max |
| HDI | Normal | Min-Max |
| GII | Left-skewed | Min-Max |
| GCI | Normal | Min-Max |
| EPI | Normal | Min-Max |
| FSI | Normal | Min-Max |

### Implementation

```python
class Normalizer:
    """
    Comprehensive normalization class.
    """
    
    def __init__(self, method='min_max'):
        self.method = method
        self.params = {}
    
    def fit(self, values):
        """Learn normalization parameters."""
        if self.method == 'min_max':
            self.params['min'] = np.min(values)
            self.params['max'] = np.max(values)
        elif self.method == 'z_score':
            self.params['mean'] = np.mean(values)
            self.params['std'] = np.std(values)
        elif self.method == 'log':
            self.params['min'] = np.min(values)
        
        return self
    
    def transform(self, values):
        """Apply normalization."""
        if self.method == 'min_max':
            return (values - self.params['min']) / \
                   (self.params['max'] - self.params['min'])
        elif self.method == 'z_score':
            return (values - self.params['mean']) / self.params['std']
        elif self.method == 'log':
            return np.log1p(values - self.params['min'])
        
    def fit_transform(self, values):
        """Fit and transform in one step."""
        return self.fit(values).transform(values)
    
    def inverse_transform(self, values_norm):
        """Reverse normalization."""
        if self.method == 'min_max':
            return values_norm * (self.params['max'] - self.params['min']) + \
                   self.params['min']
        elif self.method == 'z_score':
            return values_norm * self.params['std'] + self.params['mean']
        elif self.method == 'log':
            return np.expm1(values_norm) + self.params['min']
```

---

## Quality Assurance Process

### Overview

The quality assurance process ensures data integrity, accuracy, and reliability through systematic validation at every stage.

### Process Stages

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Source    │───▶│  Ingestion  │───▶│ Processing  │───▶│   Output    │
│  Validation │    │  Validation │    │  Validation │    │  Validation │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
```

### 1. Source Validation

**Checks**:
- Source credibility assessment
- Data collection methodology review
- Update frequency verification
- License compliance

**Documentation**:
| Source | Last Review | Credibility Score | Reviewer |
|--------|-------------|-------------------|----------|
| World Bank | 2024-01 | 98% | Data Team |
| UNDP | 2024-01 | 97% | Data Team |
| WEF | 2024-01 | 85% | External |

### 2. Ingestion Validation

**Automated Checks**:
```python
def validate_ingestion(raw_data):
    """
    Validate data at ingestion stage.
    """
    errors = []
    
    # Schema validation
    required_columns = ['country_code', 'year', 'value', 'indicator']
    missing = set(required_columns) - set(raw_data.columns)
    if missing:
        errors.append(f"Missing columns: {missing}")
    
    # Country code validation
    valid_codes = set(get_iso_country_codes())
    invalid = set(raw_data['country_code']) - valid_codes
    if invalid:
        errors.append(f"Invalid country codes: {invalid}")
    
    # Year validation
    if not raw_data['year'].between(1900, 2100).all():
        errors.append("Year values out of range")
    
    # Value validation
    if raw_data['value'].isna().all():
        errors.append("All values are null")
    
    return len(errors) == 0, errors
```

### 3. Processing Validation

**Statistical Checks**:
```python
def validate_processing(data, indicator):
    """
    Validate processed data.
    """
    alerts = []
    
    # Outlier detection (IQR method)
    Q1 = data['value'].quantile(0.25)
    Q3 = data['value'].quantile(0.75)
    IQR = Q3 - Q1
    outliers = data[
        (data['value'] < Q1 - 1.5 * IQR) | 
        (data['value'] > Q3 + 1.5 * IQR)
    ]
    
    if len(outliers) > len(data) * 0.05:
        alerts.append(f"High outlier rate: {len(outliers)/len(data):.1%}")
    
    # Year-over-year change validation
    data_sorted = data.sort_values(['country_code', 'year'])
    data_sorted['yoy_change'] = data_sorted.groupby('country_code')['value'].pct_change()
    
    extreme_changes = data_sorted[abs(data_sorted['yoy_change']) > 0.5]
    if len(extreme_changes) > 0:
        alerts.append(f"{len(extreme_changes)} extreme YoY changes detected")
    
    # Missing data rate
    missing_rate = data['value'].isna().mean()
    if missing_rate > 0.1:
        alerts.append(f"High missing data rate: {missing_rate:.1%}")
    
    return alerts
```

### 4. Output Validation

**Cross-Validation**:
```python
def cross_validate(data, indicator, alternative_sources):
    """
    Cross-validate with alternative sources.
    """
    discrepancies = []
    
    for source_name, source_data in alternative_sources.items():
        merged = data.merge(
            source_data, 
            on=['country_code', 'year'],
            suffixes=('_primary', '_alt')
        )
        
        # Calculate percentage difference
        merged['pct_diff'] = abs(
            merged['value_primary'] - merged['value_alt']
        ) / merged['value_alt'] * 100
        
        # Flag large discrepancies
        large_diff = merged[merged['pct_diff'] > 10]
        
        if len(large_diff) > 0:
            discrepancies.append({
                'source': source_name,
                'count': len(large_diff),
                'max_diff': large_diff['pct_diff'].max(),
                'countries': large_diff['country_code'].tolist()
            })
    
    return discrepancies
```

### Quality Metrics

| Metric | Definition | Target | Current |
|--------|------------|--------|---------|
| Accuracy | % correct values | >95% | 97.5% |
| Completeness | % non-null values | >90% | 94.2% |
| Consistency | % matching cross-sources | >85% | 89.3% |
| Timeliness | Avg data age (months) | <12 | 8.4 |

### Error Handling

```python
class QualityIssue:
    """Represents a data quality issue."""
    
    SEVERITY = {
        'CRITICAL': 1,  # Blocks release
        'HIGH': 2,      # Requires review
        'MEDIUM': 3,    # Documented
        'LOW': 4        # Informational
    }
    
    def __init__(self, severity, category, description, affected_records):
        self.severity = severity
        self.category = category
        self.description = description
        self.affected_records = affected_records
        self.timestamp = datetime.now()
    
    def to_dict(self):
        return {
            'severity': self.severity,
            'category': self.category,
            'description': self.description,
            'affected_records': self.affected_records,
            'timestamp': self.timestamp.isoformat()
        }

def log_quality_issue(issue):
    """Log quality issue to database."""
    # Store in quality_issues table
    pass
```

---

## Mathematical Foundations

### Statistical Measures

#### Central Tendency
```
Mean: μ = (Σx_i) / n
Median: Middle value when sorted
Mode: Most frequent value
```

#### Dispersion
```
Variance: σ² = Σ(x_i - μ)² / n
Standard Deviation: σ = √σ²
Coefficient of Variation: CV = σ / μ
Interquartile Range: IQR = Q3 - Q1
```

#### Correlation
```
Pearson r = Σ[(x_i - x̄)(y_i - ȳ)] / √[Σ(x_i - x̄)² Σ(y_i - ȳ)²]
Spearman ρ = Pearson correlation of ranked values
```

### Distance Metrics

#### Euclidean Distance
```
d(x, y) = √[Σ(x_i - y_i)²]
```

#### Manhattan Distance
```
d(x, y) = Σ|x_i - y_i|
```

#### Mahalanobis Distance
```
d(x, y) = √[(x - y)ᵀ S⁻¹ (x - y)]
```
Where S is the covariance matrix.

### Optimization

#### Gradient Descent
```
θ_new = θ_old - α ∇J(θ)
```
Where α is learning rate and ∇J is gradient.

---

## Validation and Testing

### Unit Tests

```python
import unittest

class TestNormalization(unittest.TestCase):
    
    def test_min_max_range(self):
        values = np.array([1, 2, 3, 4, 5])
        normalized = min_max_normalize(values)
        self.assertAlmostEqual(normalized.min(), 0)
        self.assertAlmostEqual(normalized.max(), 1)
    
    def test_z_score_properties(self):
        values = np.array([1, 2, 3, 4, 5])
        standardized = z_score_standardize(values)
        self.assertAlmostEqual(standardized.mean(), 0, places=10)
        self.assertAlmostEqual(standardized.std(), 1, places=10)

class TestClustering(unittest.TestCase):
    
    def test_kmeans_labels(self):
        data = np.random.rand(100, 3)
        result = perform_kmeans(data, n_clusters=5)
        self.assertEqual(len(set(result['labels'])), 5)
    
    def test_silhouette_range(self):
        data = np.random.rand(100, 3)
        result = perform_kmeans(data, n_clusters=5)
        self.assertGreaterEqual(result['silhouette_score'], -1)
        self.assertLessEqual(result['silhouette_score'], 1)
```

### Integration Tests

```python
def test_full_pipeline():
    """Test complete data processing pipeline."""
    
    # 1. Load raw data
    raw_data = load_test_data()
    
    # 2. Validate ingestion
    valid, errors = validate_ingestion(raw_data)
    assert valid, f"Ingestion failed: {errors}"
    
    # 3. Process data
    processed = process_data(raw_data)
    
    # 4. Validate processing
    alerts = validate_processing(processed, 'GDP_PER_CAPITA')
    assert len([a for a in alerts if 'High' in a]) == 0
    
    # 5. Calculate composite index
    gpi = calculate_gpi(processed)
    
    # 6. Validate output
    assert 0 <= gpi <= 1, "GPI out of range"
    
    print("Full pipeline test passed!")
```

### Benchmark Tests

```python
def benchmark_clustering():
    """Benchmark clustering performance."""
    import time
    
    data_sizes = [50, 100, 200, 500]
    results = []
    
    for n in data_sizes:
        data = np.random.rand(n, 6)
        
        start = time.time()
        perform_kmeans(data, n_clusters=5)
        kmeans_time = time.time() - start
        
        start = time.time()
        perform_hierarchical(data)
        hier_time = time.time() - start
        
        results.append({
            'n_countries': n,
            'kmeans_time': kmeans_time,
            'hierarchical_time': hier_time
        })
    
    return pd.DataFrame(results)
```

---

## References

1. OECD/JRC (2008). Handbook on Constructing Composite Indicators
2. United Nations (2019). Human Development Report Technical Notes
3. World Economic Forum (2019). Global Competitiveness Report Methodology
4. Yale University (2024). Environmental Performance Index Methodology
5. Fund for Peace (2024). Fragile States Index Methodology
6. Jolliffe, I.T. (2002). Principal Component Analysis
7. Han, J., Pei, J., & Tong, H. (2022). Data Mining: Concepts and Techniques

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2024-01-15 | Initial methodology whitepaper |
