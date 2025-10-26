# Database Management Guide

This guide covers database schema, backup strategies, retention policies, and common operations for the BTC Trading Bot TimescaleDB instance.

## Schema Overview

### Core Tables

#### 1. **candles** (Hypertable)
- **Purpose**: OHLCV candle data for price analysis
- **Partitioning**: Time-based (TimescaleDB hypertable)
- **Primary Key**: (symbol, timeframe, time)
- **Compression**: Data older than 7 days compressed with segment-by (symbol, timeframe)
- **Retention**: No automatic deletion (keep all historical data)

#### 2. **trades** (Hypertable)
- **Purpose**: Individual trade data for detailed analysis
- **Partitioning**: Time-based (TimescaleDB hypertable)
- **Primary Key**: (symbol, time, trade_id)
- **Compression**: Data older than 3 days compressed
- **Retention**: Auto-delete data older than 90 days

#### 3. **strategy_runs**
- **Purpose**: Metadata for backtest and paper trading sessions
- **Indexes**: status, created_at, strategy_name
- **Contains**: Configuration, metrics, run status

#### 4. **positions**
- **Purpose**: Track trading positions during runs
- **References**: strategy_runs (CASCADE delete)
- **Status**: open, closed

#### 5. **orders**
- **Purpose**: All orders placed during strategy runs
- **References**: strategy_runs (CASCADE), positions (SET NULL)
- **Status**: pending, filled, partial, cancelled, rejected

#### 6. **equity_curve** (Hypertable)
- **Purpose**: Portfolio value tracking over time
- **Partitioning**: Time-based
- **Compression**: Data older than 30 days compressed
- **Retention**: Keep all data

#### 7. **ingestion_log**
- **Purpose**: Audit trail for data ingestion jobs
- **Useful for**: Debugging ingestion issues, monitoring data freshness

### Migration System

Migrations are tracked in the `schema_migrations` table and applied automatically on container startup.

**Migration Files:**
- `000_migration_system.sql` - Bootstrap migration tracking
- `001_initial_schema.sql` - Core schema

**Adding New Migrations:**
1. Create new file: `infra/timescaledb/migrations/00X_description.sql`
2. Add to `infra/timescaledb/init.sql`
3. Rebuild TimescaleDB container

## Retention & Compression Policies

### Compression Policies (Automatic)

TimescaleDB compression reduces storage by 90%+ for historical data.

| Table | Compression After | Segment By | Order By |
|-------|-------------------|------------|----------|
| candles | 7 days | symbol, timeframe | time DESC |
| trades | 3 days | symbol | time DESC |
| equity_curve | 30 days | run_id | time DESC |

**Check Compression Stats:**
```sql
SELECT
    hypertable_name,
    compression_status,
    compressed_total_bytes,
    uncompressed_total_bytes,
    ROUND((1 - (compressed_total_bytes::float / NULLIF(uncompressed_total_bytes, 0))) * 100, 2) AS compression_ratio
FROM timescaledb_information.compressed_hypertable_stats;
```

### Retention Policies (Automatic)

| Table | Retention Period | Rationale |
|-------|------------------|-----------|
| trades | 90 days | Raw trade data has limited long-term value |
| candles | Forever | Historical price data essential for backtesting |
| equity_curve | Forever | Historical performance tracking |

**Modify Retention:**
```sql
-- Change retention period
SELECT remove_retention_policy('trades');
SELECT add_retention_policy('trades', INTERVAL '180 days');
```

## Backup Strategy

### 1. Local Development Backups

**Manual Backup (pg_dump):**
```bash
# Full database backup
docker exec btc-bot-timescaledb pg_dump -U postgres btc_bot > backup_$(date +%Y%m%d_%H%M%S).sql

# Compressed backup
docker exec btc-bot-timescaledb pg_dump -U postgres btc_bot | gzip > backup_$(date +%Y%m%d_%H%M%S).sql.gz

# Schema only (no data)
docker exec btc-bot-timescaledb pg_dump -U postgres --schema-only btc_bot > schema_backup.sql

# Data only
docker exec btc-bot-timescaledb pg_dump -U postgres --data-only btc_bot > data_backup.sql
```

**Restore from Backup:**
```bash
# Stop services
make down

# Start only database
docker-compose up -d timescaledb

# Wait for database to be ready
sleep 5

# Restore
cat backup.sql | docker exec -i btc-bot-timescaledb psql -U postgres btc_bot

# Or for compressed backups
gunzip -c backup.sql.gz | docker exec -i btc-bot-timescaledb psql -U postgres btc_bot

# Restart all services
make up
```

### 2. Volume Backups

**Backup Docker Volume:**
```bash
# Stop database to ensure consistency
docker-compose stop timescaledb

# Create volume backup
docker run --rm -v btc-yield-bot_timescaledb_data:/data -v $(pwd)/backups:/backup \
    alpine tar czf /backup/timescaledb_volume_$(date +%Y%m%d).tar.gz /data

# Restart database
docker-compose start timescaledb
```

**Restore from Volume Backup:**
```bash
# Stop and remove containers
docker-compose down

# Remove old volume
docker volume rm btc-yield-bot_timescaledb_data

# Create new volume
docker volume create btc-yield-bot_timescaledb_data

# Restore backup
docker run --rm -v btc-yield-bot_timescaledb_data:/data -v $(pwd)/backups:/backup \
    alpine tar xzf /backup/timescaledb_volume_YYYYMMDD.tar.gz -C /

# Restart services
docker-compose up -d
```

### 3. Continuous Archival (Recommended for Production)

**Using TimescaleDB continuous aggregates:**

```sql
-- Example: Daily aggregate for faster queries
CREATE MATERIALIZED VIEW candles_daily
WITH (timescaledb.continuous) AS
SELECT
    time_bucket('1 day', time) AS day,
    symbol,
    FIRST(open, time) as open,
    MAX(high) as high,
    MIN(low) as low,
    LAST(close, time) as close,
    SUM(volume) as volume
FROM candles
WHERE timeframe = '1h'
GROUP BY day, symbol;

-- Refresh policy
SELECT add_continuous_aggregate_policy('candles_daily',
    start_offset => INTERVAL '3 days',
    end_offset => INTERVAL '1 hour',
    schedule_interval => INTERVAL '1 hour');
```

### 4. Scheduled Backups (Future Enhancement)

Add to cron or systemd timer:

```bash
#!/bin/bash
# /usr/local/bin/btc-bot-backup.sh

BACKUP_DIR="/path/to/backups"
RETENTION_DAYS=30

# Create backup
docker exec btc-bot-timescaledb pg_dump -U postgres btc_bot | \
    gzip > "$BACKUP_DIR/btc_bot_$(date +%Y%m%d_%H%M%S).sql.gz"

# Clean old backups
find "$BACKUP_DIR" -name "btc_bot_*.sql.gz" -mtime +$RETENTION_DAYS -delete

# Upload to cloud storage (optional)
# aws s3 cp "$BACKUP_DIR/btc_bot_$(date +%Y%m%d_%H%M%S).sql.gz" s3://my-bucket/backups/
```

## Common Operations

### Data Ingestion

**Manual Ingestion:**
```bash
# Via Docker
docker-compose run --rm data-worker python cli.py ingest --days-back 365

# Specific date range
docker-compose run --rm data-worker python cli.py ingest \
    --start-date 2023-01-01 \
    --end-date 2024-01-01

# Different interval
docker-compose run --rm data-worker python cli.py ingest --interval 1h --days-back 30
```

**View Statistics:**
```bash
docker-compose run --rm data-worker python cli.py stats
```

**View Ingestion Logs:**
```bash
docker-compose run --rm data-worker python cli.py logs --limit 20
```

### Database Queries

**Connect to Database:**
```bash
docker exec -it btc-bot-timescaledb psql -U postgres btc_bot
```

**Useful Queries:**

```sql
-- Check data coverage
SELECT
    symbol,
    timeframe,
    COUNT(*) as records,
    MIN(time) as earliest,
    MAX(time) as latest,
    MAX(time) - MIN(time) as span
FROM candles
GROUP BY symbol, timeframe;

-- Recent candles
SELECT * FROM latest_candles;

-- Active strategy runs
SELECT * FROM active_runs;

-- Open positions
SELECT * FROM open_positions_summary;

-- Ingestion job history
SELECT
    symbol,
    timeframe,
    status,
    records_inserted,
    started_at,
    duration_seconds
FROM ingestion_log
ORDER BY started_at DESC
LIMIT 10;

-- Database size
SELECT
    pg_size_pretty(pg_database_size('btc_bot')) as db_size;

-- Table sizes
SELECT
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

### Maintenance

**Vacuum and Analyze:**
```bash
# Full vacuum (rarely needed with TimescaleDB)
docker exec btc-bot-timescaledb psql -U postgres btc_bot -c "VACUUM ANALYZE;"

# Per table
docker exec btc-bot-timescaledb psql -U postgres btc_bot -c "VACUUM ANALYZE candles;"
```

**Reindex:**
```bash
docker exec btc-bot-timescaledb psql -U postgres btc_bot -c "REINDEX TABLE candles;"
```

## Monitoring

### Key Metrics to Track

1. **Data Freshness**: Time since last ingestion
2. **Database Size**: Growth rate
3. **Query Performance**: p95, p99 latencies
4. **Compression Ratio**: Storage efficiency
5. **Failed Ingestion Jobs**: Error rate

### Monitoring Queries

```sql
-- Data freshness
SELECT
    symbol,
    timeframe,
    MAX(time) as latest_candle,
    NOW() - MAX(time) as age
FROM candles
GROUP BY symbol, timeframe;

-- Failed ingestions (last 24h)
SELECT COUNT(*)
FROM ingestion_log
WHERE status = 'failed'
  AND started_at > NOW() - INTERVAL '24 hours';

-- Compression effectiveness
SELECT
    chunk_schema || '.' || chunk_name as chunk,
    pg_size_pretty(before_compression_total_bytes) as before,
    pg_size_pretty(after_compression_total_bytes) as after,
    ROUND(100 - (after_compression_total_bytes::float / before_compression_total_bytes * 100), 2) as savings_pct
FROM timescaledb_information.compression_settings
ORDER BY before_compression_total_bytes DESC
LIMIT 10;
```

## Troubleshooting

### Issue: Data Not Ingesting

1. Check ingestion logs:
   ```bash
   docker-compose run --rm data-worker python cli.py logs
   ```

2. Check database connectivity:
   ```bash
   docker exec btc-bot-timescaledb pg_isready -U postgres
   ```

3. Verify Yahoo Finance is accessible:
   ```bash
   docker-compose run --rm data-worker python -c "import yfinance as yf; print(yf.Ticker('BTC-USD').history(period='1d'))"
   ```

### Issue: Database Running Out of Space

1. Check compression is working:
   ```sql
   SELECT * FROM timescaledb_information.compressed_hypertable_stats;
   ```

2. Manually trigger compression:
   ```sql
   CALL run_compression_policy('candles');
   ```

3. Adjust retention policies (if trades table is too large):
   ```sql
   SELECT remove_retention_policy('trades');
   SELECT add_retention_policy('trades', INTERVAL '30 days');
   ```

### Issue: Slow Queries

1. Check indexes:
   ```sql
   SELECT * FROM pg_indexes WHERE tablename = 'candles';
   ```

2. Analyze query plan:
   ```sql
   EXPLAIN ANALYZE
   SELECT * FROM candles
   WHERE symbol = 'BTC-USD' AND timeframe = '1d'
   ORDER BY time DESC LIMIT 100;
   ```

3. Update statistics:
   ```sql
   ANALYZE candles;
   ```

## Best Practices

1. **Regular Backups**: Automate daily backups with retention policy
2. **Monitor Compression**: Ensure compression policies are running
3. **Validate Ingestion**: Check for gaps in historical data
4. **Test Restores**: Periodically verify backup restoration works
5. **Document Changes**: Log all manual schema changes
6. **Version Control**: Keep migration files in git
7. **Staging Environment**: Test migrations before production

## Additional Resources

- [TimescaleDB Documentation](https://docs.timescale.com/)
- [PostgreSQL Backup Guide](https://www.postgresql.org/docs/current/backup.html)
- [TimescaleDB Compression](https://docs.timescale.com/use-timescale/latest/compression/)
