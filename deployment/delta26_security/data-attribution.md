# Data Attribution Requirements
## Climate Data Platform

---

## Overview

The Climate Data Platform aggregates data from multiple authoritative sources. Proper attribution ensures:
- Transparency in data provenance
- Compliance with source licensing
- Credibility of research and applications
- Continued data availability

---

## General Attribution Requirements

### For All Uses

When using any data from the Climate Data Platform, you must include:

```
Data provided by Climate Data Platform (https://climate-data-platform.org)
Licensed under CC BY 4.0
```

### Format Options

**Short Format (for space-constrained applications):**
```
Data: Climate Data Platform (CC BY 4.0)
```

**Full Format (for publications and reports):**
```
Climate data provided by the Climate Data Platform 
(https://climate-data-platform.org), licensed under the 
Creative Commons Attribution 4.0 International License.
```

---

## Source-Specific Attribution

### 1. UNFCCC Data

**Source:** United Nations Framework Convention on Climate Change  
**URL:** https://unfccc.int  
**License:** Public domain (with attribution recommended)

**Required Attribution:**
```
GHG emissions data: UNFCCC (https://unfccc.int) via Climate Data Platform
```

### 2. World Bank Open Data

**Source:** The World Bank  
**URL:** https://data.worldbank.org  
**License:** CC BY 4.0

**Required Attribution:**
```
Economic indicators: World Bank Open Data (https://data.worldbank.org) 
via Climate Data Platform. CC BY 4.0.
```

### 3. Our World in Data

**Source:** Our World in Data / Global Carbon Project  
**URL:** https://ourworldindata.org  
**License:** CC BY 4.0

**Required Attribution:**
```
CO2 emissions data: Global Carbon Project via Our World in Data 
(https://ourworldindata.org) via Climate Data Platform. CC BY 4.0.
```

### 4. NOAA Climate Data

**Source:** National Oceanic and Atmospheric Administration  
**URL:** https://www.ncdc.noaa.gov  
**License:** Public domain (US government work)

**Required Attribution:**
```
Temperature data: NOAA National Centers for Environmental Information 
(https://www.ncdc.noaa.gov) via Climate Data Platform.
```

### 5. EPA Data

**Source:** U.S. Environmental Protection Agency  
**URL:** https://www.epa.gov  
**License:** Public domain (US government work)

**Required Attribution:**
```
Environmental data: U.S. EPA (https://www.epa.gov) via Climate Data Platform.
```

### 6. HUD Fair Market Rents

**Source:** U.S. Department of Housing and Urban Development  
**URL:** https://www.huduser.gov  
**License:** Public domain (US government work)

**Required Attribution:**
```
Housing cost data: HUD User (https://www.huduser.gov) via Climate Data Platform.
```

### 7. BLS Economic Data

**Source:** U.S. Bureau of Labor Statistics  
**URL:** https://www.bls.gov  
**License:** Public domain (US government work)

**Required Attribution:**
```
Economic data: U.S. Bureau of Labor Statistics (https://www.bls.gov) 
via Climate Data Platform.
```

---

## Attribution by Use Case

### Academic Publications

Include in acknowledgments or data availability section:

```
Climate and economic data for this study were obtained from the Climate 
Data Platform (https://climate-data-platform.org), which aggregates data 
from multiple sources including UNFCCC, World Bank, NOAA, and EPA. 
All data used are licensed under CC BY 4.0 unless otherwise specified.
```

### Web Applications

Include in footer or about page:

```html
<footer>
  <p>Data provided by 
    <a href="https://climate-data-platform.org">Climate Data Platform</a>
    (CC BY 4.0)
  </p>
</footer>
```

### Mobile Applications

Include in settings or about screen:

```
Data Sources:
- Climate Data Platform (climate-data-platform.org)
- UNFCCC, World Bank, NOAA, EPA

All data licensed under CC BY 4.0
```

### Visualizations and Charts

Include on or near the visualization:

```
Source: Climate Data Platform (climate-data-platform.org)
Data: UNFCCC, World Bank, NOAA
```

### Reports and Presentations

Include on title slide or in appendix:

```
Data Sources
Primary: Climate Data Platform (climate-data-platform.org)
Original Sources: UNFCCC, World Bank Open Data, NOAA, EPA
License: CC BY 4.0
```

---

## Prohibited Uses

You may NOT:

- ❌ Remove or obscure attribution
- ❌ Claim data as your own original work
- ❌ Use data without proper attribution in commercial products
- ❌ Mislead users about data sources
- ❌ Use data in ways that harm the reputation of data sources

---

## Derivative Works

When creating derivative datasets:

1. **Document changes** made to original data
2. **Maintain attribution** to original sources
3. **Share alike** under compatible license (CC BY 4.0 or CC BY-SA 4.0)
4. **Indicate** that data has been modified

Example attribution for derivative work:
```
Original data: Climate Data Platform (climate-data-platform.org)
Modified by: [Your Name/Organization]
Changes: [Description of modifications]
License: CC BY 4.0
```

---

## Automated Attribution

For applications using our API, we provide attribution metadata:

```json
{
  "attribution": {
    "platform": "Climate Data Platform",
    "url": "https://climate-data-platform.org",
    "license": "CC BY 4.0",
    "sources": [
      {
        "name": "UNFCCC",
        "url": "https://unfccc.int",
        "license": "Public Domain"
      },
      {
        "name": "World Bank",
        "url": "https://data.worldbank.org",
        "license": "CC BY 4.0"
      }
    ]
  }
}
```

---

## Questions About Attribution

For questions about proper attribution:

**Email:** attribution@climate-data-platform.org

---

## Attribution Templates

### Research Paper
```latex
\section*{Data Availability}
Climate and economic data used in this study were obtained from the 
Climate Data Platform (\url{https://climate-data-platform.org}), 
licensed under CC BY 4.0. Original data sources include UNFCCC, 
World Bank, NOAA, and EPA.
```

### Website
```html
<meta name="data-source" content="Climate Data Platform">
<link rel="data-source" href="https://climate-data-platform.org">
```

### API Response Header
```
X-Data-Attribution: Climate Data Platform (CC BY 4.0)
X-Data-Sources: UNFCCC, World Bank, NOAA, EPA
```
