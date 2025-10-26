-- Enable TimescaleDB extension
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- Verify extension
SELECT default_version, installed_version
FROM pg_available_extensions
WHERE name = 'timescaledb';

-- Apply migrations
-- This runs in order during container initialization

-- Migration 000: Bootstrap migration system
\ir migrations/000_migration_system.sql

-- Migration 001: Initial schema
\ir migrations/001_initial_schema.sql

-- Mark migration 001 as applied
INSERT INTO schema_migrations (version, name)
VALUES (1, '001_initial_schema')
ON CONFLICT (version) DO NOTHING;
