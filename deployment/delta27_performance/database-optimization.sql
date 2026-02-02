-- ============================================
-- Database Optimization for US Economic Indicators Dashboard
-- Performance Optimization - Indexing & Query Tuning
-- 
-- Author: Agent Delta-27 (Performance Optimizer)
-- Version: 1.0.0
-- ============================================

-- ============================================
-- 1. INDEX CREATION
-- ============================================

-- Primary indexes for rankings queries
CREATE INDEX IF NOT EXISTS idx_economic_data_state_id 
ON economic_data(state_id);

CREATE INDEX IF NOT EXISTS idx_economic_data_year 
ON economic_data(year);

CREATE INDEX IF NOT EXISTS idx_economic_data_indicator_type 
ON economic_data(indicator_type);

-- Composite indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_economic_data_state_year 
ON economic_data(state_id, year);

CREATE INDEX IF NOT EXISTS idx_economic_data_indicator_year 
ON economic_data(indicator_type, year);

CREATE INDEX IF NOT EXISTS idx_economic_data_state_indicator_year 
ON economic_data(state_id, indicator_type, year);

-- For ranking queries (most common)
CREATE INDEX IF NOT EXISTS idx_economic_data_indicator_year_value 
ON economic_data(indicator_type, year, value DESC);

-- For time series queries
CREATE INDEX IF NOT EXISTS idx_economic_data_state_indicator_year_ts 
ON economic_data(state_id, indicator_type, year DESC);

-- State table indexes
CREATE INDEX IF NOT EXISTS idx_states_region 
ON states(region);

CREATE INDEX IF NOT EXISTS idx_states_division 
ON states(division);

-- Cluster data indexes
CREATE INDEX IF NOT EXISTS idx_clusters_year_method 
ON clusters(year, method);

CREATE INDEX IF NOT EXISTS idx_cluster_memberships_cluster 
ON cluster_memberships(cluster_id);

CREATE INDEX IF NOT EXISTS idx_cluster_memberships_state 
ON cluster_memberships(state_id);

-- Historical trends indexes
CREATE INDEX IF NOT EXISTS idx_historical_trends_indicator 
ON historical_trends(indicator_type);

CREATE INDEX IF NOT EXISTS idx_historical_trends_period 
ON historical_trends(period);

-- Search indexes (for text search)
CREATE INDEX IF NOT EXISTS idx_states_name_trgm 
ON states USING gin (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_indicators_name_trgm 
ON indicators USING gin (name gin_trgm_ops);

-- ============================================
-- 2. QUERY OPTIMIZATION EXAMPLES
-- ============================================

-- Optimized ranking query
-- Before: Full table scan
-- After: Uses idx_economic_data_indicator_year_value
EXPLAIN ANALYZE
SELECT 
    s.state_code,
    s.name as state_name,
    ed.value,
    RANK() OVER (ORDER BY ed.value DESC) as rank
FROM economic_data ed
JOIN states s ON ed.state_id = s.id
WHERE ed.indicator_type = 'gdp'
  AND ed.year = 2024
ORDER BY ed.value DESC;

-- Optimized state detail query with multiple indicators
-- Uses idx_economic_data_state_year
EXPLAIN ANALYZE
SELECT 
    indicator_type,
    year,
    value,
    unit
FROM economic_data
WHERE state_id = 'CA'
  AND year BETWEEN 2020 AND 2024
ORDER BY year DESC, indicator_type;

-- Optimized historical time series query
-- Uses idx_economic_data_state_indicator_year_ts
EXPLAIN ANALYZE
SELECT 
    year,
    value
FROM economic_data
WHERE state_id = 'CA'
  AND indicator_type = 'unemployment'
  AND year BETWEEN 2010 AND 2024
ORDER BY year DESC;

-- Optimized cluster query
EXPLAIN ANALYZE
SELECT 
    s.state_code,
    s.name,
    cm.cluster_id,
    c.centroid_values
FROM cluster_memberships cm
JOIN states s ON cm.state_id = s.id
JOIN clusters c ON cm.cluster_id = c.id
WHERE c.year = 2024
  AND c.method = 'kmeans'
ORDER BY cm.cluster_id, s.name;

-- ============================================
-- 3. MATERIALIZED VIEWS FOR COMMON QUERIES
-- ============================================

-- Materialized view for latest rankings (refreshed hourly)
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_latest_rankings AS
SELECT 
    ed.indicator_type,
    ed.year,
    s.state_code,
    s.name as state_name,
    ed.value,
    ed.unit,
    RANK() OVER (
        PARTITION BY ed.indicator_type, ed.year 
        ORDER BY ed.value DESC
    ) as rank
FROM economic_data ed
JOIN states s ON ed.state_id = s.id
WHERE ed.year = (SELECT MAX(year) FROM economic_data)
ORDER BY ed.indicator_type, rank;

CREATE UNIQUE INDEX idx_mv_latest_rankings 
ON mv_latest_rankings(indicator_type, state_code);

CREATE INDEX idx_mv_latest_rankings_indicator_rank 
ON mv_latest_rankings(indicator_type, rank);

-- Refresh command (run hourly via cron)
-- REFRESH MATERIALIZED VIEW CONCURRENTLY mv_latest_rankings;

-- Materialized view for state summaries
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_state_summaries AS
SELECT 
    s.id as state_id,
    s.state_code,
    s.name,
    s.region,
    s.population,
    (SELECT value FROM economic_data 
     WHERE state_id = s.id AND indicator_type = 'gdp' 
     ORDER BY year DESC LIMIT 1) as latest_gdp,
    (SELECT value FROM economic_data 
     WHERE state_id = s.id AND indicator_type = 'unemployment' 
     ORDER BY year DESC LIMIT 1) as latest_unemployment,
    (SELECT value FROM economic_data 
     WHERE state_id = s.id AND indicator_type = 'population' 
     ORDER BY year DESC LIMIT 1) as latest_population
FROM states s;

CREATE UNIQUE INDEX idx_mv_state_summaries 
ON mv_state_summaries(state_id);

-- Materialized view for yearly aggregates
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_yearly_aggregates AS
SELECT 
    indicator_type,
    year,
    AVG(value) as avg_value,
    MIN(value) as min_value,
    MAX(value) as max_value,
    STDDEV(value) as stddev_value,
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY value) as median_value
FROM economic_data
GROUP BY indicator_type, year
ORDER BY indicator_type, year DESC;

CREATE UNIQUE INDEX idx_mv_yearly_aggregates 
ON mv_yearly_aggregates(indicator_type, year);

-- ============================================
-- 4. CONNECTION POOLING CONFIGURATION (PgBouncer)
-- ============================================

-- PostgreSQL settings for connection pooling
ALTER SYSTEM SET max_connections = '200';
ALTER SYSTEM SET shared_buffers = '256MB';
ALTER SYSTEM SET effective_cache_size = '1GB';
ALTER SYSTEM SET work_mem = '8MB';
ALTER SYSTEM SET maintenance_work_mem = '64MB';

-- Connection pool sizing formula:
-- max_connections = (CPU cores * 2) + effective_spindle_count
-- For 4 cores, SSD storage: (4 * 2) + 4 = 12 connections per pool

-- PgBouncer configuration (pgbouncer.ini)
-- [databases]
-- us_econ_db = host=localhost port=5432 dbname=us_econ_db
--
-- [pgbouncer]
-- listen_port = 6432
-- listen_addr = 127.0.0.1
-- auth_type = md5
-- auth_file = /etc/pgbouncer/userlist.txt
--
-- pool_mode = transaction
-- max_client_conn = 1000
-- default_pool_size = 20
-- min_pool_size = 5
-- reserve_pool_size = 5
-- reserve_pool_timeout = 3
-- max_db_connections = 50
-- max_user_connections = 50
-- server_idle_timeout = 600
-- server_lifetime = 3600
-- server_connect_timeout = 15
-- query_timeout = 0
-- query_wait_timeout = 120
-- client_idle_timeout = 0
-- client_login_timeout = 60

-- ============================================
-- 5. QUERY PLANNING & STATISTICS
-- ============================================

-- Update statistics for query planner
ANALYZE economic_data;
ANALYZE states;
ANALYZE clusters;
ANALYZE cluster_memberships;

-- Set statistics targets for better query planning
ALTER TABLE economic_data ALTER COLUMN state_id SET STATISTICS 1000;
ALTER TABLE economic_data ALTER COLUMN indicator_type SET STATISTICS 1000;
ALTER TABLE economic_data ALTER COLUMN year SET STATISTICS 100;

-- Create extended statistics for correlated columns
CREATE STATISTICS IF NOT EXISTS stats_econ_data_state_indicator 
ON state_id, indicator_type 
FROM economic_data;

CREATE STATISTICS IF NOT EXISTS stats_econ_data_indicator_year 
ON indicator_type, year 
FROM economic_data;

ANALYZE economic_data;

-- ============================================
-- 6. PARTITIONING (for large historical tables)
-- ============================================

-- Partition economic_data by year for tables > 100M rows
-- CREATE TABLE economic_data_partitioned (
--     LIKE economic_data INCLUDING ALL
-- ) PARTITION BY RANGE (year);

-- Create partitions for each year
-- CREATE TABLE economic_data_2020 PARTITION OF economic_data_partitioned
--     FOR VALUES FROM (2020) TO (2021);
-- CREATE TABLE economic_data_2021 PARTITION OF economic_data_partitioned
--     FOR VALUES FROM (2021) TO (2022);
-- CREATE TABLE economic_data_2022 PARTITION OF economic_data_partitioned
--     FOR VALUES FROM (2022) TO (2023);
-- CREATE TABLE economic_data_2023 PARTITION OF economic_data_partitioned
--     FOR VALUES FROM (2023) TO (2024);
-- CREATE TABLE economic_data_2024 PARTITION OF economic_data_partitioned
--     FOR VALUES FROM (2024) TO (2025);

-- ============================================
-- 7. READ REPLICA SETUP
-- ============================================

-- Primary database configuration (postgresql.conf)
-- wal_level = replica
-- max_wal_senders = 10
-- max_replication_slots = 10
-- hot_standby = on

-- Create replication user
-- CREATE USER replicator WITH REPLICATION ENCRYPTED PASSWORD 'secure_password';

-- pg_hba.conf entry for replica
-- host replication replicator replica_ip/32 md5

-- Replica database setup
-- 1. Take base backup: pg_basebackup -h primary -D /var/lib/postgresql/data -U replicator -P -v
-- 2. Create recovery.conf:
--    standby_mode = 'on'
--    primary_conninfo = 'host=primary_host port=5432 user=replicator password=secure_password'
--    trigger_file = '/tmp/postgresql.trigger'

-- Application read replica routing
-- Use separate connection pool for read queries
-- Read queries -> Replica (port 5433)
-- Write queries -> Primary (port 5432)

-- ============================================
-- 8. PERFORMANCE MONITORING QUERIES
-- ============================================

-- Check index usage
SELECT 
    schemaname,
    tablename,
    indexname,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY idx_scan DESC;

-- Check table statistics
SELECT 
    schemaname,
    tablename,
    n_tup_ins,
    n_tup_upd,
    n_tup_del,
    n_live_tup,
    n_dead_tup,
    last_vacuum,
    last_autovacuum,
    last_analyze
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY n_live_tup DESC;

-- Check slow queries (requires pg_stat_statements extension)
SELECT 
    query,
    calls,
    total_time,
    mean_time,
    rows
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 20;

-- Check active connections
SELECT 
    datname,
    usename,
    state,
    count(*)
FROM pg_stat_activity
GROUP BY datname, usename, state;

-- Check lock waits
SELECT 
    blocked_locks.pid AS blocked_pid,
    blocked_activity.usename AS blocked_user,
    blocking_locks.pid AS blocking_pid,
    blocking_activity.usename AS blocking_user,
    blocked_activity.query AS blocked_statement,
    blocking_activity.query AS blocking_statement
FROM pg_catalog.pg_locks blocked_locks
JOIN pg_catalog.pg_stat_activity blocked_activity ON blocked_activity.pid = blocked_locks.pid
JOIN pg_catalog.pg_locks blocking_locks 
    ON blocking_locks.locktype = blocked_locks.locktype
    AND blocking_locks.relation = blocked_locks.relation
    AND blocking_locks.pid != blocked_locks.pid
JOIN pg_catalog.pg_stat_activity blocking_activity ON blocking_activity.pid = blocking_locks.pid
WHERE NOT blocked_locks.granted;

-- Check buffer cache hit ratio
SELECT 
    sum(heap_blks_hit) / (sum(heap_blks_hit) + sum(heap_blks_read)) as cache_hit_ratio
FROM pg_statio_user_tables;

-- ============================================
-- 9. MAINTENANCE PROCEDURES
-- ============================================

-- Vacuum and analyze (run daily)
VACUUM ANALYZE economic_data;
VACUUM ANALYZE states;
VACUUM ANALYZE clusters;

-- Reindex (run weekly during low traffic)
-- REINDEX INDEX CONCURRENTLY idx_economic_data_state_indicator_year;

-- Refresh materialized views (run hourly)
-- REFRESH MATERIALIZED VIEW CONCURRENTLY mv_latest_rankings;
-- REFRESH MATERIALIZED VIEW CONCURRENTLY mv_state_summaries;

-- Update table statistics (run after bulk loads)
-- ANALYZE economic_data;

-- ============================================
-- 10. QUERY OPTIMIZATION TIPS
-- ============================================

-- Use EXPLAIN ANALYZE to check query plans
-- Look for:
-- - Seq Scan on large tables (should use Index Scan)
-- - High actual vs estimated rows (update statistics)
-- - Nested Loop joins on large tables (consider hash join)
-- - Sort operations (consider adding index)

-- Example of forcing index usage
-- SET enable_seqscan = off;  -- For testing only

-- Example of parallel query execution
SET max_parallel_workers_per_gather = 4;

-- Example of work_mem for large sorts
SET work_mem = '64MB';  -- For current session only

-- ============================================
-- END OF DATABASE OPTIMIZATION SCRIPT
-- ============================================
