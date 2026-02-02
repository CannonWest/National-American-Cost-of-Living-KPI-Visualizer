# Data Dictionary

## Overview

This document provides comprehensive definitions for all indicators, data sources, collection methodologies, and confidence scoring used in the Global Indicators Platform.

---

## Table of Contents

1. [Core Indicators](#core-indicators)
2. [Data Sources](#data-sources)
3. [Collection Methodology](#collection-methodology)
4. [Update Frequency](#update-frequency)
5. [Confidence Scoring](#confidence-scoring)
6. [Data Quality Framework](#data-quality-framework)

---

## Core Indicators

### 1. GDP per Capita (GDP_PER_CAPITA)

**Category:** Economic  
**Unit:** Current US$  
**Frequency:** Annual  
**Source:** World Bank (World Development Indicators)

#### Definition
Gross Domestic Product divided by midyear population. GDP is the sum of gross value added by all resident producers in the economy plus any product taxes and minus any subsidies not included in the value of the products.

#### Formula
```
GDP per capita = GDP (current US$) / Population (midyear)
```

#### Methodology
- GDP is measured using expenditure approach: C + I + G + (X - M)
  - C = Household consumption expenditure
  - I = Gross capital formation
  - G = Government consumption expenditure
  - X = Exports of goods and services
  - M = Imports of goods and services

#### Data Collection
- Primary source: National accounts from statistical offices
- Conversion to US$: Market exchange rates or PPP
- Calendar year or fiscal year data standardized

#### Coverage
| Metric | Value |
|--------|-------|
| Countries covered | 195/195 (100%) |
| Years available | 1960-2023 |
| Missing data rate | <2% |

#### Interpretation
| Range | Classification |
|-------|----------------|
| >$50,000 | Very High Income |
| $15,000-$50,000 | High Income |
| $4,000-$15,000 | Upper-Middle Income |
| $1,000-$4,000 | Lower-Middle Income |
| <$1,000 | Low Income |

---

### 2. Human Development Index (HDI)

**Category:** Social  
**Unit:** Index (0-1)  
**Frequency:** Annual  
**Source:** UNDP Human Development Reports

#### Definition
A composite index measuring average achievement in three basic dimensions of human development:
1. A long and healthy life (life expectancy)
2. Knowledge (education)
3. A decent standard of living (GNI per capita)

#### Formula
```
HDI = ∛(LEI × EI × II)
```

Where:
- **LEI** (Life Expectancy Index) = (LE - 20) / (85 - 20)
  - LE = Life expectancy at birth
  - Range: 20-85 years

- **EI** (Education Index) = (√(MYS × EYS)) / 0.951
  - MYS = Mean years of schooling
  - EYS = Expected years of schooling
  - Maximum: 0.951

- **II** (Income Index) = (ln(GNIpc) - ln(100)) / (ln(75000) - ln(100))
  - GNIpc = GNI per capita (2017 PPP$)
  - Range: $100-$75,000

#### Components
| Component | Weight | Source |
|-----------|--------|--------|
| Life expectancy at birth | 1/3 | UNDESA |
| Mean years of schooling | 1/6 | Barro-Lee + UNESCO |
| Expected years of schooling | 1/6 | UNESCO |
| GNI per capita (PPP 2017) | 1/3 | World Bank + IMF |

#### Coverage
| Metric | Value |
|--------|-------|
| Countries covered | 191/195 (98%) |
| Years available | 1990-2022 |
| Missing data rate | ~5% |

#### Interpretation
| Range | Classification |
|-------|----------------|
| 0.800-1.000 | Very High Human Development |
| 0.700-0.799 | High Human Development |
| 0.550-0.699 | Medium Human Development |
| 0.000-0.549 | Low Human Development |

---

### 3. Gender Inequality Index (GII)

**Category:** Social  
**Unit:** Index (0-1, lower is better)  
**Frequency:** Annual  
**Source:** UNDP Human Development Reports

#### Definition
A composite measure reflecting inequality in achievements between women and men in three dimensions: reproductive health, empowerment, and economic activity.

#### Formula
```
GII = ∛[(1/M_F_health) × (1/M_F_empowerment) × (1/M_F_labor)]
```

Where:
- **Health Dimension:**
  - Maternal mortality ratio (MMR)
  - Adolescent birth rate (ABR, ages 15-19 years)

- **Empowerment Dimension:**
  - Share of parliamentary seats held by each sex (PR)
  - Secondary and higher education attainment (SE)

- **Labor Market Dimension:**
  - Labor force participation rate (LFPR)

#### Detailed Formula
```
GII = [ (MMR × ABR)^(1/2) × (PR_F × SE_F)^(1/2) × LFPR_F ]^(-1) / 
      [ (10 × 0.1)^(1/2) × (PR_M × SE_M)^(1/2) × LFPR_M ]^(-1)
```

#### Components
| Component | Description | Weight |
|-----------|-------------|--------|
| Maternal mortality ratio | Deaths per 100,000 live births | Health |
| Adolescent birth rate | Births per 1,000 women ages 15-19 | Health |
| Parliamentary representation | % seats held by women | Empowerment |
| Educational attainment | % with secondary+ education | Empowerment |
| Labor force participation | % economically active | Economic |

#### Coverage
| Metric | Value |
|--------|-------|
| Countries covered | 170/195 (87%) |
| Years available | 1995-2022 |
| Missing data rate | ~15% |

#### Interpretation
| Range | Classification |
|-------|----------------|
| 0.000-0.100 | Very Low Gender Inequality |
| 0.100-0.300 | Low Gender Inequality |
| 0.300-0.500 | Medium Gender Inequality |
| 0.500-1.000 | High Gender Inequality |

---

### 4. Global Competitiveness Index (GCI)

**Category:** Economic  
**Unit:** Index (0-100)  
**Frequency:** Annual  
**Source:** World Economic Forum

#### Definition
A comprehensive assessment of the competitiveness landscape of 141 economies, providing insight into the drivers of productivity and long-term economic growth.

#### Framework: 12 Pillars
```
GCI = Σ(Pillar_i × Weight_i)
```

| Pillar | Weight (Stage 1) | Weight (Stage 2) | Weight (Stage 3) |
|--------|------------------|------------------|------------------|
| Institutions | 17% | 17% | 17% |
| Infrastructure | 17% | 17% | 17% |
| ICT Adoption | 17% | 17% | 17% |
| Macroeconomic Stability | 17% | 17% | 17% |
| Health | 17% | 17% | 17% |
| Skills | 17% | 17% | 17% |
| Product Market | 0% | 17% | 17% |
| Labor Market | 0% | 17% | 17% |
| Financial System | 0% | 17% | 17% |
| Market Size | 0% | 17% | 17% |
| Business Dynamism | 0% | 0% | 17% |
| Innovation Capability | 0% | 0% | 17% |

*Weights vary by stage of development*

#### Sub-indicators (103 total)
- 65% from Executive Opinion Survey (WEF)
- 35% from international organizations (IMF, World Bank, UNESCO)

#### Coverage
| Metric | Value |
|--------|-------|
| Countries covered | 141/195 (72%) |
| Years available | 2007-2019 |
| Missing data rate | ~10% |

#### Interpretation
| Range | Classification |
|-------|----------------|
| 80-100 | Top Tier Competitiveness |
| 60-80 | High Competitiveness |
| 40-60 | Medium Competitiveness |
| 20-40 | Low Competitiveness |
| 0-20 | Very Low Competitiveness |

---

### 5. Environmental Performance Index (EPI)

**Category:** Environmental  
**Unit:** Index (0-100)  
**Frequency:** Biennial  
**Source:** Yale Center for Environmental Law & Policy

#### Definition
A global index that ranks countries on environmental health and ecosystem vitality, using 32 performance indicators across 11 issue categories.

#### Framework
```
EPI = 0.4 × Environmental Health + 0.6 × Ecosystem Vitality
```

#### Issue Categories
| Category | Indicators | Weight |
|----------|------------|--------|
| **Environmental Health (40%)** | | |
| Air Quality | 3 | 33% of EH |
| Sanitation & Drinking Water | 3 | 33% of EH |
| Heavy Metals | 2 | 17% of EH |
| Waste Management | 2 | 17% of EH |
| **Ecosystem Vitality (60%)** | | |
| Biodiversity & Habitat | 5 | 20% of EV |
| Ecosystem Services | 2 | 15% of EV |
| Fisheries | 4 | 10% of EV |
| Climate Change | 4 | 25% of EV |
| Pollution Emissions | 3 | 15% of EV |
| Agriculture | 3 | 10% of EV |
| Water Resources | 1 | 5% of EV |

#### Indicator Calculation
```
Indicator Score = (Country Value - Worst Value) / (Best Value - Worst Value) × 100
```

#### Coverage
| Metric | Value |
|--------|-------|
| Countries covered | 180/195 (92%) |
| Years available | 2002-2024 |
| Missing data rate | ~12% |

#### Interpretation
| Range | Classification |
|-------|----------------|
| 80-100 | Environmental Leaders |
| 60-80 | Good Environmental Performance |
| 40-60 | Moderate Environmental Performance |
| 20-40 | Below Average Performance |
| 0-20 | Poor Environmental Performance |

---

### 6. Fragile States Index (FSI)

**Category:** Governance  
**Unit:** Score (0-120, lower is better)  
**Frequency:** Annual  
**Source:** Fund for Peace

#### Definition
An annual ranking of 179 countries based on their levels of stability and pressures they face. Lower scores indicate greater stability.

#### Formula
```
FSI = Σ(Cohesion_i + Economic_j + Political_k + Social_l + Cross-cutting_m)
```

#### 12 Indicators (4 Tiers)
| Tier | Indicators | Description |
|------|------------|-------------|
| **Cohesion (30 points)** | | |
| Security Apparatus | 10 | Security threats and capabilities |
| Factionalized Elites | 10 | Power struggles and fragmentation |
| Group Grievance | 10 | Tensions among groups |
| **Economic (30 points)** | | |
| Economy | 10 | Economic decline and inequality |
| Economic Inequality | 10 | Uneven economic development |
| Human Flight & Brain Drain | 10 | Emigration of skilled workers |
| **Political (30 points)** | | |
| State Legitimacy | 10 | Confidence in state institutions |
| Public Services | 10 | Provision of basic services |
| Human Rights & Rule of Law | 10 | Protection of rights |
| **Social & Cross-cutting (30 points)** | | |
| Demographic Pressures | 10 | Population pressures |
| Refugees & IDPs | 10 | Displacement pressures |
| External Intervention | 10 | Foreign involvement |

#### Scoring Methodology
- Each indicator scored 0-10 by expert analysts
- Content analysis of 40+ million documents
- Machine learning algorithms process data
- Expert review and validation

#### Coverage
| Metric | Value |
|--------|-------|
| Countries covered | 179/195 (92%) |
| Years available | 2006-2024 |
| Missing data rate | ~5% |

#### Interpretation
| Range | Classification |
|-------|----------------|
| 0-40 | Very Sustainable |
| 40-60 | Stable |
| 60-80 | Warning |
| 80-100 | Alert |
| 100-120 | Very High Alert |

---

## Data Sources

### Primary Sources

| Source | Organization | Type | Reliability |
|--------|--------------|------|-------------|
| World Development Indicators | World Bank | Official | Very High |
| Human Development Reports | UNDP | Official | Very High |
| Global Competitiveness Report | WEF | Survey + Official | High |
| Environmental Performance Index | Yale/Colombia | Research | High |
| Fragile States Index | Fund for Peace | NGO | High |

### Secondary Sources

| Source | Organization | Use Case |
|--------|--------------|----------|
| UN Data | United Nations | Validation |
| IMF WEO | International Monetary Fund | Economic data |
| UNESCO Institute | UNESCO | Education data |
| WHO | World Health Organization | Health metrics |
| UN DESA | United Nations | Demographics |

### Source Reliability Matrix

| Source | Accuracy | Timeliness | Coverage | Overall |
|--------|----------|------------|----------|---------|
| World Bank | 98% | 95% | 100% | 97.7% |
| UNDP | 97% | 90% | 98% | 95.0% |
| WEF | 92% | 85% | 72% | 83.0% |
| Yale/Columbia | 94% | 80% | 92% | 88.7% |
| Fund for Peace | 90% | 95% | 92% | 92.3% |

---

## Collection Methodology

### Data Pipeline

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Source    │───▶│  Ingestion  │───▶│ Validation  │───▶│  Storage    │
│   APIs/     │    │  & Parsing  │    │  & Cleaning │    │  & Indexing │
│   Files     │    │             │    │             │    │             │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
```

### Collection Process

1. **Automated Extraction**
   - API connections to primary sources
   - Scheduled daily/weekly/monthly pulls
   - File downloads (CSV, Excel, JSON)

2. **Data Parsing**
   - Format standardization
   - Unit conversion
   - Date normalization
   - Country code mapping (ISO 3166-1 alpha-3)

3. **Validation**
   - Range checks
   - Outlier detection
   - Cross-source verification
   - Historical consistency

4. **Cleaning**
   - Missing value handling
   - Duplicate removal
   - Anomaly flagging
   - Manual review queue

5. **Storage**
   - Relational database (PostgreSQL)
   - Time-series optimization
   - Full-text search indexing
   - Backup and versioning

### Quality Checks

| Check Type | Description | Frequency |
|------------|-------------|-----------|
| Range Validation | Values within expected bounds | Real-time |
| Cross-Validation | Compare multiple sources | Weekly |
| Temporal Consistency | Year-over-year changes | Monthly |
| Completeness | Coverage percentage | Weekly |
| Anomaly Detection | Statistical outliers | Daily |

---

## Update Frequency

### By Indicator

| Indicator | Update Frequency | Lag Time | Next Update |
|-----------|------------------|----------|-------------|
| GDP per Capita | Quarterly | 3-6 months | Q1 2024 |
| HDI | Annual | 6-9 months | March 2024 |
| GII | Annual | 6-9 months | March 2024 |
| GCI | Annual (discontinued 2019) | N/A | Historical only |
| EPI | Biennial | 12 months | June 2024 |
| FSI | Annual | 3 months | June 2024 |

### Update Schedule

```
January:   FSI preliminary data
March:     HDI, GII releases
June:      EPI release, FSI final
September: GDP revisions
December:  Year-end data freeze
```

### Data Freshness Metrics

| Indicator | Median Age | 90th Percentile Age |
|-----------|------------|---------------------|
| GDP per Capita | 4 months | 12 months |
| HDI | 8 months | 15 months |
| GII | 8 months | 15 months |
| GCI | 48 months | 60 months |
| EPI | 18 months | 24 months |
| FSI | 3 months | 6 months |

---

## Confidence Scoring

### Overview

Confidence scores (0.00-1.00) indicate data reliability based on multiple factors:
- Source reliability
- Data completeness
- Timeliness
- Cross-validation results

### Confidence Score Formula

```
Confidence = (Source_Reliability × 0.30) + 
             (Completeness × 0.25) + 
             (Timeliness × 0.20) + 
             (Cross_Validation × 0.15) + 
             (Consistency × 0.10)
```

### Component Definitions

#### 1. Source Reliability (0-1)
| Source Tier | Score |
|-------------|-------|
| Official (World Bank, UN) | 0.95-1.00 |
| Research (Academic) | 0.80-0.94 |
| Survey-based (WEF) | 0.70-0.89 |
| NGO (Fund for Peace) | 0.75-0.90 |
| Estimated/Modeled | 0.50-0.74 |

#### 2. Completeness (0-1)
```
Completeness = 1 - (Missing_Values / Total_Expected_Values)
```

| Completeness | Score |
|--------------|-------|
| 100% | 1.00 |
| 95-99% | 0.90-0.99 |
| 80-94% | 0.70-0.89 |
| 60-79% | 0.50-0.69 |
| <60% | 0.00-0.49 |

#### 3. Timeliness (0-1)
```
Timeliness = 1 - min(Age_In_Months / 24, 1)
```

| Age | Score |
|-----|-------|
| <6 months | 0.90-1.00 |
| 6-12 months | 0.70-0.89 |
| 12-18 months | 0.50-0.69 |
| 18-24 months | 0.30-0.49 |
| >24 months | 0.00-0.29 |

#### 4. Cross-Validation (0-1)
```
Cross_Validation = 1 - (Discrepancy_Score)
```

Measured by comparing with alternative sources:
| Discrepancy | Score |
|-------------|-------|
| <5% difference | 0.95-1.00 |
| 5-10% difference | 0.80-0.94 |
| 10-20% difference | 0.60-0.79 |
| 20-30% difference | 0.40-0.59 |
| >30% difference | 0.00-0.39 |

#### 5. Consistency (0-1)
```
Consistency = 1 - (Anomaly_Flag_Rate)
```

Checks for:
- Sudden jumps (>3 standard deviations)
- Impossible values (negative GDP)
- Logical inconsistencies

### Confidence Score Interpretation

| Score Range | Quality Level | Usage Recommendation |
|-------------|---------------|---------------------|
| 0.90-1.00 | Excellent | Primary analysis, publications |
| 0.75-0.89 | Good | Analysis with caveats |
| 0.60-0.74 | Moderate | Trend analysis only |
| 0.40-0.59 | Low | Reference only |
| 0.00-0.39 | Poor | Exclude from analysis |

### Confidence Score Examples

| Country | Indicator | Year | Source | Completeness | Timeliness | Cross-Val | Confidence |
|---------|-----------|------|--------|--------------|------------|-----------|------------|
| USA | GDP per Capita | 2023 | World Bank | 100% | 0.95 | 0.98 | 0.98 |
| CHN | HDI | 2022 | UNDP | 100% | 0.75 | 0.90 | 0.90 |
| IND | GCI | 2019 | WEF | 95% | 0.20 | N/A | 0.62 |
| NGA | FSI | 2024 | Fund for Peace | 100% | 0.95 | 0.85 | 0.91 |
| VEN | GDP per Capita | 2023 | IMF Estimate | 80% | 0.60 | 0.50 | 0.65 |

---

## Data Quality Framework

### Quality Dimensions

| Dimension | Definition | Target |
|-----------|------------|--------|
| Accuracy | Correctness of values | >95% |
| Completeness | Coverage of expected data | >90% |
| Consistency | Uniformity across sources | >85% |
| Timeliness | Currency of data | <12 months |
| Validity | Conformance to schema | 100% |
| Uniqueness | No duplicate records | 100% |

### Quality Metrics Dashboard

```
┌─────────────────────────────────────────────────────────────────┐
│                    DATA QUALITY DASHBOARD                       │
├─────────────────────────────────────────────────────────────────┤
│ Indicator        │ Accuracy │ Complete │ Timely │ Overall │
├──────────────────┼──────────┼──────────┼────────┼─────────┤
│ GDP per Capita   │   98%    │   98%    │  92%   │  96%    │
│ HDI              │   97%    │   95%    │  85%   │  92%    │
│ GII              │   95%    │   87%    │  85%   │  89%    │
│ GCI              │   92%    │   90%    │  40%   │  74%    │
│ EPI              │   94%    │   88%    │  75%   │  86%    │
│ FSI              │   90%    │   95%    │  95%   │  93%    │
└──────────────────┴──────────┴──────────┴────────┴─────────┘
```

### Quality Assurance Process

1. **Automated Checks** (Daily)
   - Schema validation
   - Range checks
   - Statistical outlier detection

2. **Source Verification** (Weekly)
   - Cross-reference with alternative sources
   - Flag discrepancies >10%

3. **Expert Review** (Monthly)
   - Anomaly investigation
   - Methodology updates
   - Source evaluation

4. **External Audit** (Annually)
   - Third-party validation
   - Methodology review
   - Documentation update

---

## Glossary

| Term | Definition |
|------|------------|
| **Composite Index** | A single measure combining multiple indicators |
| **Confidence Score** | Reliability rating (0-1) for a data point |
| **GDP** | Gross Domestic Product - total economic output |
| **HDI** | Human Development Index - composite of health, education, income |
| **ISO 3166-1 alpha-3** | Three-letter country codes (e.g., USA, DEU) |
| **Missing Data Rate** | Percentage of expected values not available |
| **Normalization** | Process of scaling values to common range |
| **PPP** | Purchasing Power Parity - adjusted for cost of living |
| **Z-score** | Standardized value: (x - μ) / σ |

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2024-01-15 | Initial data dictionary release |
