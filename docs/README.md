# Global Indicators Platform Documentation

Welcome to the comprehensive documentation for the Global Indicators Platform.

---

## Documentation Overview

This documentation suite provides complete technical and user documentation for the platform, which integrates global country indicators across economic, social, environmental, and governance dimensions.

---

## Quick Navigation

| Document | Purpose | Audience |
|----------|---------|----------|
| [API Documentation](api-documentation.md) | REST API reference, endpoints, authentication | Developers, Integrators |
| [Data Dictionary](data-dictionary.md) | Indicator definitions, sources, confidence scoring | Analysts, Researchers |
| [Methodology Whitepaper](methodology-whitepaper.md) | Technical methodology, algorithms, QA process | Data Scientists, Academics |
| [Extensibility Guide](extensibility-guide.md) | How to extend the platform | Contributors, Developers |

---

## Core Indicators

The platform tracks 6 core indicators for 195+ countries:

| Indicator | Category | Source | Update Frequency |
|-----------|----------|--------|------------------|
| GDP per Capita | Economic | World Bank | Quarterly |
| Human Development Index (HDI) | Social | UNDP | Annual |
| Gender Inequality Index (GII) | Social | UNDP | Annual |
| Global Competitiveness Index (GCI) | Economic | WEF | Annual |
| Environmental Performance Index (EPI) | Environmental | Yale/Columbia | Biennial |
| Fragile States Index (FSI) | Governance | Fund for Peace | Annual |

---

## API Quick Start

### Base URL
```
https://api.globalindicators.org/v1
```

### Authentication
```bash
curl -H "Authorization: Bearer YOUR_API_KEY" \
  https://api.globalindicators.org/v1/countries
```

### Common Endpoints

```bash
# List all countries
curl https://api.globalindicators.org/v1/countries

# Get indicator values
curl https://api.globalindicators.org/v1/indicators/GDP_PER_CAPITA/values?year=2023

# Get composite index
curl https://api.globalindicators.org/v1/composite-indices/PROSPERITY_INDEX/values

# Run clustering analysis
curl https://api.globalindicators.org/v1/clustering/analysis?algorithm=kmeans&n_clusters=5
```

---

## Documentation Structure

```
docs/
├── README.md                      # This file
├── api-documentation.md           # Complete API reference
│   ├── Authentication
│   ├── Rate Limiting
│   ├── Error Handling
│   ├── Endpoints Reference
│   ├── OpenAPI 3.0 Spec
│   └── Code Examples (Python, JS, R)
├── data-dictionary.md             # Indicator definitions
│   ├── Core Indicators (6)
│   ├── Data Sources
│   ├── Collection Methodology
│   ├── Update Frequency
│   ├── Confidence Scoring
│   └── Data Quality Framework
├── methodology-whitepaper.md      # Technical methodology
│   ├── Composite Index Calculation
│   ├── Clustering Methodology
│   ├── Normalization Approaches
│   ├── Quality Assurance Process
│   ├── Mathematical Foundations
│   └── Validation and Testing
└── extensibility-guide.md         # Platform extension guide
    ├── Adding New Indicators
    ├── Schema Modification
    ├── Testing New Data Sources
    └── Contributing Guidelines
```

---

## Key Concepts

### Composite Index

The **Global Prosperity Index** combines 6 indicators into a single score:

```
GPI = 0.20×GDP + 0.20×HDI + 0.15×(1-GII) + 0.15×GCI + 0.15×EPI + 0.15×(1-FSI)
```

### Confidence Scoring

Each data point includes a confidence score (0.00-1.00) based on:
- Source reliability (30%)
- Data completeness (25%)
- Timeliness (20%)
- Cross-validation (15%)
- Consistency (10%)

### Clustering

Countries are grouped using:
- **K-Means**: For distinct cluster assignment
- **Hierarchical**: For dendrogram visualization
- **DBSCAN**: For outlier detection

---

## Getting Help

### Support Channels

| Channel | Purpose | Response Time |
|---------|---------|---------------|
| Documentation | Self-service help | Immediate |
| GitHub Issues | Bug reports, feature requests | 24-48 hours |
| Email Support | Technical assistance | 4-8 hours |
| Community Forum | General discussion | Community |

### Contact Information

- **Documentation**: https://docs.globalindicators.org
- **API Support**: api-support@globalindicators.org
- **Status Page**: https://status.globalindicators.org
- **GitHub**: https://github.com/globalindicators/platform

---

## Contributing

We welcome contributions! See the [Extensibility Guide](extensibility-guide.md#contributing-guidelines) for:

- Setting up development environment
- Code standards
- Testing requirements
- Pull request process

---

## Version Information

| Component | Version | Last Updated |
|-----------|---------|--------------|
| Platform | 1.0.0 | 2024-01-15 |
| API | 1.0.0 | 2024-01-15 |
| Documentation | 1.0.0 | 2024-01-15 |

---

## License

This documentation is licensed under [Creative Commons BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

The platform code is licensed under [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0).

---

## Changelog

### v1.0.0 (2024-01-15)

- Initial documentation release
- Complete API documentation with OpenAPI 3.0 spec
- Data dictionary for all 6 core indicators
- Comprehensive methodology whitepaper
- Extensibility guide for contributors
