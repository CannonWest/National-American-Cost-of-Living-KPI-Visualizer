-- =============================================================================
-- COST OF LIVING INTELLIGENCE PLATFORM - POSTGRESQL SCHEMA DESIGN
-- Schema Architect: Beta-11
-- Description: Hybrid PostgreSQL/MongoDB schema for COL analytics platform
-- =============================================================================

-- =============================================================================
-- EXTENSIONS
-- =============================================================================
-- Enable PostGIS for geographic data support
CREATE EXTENSION IF NOT EXISTS postgis;
-- Enable pg_trgm for text search capabilities
CREATE EXTENSION IF NOT EXISTS pg_trgm;
-- Enable btree_gin for advanced indexing
CREATE EXTENSION IF NOT EXISTS btree_gin;

-- =============================================================================
-- ENUMERATIONS
-- =============================================================================

-- US Census Regions
CREATE TYPE census_region AS ENUM (
    'Northeast',
    'South',
    'Midwest',
    'West'
);

-- US Census Divisions
CREATE TYPE census_division AS ENUM (
    'New England',
    'Middle Atlantic',
    'East North Central',
    'West North Central',
    'South Atlantic',
    'East South Central',
    'West South Central',
    'Mountain',
    'Pacific'
);

-- Political leaning classification
CREATE TYPE political_leaning AS ENUM (
    'Strongly Democratic',
    'Leaning Democratic',
    'Swing',
    'Leaning Republican',
    'Strongly Republican',
    'Nonpartisan'  -- For territories/districts
);

-- Cost of Living Indicator Types
CREATE TYPE indicator_type AS ENUM (
    'housing',
    'transport',
    'healthcare',
    'groceries',
    'utilities',
    'taxes',
    'education',
    'childcare',
    'entertainment',
    'overall_col'
);

-- Data Source Reliability
CREATE TYPE data_source_type AS ENUM (
    'BLS',           -- Bureau of Labor Statistics
    'Census',        -- US Census Bureau
    'HUD',           -- Housing and Urban Development
    'IRS',           -- Internal Revenue Service
    'BEA',           -- Bureau of Economic Analysis
    'Private',       -- Private data providers
    'UserSubmitted', -- Crowdsourced data
    'ML_Estimated'   -- Machine learning estimates
);

-- =============================================================================
-- TABLE: states
-- =============================================================================
-- Stores US state/territory information with geographic and demographic data

CREATE TABLE states (
    -- Primary Key: 2-letter state code (e.g., 'CA', 'NY')
    state_id CHAR(2) PRIMARY KEY,
    
    -- State name (e.g., 'California')
    name VARCHAR(100) NOT NULL,
    
    -- US Census Region
    region census_region NOT NULL,
    
    -- US Census Division
    division census_division NOT NULL,
    
    -- Geographic boundary as GeoJSON (for mapping visualization)
    geojson_boundaries JSONB,
    
    -- Geographic boundary as PostGIS geometry (for spatial queries)
    geometry GEOMETRY(MULTIPOLYGON, 4326),
    
    -- Total population (latest available)
    population INTEGER CHECK (population >= 0),
    
    -- Population density (people per square mile)
    population_density DECIMAL(10, 2) CHECK (population_density >= 0),
    
    -- Political leaning based on recent elections
    political_leaning political_leaning,
    
    -- Median household income (USD)
    median_income DECIMAL(12, 2) CHECK (median_income >= 0),
    
    -- State capital city
    capital_city VARCHAR(100),
    
    -- Land area in square miles
    land_area_sq_mi DECIMAL(12, 2),
    
    -- Timezone(s) for the state
    timezones VARCHAR(100)[],
    
    -- FIPS code for federal data integration
    fips_code CHAR(2),
    
    -- Metadata for data tracking
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Data quality score (0-100)
    data_quality_score INTEGER CHECK (data_quality_score BETWEEN 0 AND 100)
);

-- Add table comment
COMMENT ON TABLE states IS 'US states and territories with geographic boundaries and demographic data for COL analysis';

-- Add column comments
COMMENT ON COLUMN states.state_id IS '2-letter state code (e.g., CA, NY) - Primary Key';
COMMENT ON COLUMN states.name IS 'Full state name';
COMMENT ON COLUMN states.region IS 'US Census Bureau region classification';
COMMENT ON COLUMN states.division IS 'US Census Bureau division classification';
COMMENT ON COLUMN states.geojson_boundaries IS 'GeoJSON polygon data for map rendering';
COMMENT ON COLUMN states.geometry IS 'PostGIS geometry for spatial queries';
COMMENT ON COLUMN states.population IS 'Latest census or estimated population';
COMMENT ON COLUMN states.population_density IS 'Population per square mile';
COMMENT ON COLUMN states.political_leaning IS 'Political classification based on voting patterns';
COMMENT ON COLUMN states.median_income IS 'Median household income in USD';
COMMENT ON COLUMN states.capital_city IS 'State capital';
COMMENT ON COLUMN states.land_area_sq_mi IS 'Total land area in square miles';
COMMENT ON COLUMN states.timezones IS 'Array of timezones observed in state';
COMMENT ON COLUMN states.fips_code IS 'Federal Information Processing Standard code';
COMMENT ON COLUMN states.data_quality_score IS 'Overall data completeness score 0-100';

-- =============================================================================
-- TABLE: indicators
-- =============================================================================
-- Time-series data for cost of living indicators by state

CREATE TABLE indicators (
    -- Primary Key: Auto-incrementing identifier
    indicator_id SERIAL PRIMARY KEY,
    
    -- Foreign Key to states table
    state_id CHAR(2) NOT NULL REFERENCES states(state_id) ON DELETE CASCADE,
    
    -- Type of cost of living indicator
    indicator_type indicator_type NOT NULL,
    
    -- Numerical value of the indicator
    value DECIMAL(15, 4) NOT NULL,
    
    -- Unit of measurement (e.g., 'USD', 'index', 'percent')
    unit VARCHAR(50) NOT NULL,
    
    -- Date when data was collected or published
    date_collected DATE NOT NULL,
    
    -- Data source
    source data_source_type NOT NULL,
    
    -- Confidence score 0-100 based on source reliability and data quality
    confidence_score INTEGER CHECK (confidence_score BETWEEN 0 AND 100),
    
    -- Historical time-series data as JSONB array
    -- Format: [{"date": "2023-01", "value": 123.45, "confidence": 95}, ...]
    historical_data JSONB DEFAULT '[]'::jsonb,
    
    -- Year-over-year change percentage
    yoy_change_percent DECIMAL(8, 4),
    
    -- Month-over-month change percentage
    mom_change_percent DECIMAL(8, 4),
    
    -- National average for comparison at time of collection
    national_average DECIMAL(15, 4),
    
    -- State rank at time of collection
    state_rank INTEGER,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Data collection methodology notes
    methodology_notes TEXT,
    
    -- Raw data before normalization
    raw_value DECIMAL(15, 4),
    
    -- Seasonal adjustment flag
    is_seasonally_adjusted BOOLEAN DEFAULT FALSE,
    
    -- Unique constraint to prevent duplicate entries
    CONSTRAINT unique_state_indicator_date 
        UNIQUE (state_id, indicator_type, date_collected)
);

-- Add table comment
COMMENT ON TABLE indicators IS 'Time-series cost of living indicators by state with historical data';

-- Add column comments
COMMENT ON COLUMN indicators.indicator_id IS 'Unique identifier for each indicator record';
COMMENT ON COLUMN indicators.state_id IS 'Reference to states table (2-letter code)';
COMMENT ON COLUMN indicators.indicator_type IS 'Category of cost of living metric';
COMMENT ON COLUMN indicators.value IS 'Normalized indicator value';
COMMENT ON COLUMN indicators.unit IS 'Unit of measurement';
COMMENT ON COLUMN indicators.date_collected IS 'Date of data collection/publication';
COMMENT ON COLUMN indicators.source IS 'Origin of the data';
COMMENT ON COLUMN indicators.confidence_score IS 'Data reliability score 0-100';
COMMENT ON COLUMN indicators.historical_data IS 'JSON array of historical values';
COMMENT ON COLUMN indicators.yoy_change_percent IS 'Year-over-year percentage change';
COMMENT ON COLUMN indicators.mom_change_percent IS 'Month-over-month percentage change';
COMMENT ON COLUMN indicators.national_average IS 'National average at collection time';
COMMENT ON COLUMN indicators.state_rank IS 'State ranking at collection time';
COMMENT ON COLUMN indicators.methodology_notes IS 'Notes on data collection method';
COMMENT ON COLUMN indicators.raw_value IS 'Original unprocessed value';
COMMENT ON COLUMN indicators.is_seasonally_adjusted IS 'Whether value is seasonally adjusted';

-- =============================================================================
-- MATERIALIZED VIEW: rankings
-- =============================================================================
-- Pre-computed rankings and percentiles for fast query performance

CREATE MATERIALIZED VIEW rankings AS
WITH indicator_stats AS (
    -- Calculate national statistics for each indicator type and date
    SELECT 
        indicator_type,
        date_collected,
        PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY value) as national_median,
        AVG(value) as national_mean,
        MIN(value) as national_min,
        MAX(value) as national_max,
        COUNT(*) as state_count
    FROM indicators
    GROUP BY indicator_type, date_collected
),
state_percentiles AS (
    -- Calculate percentile rank for each state
    SELECT 
        i.state_id,
        i.indicator_type,
        i.date_collected,
        i.value,
        i.confidence_score,
        -- Percentile rank (0-100, higher = more expensive)
        ROUND(100.0 * PERCENT_RANK() OVER (
            PARTITION BY i.indicator_type, i.date_collected 
            ORDER BY i.value
        ), 2) as percentile_rank,
        -- National rank (1 = lowest cost)
        RANK() OVER (
            PARTITION BY i.indicator_type, i.date_collected 
            ORDER BY i.value
        ) as national_rank,
        -- Reverse rank (1 = highest cost)
        RANK() OVER (
            PARTITION BY i.indicator_type, i.date_collected 
            ORDER BY i.value DESC
        ) as cost_rank,
        s.national_median,
        s.national_mean,
        s.state_count
    FROM indicators i
    JOIN indicator_stats s 
        ON i.indicator_type = s.indicator_type 
        AND i.date_collected = s.date_collected
)
SELECT 
    state_id,
    indicator_type,
    date_collected,
    value,
    percentile_rank,
    national_rank,
    cost_rank,
    confidence_score,
    national_median,
    national_mean,
    state_count,
    -- Deviation from national median as percentage
    ROUND(((value - national_median) / NULLIF(national_median, 0)) * 100, 2) 
        as deviation_from_median_pct,
    CURRENT_TIMESTAMP as last_updated
FROM state_percentiles;

-- Create index on materialized view
CREATE UNIQUE INDEX idx_rankings_pk 
    ON rankings (state_id, indicator_type, date_collected);
CREATE INDEX idx_rankings_percentile 
    ON rankings (indicator_type, percentile_rank);
CREATE INDEX idx_rankings_national_rank 
    ON rankings (indicator_type, national_rank);

-- Add comment
COMMENT ON MATERIALIZED VIEW rankings IS 
    'Pre-computed percentiles and rankings for fast COL comparisons';

-- =============================================================================
-- MATERIALIZED VIEW: composite_col_index
-- =============================================================================
-- Overall cost of living composite index by state

CREATE MATERIALIZED VIEW composite_col_index AS
WITH latest_indicators AS (
    -- Get most recent data for each indicator type per state
    SELECT DISTINCT ON (state_id, indicator_type)
        state_id,
        indicator_type,
        value,
        confidence_score,
        date_collected
    FROM indicators
    WHERE indicator_type != 'overall_col'
    ORDER BY state_id, indicator_type, date_collected DESC
),
pivoted AS (
    -- Pivot indicators to columns
    SELECT 
        state_id,
        MAX(CASE WHEN indicator_type = 'housing' THEN value END) as housing_index,
        MAX(CASE WHEN indicator_type = 'transport' THEN value END) as transport_index,
        MAX(CASE WHEN indicator_type = 'healthcare' THEN value END) as healthcare_index,
        MAX(CASE WHEN indicator_type = 'groceries' THEN value END) as groceries_index,
        MAX(CASE WHEN indicator_type = 'utilities' THEN value END) as utilities_index,
        MAX(CASE WHEN indicator_type = 'taxes' THEN value END) as taxes_index,
        -- Average confidence score
        AVG(confidence_score) as avg_confidence,
        MAX(date_collected) as latest_date
    FROM latest_indicators
    GROUP BY state_id
),
weighted_composite AS (
    -- Calculate weighted composite index
    -- Weights: Housing 30%, Transport 15%, Healthcare 15%, 
    --          Groceries 15%, Utilities 15%, Taxes 10%
    SELECT 
        state_id,
        housing_index,
        transport_index,
        healthcare_index,
        groceries_index,
        utilities_index,
        taxes_index,
        ROUND((
            COALESCE(housing_index, 100) * 0.30 +
            COALESCE(transport_index, 100) * 0.15 +
            COALESCE(healthcare_index, 100) * 0.15 +
            COALESCE(groceries_index, 100) * 0.15 +
            COALESCE(utilities_index, 100) * 0.15 +
            COALESCE(taxes_index, 100) * 0.10
        ), 2) as composite_col_index,
        avg_confidence,
        latest_date
    FROM pivoted
)
SELECT 
    wc.*,
    -- National percentile for composite index
    ROUND(100.0 * PERCENT_RANK() OVER (ORDER BY composite_col_index), 2) 
        as composite_percentile,
    -- Overall rank (1 = lowest cost)
    RANK() OVER (ORDER BY composite_col_index) as overall_rank,
    -- Cost rank (1 = highest cost)
    RANK() OVER (ORDER BY composite_col_index DESC) as cost_tier_rank,
    CURRENT_TIMESTAMP as last_updated
FROM weighted_composite wc;

-- Create indexes
CREATE UNIQUE INDEX idx_composite_pk ON composite_col_index (state_id);
CREATE INDEX idx_composite_rank ON composite_col_index (overall_rank);
CREATE INDEX idx_composite_tier ON composite_col_index (cost_tier_rank);

COMMENT ON MATERIALIZED VIEW composite_col_index IS 
    'Weighted composite cost of living index by state with national rankings';

-- =============================================================================
-- TABLE: clusters
-- =============================================================================
-- Machine learning cluster assignments for state similarity analysis

CREATE TABLE clusters (
    -- Primary Key
    cluster_id SERIAL PRIMARY KEY,
    
    -- Human-readable cluster name
    cluster_name VARCHAR(100) NOT NULL,
    
    -- Array of state IDs in this cluster
    states_in_cluster CHAR(2)[] NOT NULL,
    
    -- Number of states in cluster
    state_count INTEGER GENERATED ALWAYS AS (
        array_length(states_in_cluster, 1)
    ) STORED,
    
    -- Detailed cluster characteristics as JSON
    cluster_characteristics JSONB NOT NULL DEFAULT '{}'::jsonb,
    
    -- Example structure for cluster_characteristics:
    -- {
    --   "avg_housing_index": 145.2,
    --   "avg_transport_index": 110.5,
    --   "dominant_region": "West",
    --   "common_traits": ["coastal", "high-income", "urban"],
    --   "centroid": [120.5, 98.3, ...],
    --   "variance_explained": 0.72
    -- }
    
    -- Elbow method outputs - k values tested
    elbow_method_k INTEGER NOT NULL,
    
    -- Silhouette score for cluster quality (0-1, higher = better)
    silhouette_score DECIMAL(4, 3) CHECK (silhouette_score BETWEEN 0 AND 1),
    
    -- Inertia (within-cluster sum of squares)
    inertia DECIMAL(15, 4),
    
    -- Algorithm used for clustering
    algorithm VARCHAR(50) DEFAULT 'kmeans',
    
    -- Feature weights used in clustering
    feature_weights JSONB DEFAULT '{}'::jsonb,
    
    -- Model version/hyperparameters
    model_params JSONB DEFAULT '{}'::jsonb,
    
    -- Whether this is the active/best cluster assignment
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Model training timestamp
    trained_at TIMESTAMP WITH TIME ZONE,
    
    -- Training dataset info
    training_data_info JSONB
);

-- Add table comment
COMMENT ON TABLE clusters IS 'ML-generated state clusters for similarity analysis and pattern discovery';

-- Add column comments
COMMENT ON COLUMN clusters.cluster_id IS 'Unique cluster identifier';
COMMENT ON COLUMN clusters.cluster_name IS 'Human-readable cluster label (e.g., High-Cost Coastal)';
COMMENT ON COLUMN clusters.states_in_cluster IS 'Array of 2-letter state codes in this cluster';
COMMENT ON COLUMN clusters.state_count IS 'Number of states (auto-computed)';
COMMENT ON COLUMN clusters.cluster_characteristics IS 'JSON with cluster statistics and traits';
COMMENT ON COLUMN clusters.elbow_method_k IS 'Optimal k value from elbow method analysis';
COMMENT ON COLUMN clusters.silhouette_score IS 'Cluster quality metric (0-1)';
COMMENT ON COLUMN clusters.inertia IS 'Within-cluster sum of squares';
COMMENT ON COLUMN clusters.algorithm IS 'Clustering algorithm used';
COMMENT ON COLUMN clusters.feature_weights IS 'Feature importance weights';
COMMENT ON COLUMN clusters.model_params IS 'Hyperparameters and model config';
COMMENT ON COLUMN clusters.is_active IS 'Whether this is the current best model';
COMMENT ON COLUMN clusters.trained_at IS 'When the model was trained';
COMMENT ON COLUMN clusters.training_data_info IS 'Metadata about training dataset';

-- =============================================================================
-- INDEXES FOR PERFORMANCE
-- =============================================================================

-- States table indexes
CREATE INDEX idx_states_region ON states (region);
CREATE INDEX idx_states_division ON states (division);
CREATE INDEX idx_states_political ON states (political_leaning);
CREATE INDEX idx_states_population ON states (population DESC);
CREATE INDEX idx_states_geometry ON states USING GIST (geometry);
CREATE INDEX idx_states_geojson ON states USING GIN (geojson_boundaries);

-- GIN index for JSONB queries on states
CREATE INDEX idx_states_geojson_gin ON states USING GIN (geojson_boundaries jsonb_path_ops);

-- Indicators table indexes
CREATE INDEX idx_indicators_state ON indicators (state_id);
CREATE INDEX idx_indicators_type ON indicators (indicator_type);
CREATE INDEX idx_indicators_date ON indicators (date_collected DESC);
CREATE INDEX idx_indicators_state_type ON indicators (state_id, indicator_type);
CREATE INDEX idx_indicators_type_date ON indicators (indicator_type, date_collected DESC);
CREATE INDEX idx_indicators_confidence ON indicators (confidence_score DESC);
CREATE INDEX idx_indicators_composite ON indicators (state_id, indicator_type, date_collected DESC);

-- GIN index for historical_data JSONB
CREATE INDEX idx_indicators_historical ON indicators USING GIN (historical_data);

-- Partial index for high-confidence data only
CREATE INDEX idx_indicators_high_confidence ON indicators (state_id, indicator_type, value)
    WHERE confidence_score >= 80;

-- Clusters table indexes
CREATE INDEX idx_clusters_name ON clusters (cluster_name);
CREATE INDEX idx_clusters_active ON clusters (is_active) WHERE is_active = TRUE;
CREATE INDEX idx_clusters_silhouette ON clusters (silhouette_score DESC);
CREATE INDEX idx_clusters_k ON clusters (elbow_method_k);

-- GIN index for cluster characteristics
CREATE INDEX idx_clusters_characteristics ON clusters USING GIN (cluster_characteristics);

-- Index for states_in_cluster array (for finding clusters containing a state)
CREATE INDEX idx_clusters_states ON clusters USING GIN (states_in_cluster);

-- =============================================================================
-- FUNCTIONS AND TRIGGERS
-- =============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_states_updated_at 
    BEFORE UPDATE ON states 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_indicators_updated_at 
    BEFORE UPDATE ON indicators 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clusters_updated_at 
    BEFORE UPDATE ON clusters 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Function to refresh materialized views
CREATE OR REPLACE FUNCTION refresh_col_rankings()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY rankings;
    REFRESH MATERIALIZED VIEW CONCURRENTLY composite_col_index;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION refresh_col_rankings() IS 
    'Refreshes all COL ranking materialized views concurrently';

-- =============================================================================
-- VIEWS FOR COMMON QUERIES
-- =============================================================================

-- View: State summary with latest indicators
CREATE VIEW state_summary AS
SELECT 
    s.state_id,
    s.name,
    s.region,
    s.division,
    s.population,
    s.median_income,
    s.political_leaning,
    cci.composite_col_index,
    cci.composite_percentile,
    cci.overall_rank,
    cci.housing_index,
    cci.transport_index,
    cci.healthcare_index,
    cci.groceries_index,
    cci.utilities_index,
    cci.taxes_index,
    cci.latest_date as data_date
FROM states s
LEFT JOIN composite_col_index cci ON s.state_id = cci.state_id;

COMMENT ON VIEW state_summary IS 
    'Combined view of state demographics with latest COL indices';

-- View: Indicator trends over time
CREATE VIEW indicator_trends AS
SELECT 
    state_id,
    indicator_type,
    date_collected,
    value,
    yoy_change_percent,
    mom_change_percent,
    national_average,
    state_rank,
    CASE 
        WHEN yoy_change_percent > 5 THEN 'Rapid Increase'
        WHEN yoy_change_percent > 2 THEN 'Moderate Increase'
        WHEN yoy_change_percent > -2 THEN 'Stable'
        WHEN yoy_change_percent > -5 THEN 'Moderate Decrease'
        ELSE 'Rapid Decrease'
    END as trend_classification
FROM indicators
ORDER BY state_id, indicator_type, date_collected DESC;

COMMENT ON VIEW indicator_trends IS 
    'Time-series view of indicator changes with trend classification';

-- =============================================================================
-- ROW-LEVEL SECURITY (Optional - for multi-tenant scenarios)
-- =============================================================================

-- Enable RLS on tables
ALTER TABLE states ENABLE ROW LEVEL SECURITY;
ALTER TABLE indicators ENABLE ROW LEVEL SECURITY;
ALTER TABLE clusters ENABLE ROW LEVEL SECURITY;

-- Create policy for read access (allow all for public data)
CREATE POLICY states_read_policy ON states
    FOR SELECT TO PUBLIC
    USING (true);

CREATE POLICY indicators_read_policy ON indicators
    FOR SELECT TO PUBLIC
    USING (true);

CREATE POLICY clusters_read_policy ON clusters
    FOR SELECT TO PUBLIC
    USING (true);

-- =============================================================================
-- SAMPLE DATA INSERTION (Optional - for testing)
-- =============================================================================

-- Insert sample states (commented out - enable as needed)
/*
INSERT INTO states (state_id, name, region, division, population, population_density, political_leaning, median_income, capital_city, fips_code) VALUES
('CA', 'California', 'West', 'Pacific', 39538223, 253.7, 'Leaning Democratic', 84907, 'Sacramento', '06'),
('TX', 'Texas', 'South', 'West South Central', 29145505, 111.6, 'Leaning Republican', 67404, 'Austin', '48'),
('NY', 'New York', 'Northeast', 'Middle Atlantic', 20201249, 420.1, 'Strongly Democratic', 75323, 'Albany', '36'),
('FL', 'Florida', 'South', 'South Atlantic', 21538187, 400.0, 'Swing', 61777, 'Tallahassee', '12');
*/

-- =============================================================================
-- END OF SCHEMA DEFINITION
-- =============================================================================
