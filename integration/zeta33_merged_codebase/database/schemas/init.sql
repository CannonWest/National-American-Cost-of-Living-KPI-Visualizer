-- Cost of Living Platform Database Schema
-- Agent Zeta-33 Integration Layer
-- PostgreSQL Database Initialization

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- CORE TABLES
-- ============================================================================

-- States table
CREATE TABLE IF NOT EXISTS states (
    id VARCHAR(2) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    fips_code VARCHAR(2),
    region VARCHAR(50) NOT NULL,
    division VARCHAR(50),
    population BIGINT,
    population_density DECIMAL(10, 2),
    median_age DECIMAL(4, 1),
    political_leaning VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Cost indicators table
CREATE TABLE IF NOT EXISTS indicators (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    category VARCHAR(50) NOT NULL,
    description TEXT,
    unit VARCHAR(50),
    source VARCHAR(100),
    update_frequency VARCHAR(50),
    min_value DECIMAL(10, 2),
    max_value DECIMAL(10, 2),
    national_average DECIMAL(10, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- State cost data (time series)
CREATE TABLE IF NOT EXISTS state_cost_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    state_id VARCHAR(2) REFERENCES states(id),
    year INTEGER NOT NULL,
    quarter INTEGER,
    cost_index DECIMAL(8, 2),
    median_income INTEGER,
    unemployment_rate DECIMAL(5, 2),
    quality_of_life_score DECIMAL(3, 1),
    housing_median_price INTEGER,
    housing_median_rent INTEGER,
    tax_state_rate DECIMAL(5, 2),
    tax_property_rate DECIMAL(5, 2),
    healthcare_index DECIMAL(8, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(state_id, year, quarter)
);

-- ============================================================================
-- CLUSTER TABLES
-- ============================================================================

-- ML-generated clusters
CREATE TABLE IF NOT EXISTS clusters (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    centroid_cost_index DECIMAL(8, 2),
    centroid_median_income INTEGER,
    centroid_quality_of_life DECIMAL(3, 1),
    characteristics TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Cluster memberships
CREATE TABLE IF NOT EXISTS cluster_memberships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cluster_id VARCHAR(100) REFERENCES clusters(id),
    state_id VARCHAR(2) REFERENCES states(id),
    distance_to_centroid DECIMAL(8, 4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(cluster_id, state_id)
);

-- ============================================================================
-- FORECAST TABLES
-- ============================================================================

-- Forecast data
CREATE TABLE IF NOT EXISTS forecasts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    state_id VARCHAR(2) REFERENCES states(id),
    year INTEGER NOT NULL,
    scenario VARCHAR(50) NOT NULL DEFAULT 'base',
    cost_index DECIMAL(8, 2),
    ci_80_lower DECIMAL(8, 2),
    ci_80_upper DECIMAL(8, 2),
    ci_95_lower DECIMAL(8, 2),
    ci_95_upper DECIMAL(8, 2),
    cpi_inflation DECIMAL(5, 2),
    wage_growth_pct DECIMAL(5, 2),
    housing_starts_index DECIMAL(8, 2),
    interest_rate DECIMAL(5, 2),
    population_change_pct DECIMAL(5, 2),
    model_version VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(state_id, year, scenario)
);

-- ============================================================================
-- ANOMALY TABLES
-- ============================================================================

-- Detected anomalies
CREATE TABLE IF NOT EXISTS anomalies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    state_id VARCHAR(2) REFERENCES states(id),
    anomaly_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    severity_score INTEGER,
    indicator VARCHAR(50),
    current_value DECIMAL(10, 2),
    expected_value DECIMAL(10, 2),
    deviation_percent DECIMAL(8, 2),
    z_score DECIMAL(8, 2),
    time_period VARCHAR(20),
    explanation_hypothesis TEXT,
    related_events TEXT[],
    confidence DECIMAL(4, 3),
    detection_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    acknowledged BOOLEAN DEFAULT FALSE
);

-- ============================================================================
-- INSIGHT TABLES
-- ============================================================================

-- Generated insights
CREATE TABLE IF NOT EXISTS insights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    insight_type VARCHAR(50) NOT NULL,
    headline VARCHAR(500) NOT NULL,
    explanation TEXT,
    data_point VARCHAR(100),
    data_value DECIMAL(12, 2),
    percent_change DECIMAL(8, 2),
    trend_direction VARCHAR(20),
    category VARCHAR(50),
    priority VARCHAR(20),
    related_states VARCHAR(2)[],
    tags VARCHAR(50)[],
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP
);

-- ============================================================================
-- USER TABLES
-- ============================================================================

-- User preferences
CREATE TABLE IF NOT EXISTS user_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id VARCHAR(100) NOT NULL UNIQUE,
    preferred_states VARCHAR(2)[],
    preferred_indicators VARCHAR(50)[],
    notification_settings JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_state_cost_data_state_year 
    ON state_cost_data(state_id, year);

CREATE INDEX IF NOT EXISTS idx_state_cost_data_year 
    ON state_cost_data(year);

CREATE INDEX IF NOT EXISTS idx_forecasts_state_scenario 
    ON forecasts(state_id, scenario);

CREATE INDEX IF NOT EXISTS idx_anomalies_state 
    ON anomalies(state_id);

CREATE INDEX IF NOT EXISTS idx_anomalies_severity 
    ON anomalies(severity);

CREATE INDEX IF NOT EXISTS idx_insights_type 
    ON insights(insight_type);

CREATE INDEX IF NOT EXISTS idx_insights_priority 
    ON insights(priority);

CREATE INDEX IF NOT EXISTS idx_cluster_memberships_cluster 
    ON cluster_memberships(cluster_id);

CREATE INDEX IF NOT EXISTS idx_cluster_memberships_state 
    ON cluster_memberships(state_id);

-- ============================================================================
-- SEED DATA
-- ============================================================================

-- Insert all 50 states
INSERT INTO states (id, name, region, population) VALUES
('AL', 'Alabama', 'southeast', 5024279),
('AK', 'Alaska', 'west', 733391),
('AZ', 'Arizona', 'west', 7151502),
('AR', 'Arkansas', 'south', 3011524),
('CA', 'California', 'west', 39538223),
('CO', 'Colorado', 'west', 5773714),
('CT', 'Connecticut', 'northeast', 3605944),
('DE', 'Delaware', 'south', 989948),
('FL', 'Florida', 'southeast', 21538187),
('GA', 'Georgia', 'southeast', 10711908),
('HI', 'Hawaii', 'west', 1455271),
('ID', 'Idaho', 'west', 1839106),
('IL', 'Illinois', 'midwest', 12812508),
('IN', 'Indiana', 'midwest', 6785528),
('IA', 'Iowa', 'midwest', 3190369),
('KS', 'Kansas', 'midwest', 2937880),
('KY', 'Kentucky', 'south', 4505836),
('LA', 'Louisiana', 'south', 4657757),
('ME', 'Maine', 'northeast', 1362359),
('MD', 'Maryland', 'south', 6177224),
('MA', 'Massachusetts', 'northeast', 7001399),
('MI', 'Michigan', 'midwest', 10037261),
('MN', 'Minnesota', 'midwest', 5737915),
('MS', 'Mississippi', 'south', 2961279),
('MO', 'Missouri', 'midwest', 6196810),
('MT', 'Montana', 'west', 1084225),
('NE', 'Nebraska', 'midwest', 1961504),
('NV', 'Nevada', 'west', 3104614),
('NH', 'New Hampshire', 'northeast', 1377529),
('NJ', 'New Jersey', 'northeast', 9288994),
('NM', 'New Mexico', 'west', 2117522),
('NY', 'New York', 'northeast', 20201249),
('NC', 'North Carolina', 'southeast', 10439388),
('ND', 'North Dakota', 'midwest', 779094),
('OH', 'Ohio', 'midwest', 11799448),
('OK', 'Oklahoma', 'south', 3959353),
('OR', 'Oregon', 'west', 4237256),
('PA', 'Pennsylvania', 'northeast', 13002700),
('RI', 'Rhode Island', 'northeast', 1097379),
('SC', 'South Carolina', 'southeast', 5118425),
('SD', 'South Dakota', 'midwest', 886667),
('TN', 'Tennessee', 'south', 6910840),
('TX', 'Texas', 'southwest', 29145505),
('UT', 'Utah', 'west', 3271616),
('VT', 'Vermont', 'northeast', 643077),
('VA', 'Virginia', 'south', 8631393),
('WA', 'Washington', 'west', 7705281),
('WV', 'West Virginia', 'south', 1793716),
('WI', 'Wisconsin', 'midwest', 5893718),
('WY', 'Wyoming', 'west', 576851)
ON CONFLICT (id) DO NOTHING;

-- Insert indicators
INSERT INTO indicators (id, name, category, description, unit, source, update_frequency, min_value, max_value, national_average) VALUES
('cost_index', 'Cost of Living Index', 'cost', 'Overall cost of living relative to national average (100)', 'index', 'C2ER', 'quarterly', 84.5, 185.0, 100.0),
('median_income', 'Median Household Income', 'income', 'Median annual household income', 'USD', 'Census Bureau', 'annual', 45000, 95000, 70784),
('unemployment_rate', 'Unemployment Rate', 'employment', 'Percentage of labor force unemployed', '%', 'BLS', 'monthly', 2.0, 15.0, 4.5),
('housing_affordability', 'Housing Affordability Index', 'housing', 'Measure of housing affordability', 'index', 'C2ER', 'quarterly', 30, 120, 100),
('quality_of_life', 'Quality of Life Score', 'quality_of_life', 'Overall quality of life rating', 'score', 'Multiple', 'annual', 5.0, 9.0, 7.0),
('education_index', 'Education Index', 'education', 'Educational attainment and quality', 'index', 'NCES', 'annual', 60, 120, 100),
('healthcare_index', 'Healthcare Index', 'healthcare', 'Healthcare cost and quality', 'index', 'CMS', 'annual', 80, 130, 100),
('tax_burden', 'Overall Tax Burden', 'taxes', 'Combined state and local tax burden', '%', 'Tax Foundation', 'annual', 6.0, 15.0, 10.0)
ON CONFLICT (id) DO NOTHING;

-- Insert sample clusters
INSERT INTO clusters (id, name, description, centroid_cost_index, centroid_median_income, centroid_quality_of_life, characteristics) VALUES
('cluster_high_cost_coastal', 'High Cost Coastal States', 'States with high cost of living and coastal access', 145.0, 82000, 7.9, ARRAY['High cost of living', 'High median income', 'Coastal location', 'Strong job markets']),
('cluster_affordable_growth', 'Affordable Growth States', 'States with affordable living and strong economic growth', 92.0, 65000, 7.1, ARRAY['Affordable housing', 'Strong job growth', 'Business friendly', 'In-migration']),
('cluster_rust_belt', 'Rust Belt States', 'Traditional manufacturing states with lower costs', 88.0, 55000, 6.8, ARRAY['Lower cost of living', 'Manufacturing heritage', 'Aging population'])
ON CONFLICT (id) DO NOTHING;
