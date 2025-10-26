-- Enable TimescaleDB extension
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- Create database schema placeholder
-- Actual schema migrations will be added in Milestone 1

-- Verify extension
SELECT default_version, installed_version
FROM pg_available_extensions
WHERE name = 'timescaledb';
