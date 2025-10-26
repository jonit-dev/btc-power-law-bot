-- Migration 000: Migration System Bootstrap
-- Description: Create migration tracking system
-- Author: BTC Trading Bot Team
-- Date: 2025-10-25

-- Migration tracking table
CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    applied_at TIMESTAMPTZ DEFAULT NOW(),
    checksum VARCHAR(64)
);

COMMENT ON TABLE schema_migrations IS 'Tracks applied database migrations';

-- Insert this migration
INSERT INTO schema_migrations (version, name)
VALUES (0, '000_migration_system')
ON CONFLICT (version) DO NOTHING;
