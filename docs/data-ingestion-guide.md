# Data Ingestion Guide

This guide covers how to use the data ingestion system to fetch and store cryptocurrency price data.

## Quick Start

On first startup, the system automatically loads 2 years of daily BTC-USD data:

```bash
docker compose up -d
# Data worker automatically runs and loads historical data
```

## Manual Ingestion

### Using Make Commands

```bash
# Ingest 1 year of daily data
make ingest

# This is equivalent to:
docker-compose run --rm data-worker python cli.py ingest --days-back 365
```

### Using the CLI Directly

The data-worker container includes a CLI tool for manual ingestion:

```bash
# Basic ingestion (365 days of daily data)
docker-compose run --rm data-worker python cli.py ingest

# Specific date range
docker-compose run --rm data-worker python cli.py ingest \
    --start-date 2023-01-01 \
    --end-date 2024-01-01

# Different intervals
docker-compose run --rm data-worker python cli.py ingest --interval 1h --days-back 30
docker-compose run --rm data-worker python cli.py ingest --interval 1d --days-back 365

# Different symbol (if Yahoo Finance supports it)
docker-compose run --rm data-worker python cli.py ingest \
    --symbol ETH-USD \
    --days-back 365
```

## CLI Commands

### ingest
Fetch and load historical data from Yahoo Finance

**Options:**
- `--symbol`: Ticker symbol (default: BTC-USD)
- `--start-date`: Start date in YYYY-MM-DD format
- `--end-date`: End date in YYYY-MM-DD format
- `--days-back`: Number of days to fetch (default: 365)
- `--interval`: Data interval (1m, 5m, 15m, 30m, 1h, 1d)
- `--db-url`: Database connection string (defaults to DATABASE_URL env var)

**Examples:**
```bash
# Last year of daily data
docker-compose run --rm data-worker python cli.py ingest

# Specific date range
docker-compose run --rm data-worker python cli.py ingest \
    --start-date 2023-01-01 \
    --end-date 2024-01-01

# Hourly data for last 30 days
docker-compose run --rm data-worker python cli.py ingest \
    --days-back 30 \
    --interval 1h
```

### stats
Display database statistics

```bash
# View data coverage and ingestion stats
docker-compose run --rm data-worker python cli.py stats

# Or using Make
make db-stats
```

Output includes:
- Records per symbol/timeframe
- Date range coverage
- Ingestion job success/failure counts

### logs
Show recent ingestion job logs

```bash
# Last 10 ingestion jobs
docker-compose run --rm data-worker python cli.py logs

# Last 50 jobs
docker-compose run --rm data-worker python cli.py logs --limit 50
```

Output includes:
- Job status (success/failed)
- Records inserted
- Duration
- Error messages (if any)

### init-data
Initialize database with historical data (runs automatically on first startup)

```bash
docker-compose run --rm data-worker python cli.py init-data
```

This command:
1. Checks if data already exists
2. If not, fetches 2 years of daily BTC-USD data
3. Loads data into TimescaleDB
4. Logs the ingestion job

## Data Sources

### Yahoo Finance

The default and currently only supported data source is Yahoo Finance via the `yfinance` Python library.

**Supported Intervals:**
- `1m` - 1 minute (last 7 days only)
- `5m` - 5 minutes (last 60 days)
- `15m` - 15 minutes (last 60 days)
- `30m` - 30 minutes (last 60 days)
- `1h` - 1 hour (last 730 days)
- `1d` - 1 day (no limit)
- `1wk` - 1 week (no limit)
- `1mo` - 1 month (no limit)

**Limitations:**
- Historical minute data is limited (7-60 days depending on interval)
- Free data source, no API key required
- Rate limits apply (rarely hit during normal usage)
- Weekend/holiday gaps in data

**Supported Symbols:**
- BTC-USD (Bitcoin)
- ETH-USD (Ethereum)
- Other crypto pairs available on Yahoo Finance

## Data Schema

### Candles Table

Data is stored in the `candles` hypertable:

```sql
CREATE TABLE candles (
    time TIMESTAMPTZ NOT NULL,
    symbol VARCHAR(20) NOT NULL,
    timeframe VARCHAR(10) NOT NULL,
    open NUMERIC(20, 8) NOT NULL,
    high NUMERIC(20, 8) NOT NULL,
    low NUMERIC(20, 8) NOT NULL,
    close NUMERIC(20, 8) NOT NULL,
    volume NUMERIC(20, 8) NOT NULL,
    quote_volume NUMERIC(20, 8),
    trades_count INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (symbol, timeframe, time)
);
```

### Ingestion Log

All ingestion jobs are logged in `ingestion_log`:

```sql
CREATE TABLE ingestion_log (
    log_id UUID PRIMARY KEY,
    symbol VARCHAR(20) NOT NULL,
    timeframe VARCHAR(10) NOT NULL,
    source VARCHAR(50) NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    records_inserted INTEGER,
    records_updated INTEGER,
    records_skipped INTEGER,
    status VARCHAR(20) NOT NULL,  -- 'success', 'partial', 'failed'
    error_message TEXT,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    duration_seconds NUMERIC(10, 2)
);
```

## Idempotent Ingestion

The ingestion system uses PostgreSQL's `INSERT ... ON CONFLICT DO UPDATE` to ensure idempotency:

- Re-running ingestion for the same date range is safe
- Existing data will be updated if source data changed
- No duplicate records will be created
- Useful for backfilling gaps or refreshing data

Example:
```bash
# Run twice - second run updates existing records
docker-compose run --rm data-worker python cli.py ingest --days-back 365
docker-compose run --rm data-worker python cli.py ingest --days-back 365
```

## Checking Data Coverage

### Using the Stats Command

```bash
make db-stats
```

Output:
```
==================================================================
DATABASE STATISTICS
==================================================================

BTC-USD (1d):
  Records: 730
  Range: 2023-01-01 to 2024-12-31

BTC-USD (1h):
  Records: 720
  Range: 2024-11-25 to 2024-12-25

Ingestion Jobs:
  Total: 5
  Successful: 4
  Failed: 1
==================================================================
```

### Using SQL Queries

```sql
-- Connect to database
docker exec -it btc-bot-timescaledb psql -U postgres btc_bot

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

-- Find gaps in data
SELECT
    time,
    LEAD(time) OVER (ORDER BY time) as next_time,
    LEAD(time) OVER (ORDER BY time) - time as gap
FROM candles
WHERE symbol = 'BTC-USD' AND timeframe = '1d'
ORDER BY time;
```

## Troubleshooting

### No Data Returned

If ingestion completes but no data is returned:

1. **Check Yahoo Finance availability:**
   ```bash
   docker-compose run --rm data-worker python -c \
       "import yfinance as yf; print(yf.Ticker('BTC-USD').history(period='1d'))"
   ```

2. **Verify date range is valid:**
   - For minute data, ensure dates are within the last 7-60 days
   - For hourly data, ensure dates are within the last 730 days

3. **Check ingestion logs:**
   ```bash
   docker-compose run --rm data-worker python cli.py logs
   ```

### Ingestion Fails

Common failure reasons:

1. **Network/connectivity issues:**
   - Check Docker network: `docker network inspect btc-bot-network`
   - Verify internet connectivity from container

2. **Database connection issues:**
   - Verify TimescaleDB is running: `docker-compose ps timescaledb`
   - Check DATABASE_URL environment variable

3. **Yahoo Finance API changes:**
   - Update yfinance library: Update version in requirements.txt
   - Check yfinance GitHub for known issues

### Partial Ingestion

If status shows 'partial':

- Some data was ingested but not all
- Check error_message in ingestion_log
- May indicate Yahoo Finance returned incomplete data
- Re-run ingestion to attempt fetching missing data

## Advanced Usage

### Custom Data Sources

To add a new data source (e.g., Binance, CoinGecko):

1. Create a new fetcher class in `services/data-worker/ingest.py`:

```python
class BinanceFetcher:
    def fetch_candles(self, symbol, start, end, interval):
        # Implement Binance API fetching
        pass
```

2. Add CLI command in `services/data-worker/cli.py`:

```python
@cli.command()
def ingest_binance(...):
    # Use BinanceFetcher
    pass
```

### Scheduled Ingestion

For production use, add scheduled ingestion using cron or systemd:

```bash
# Add to crontab - daily data refresh at 2 AM
0 2 * * * cd /path/to/btc-yield-bot && docker-compose run --rm data-worker python cli.py ingest --days-back 7
```

### Bulk Loading from CSV

To load data from a custom CSV file:

```python
# services/data-worker/bulk_load.py
import pandas as pd
from ingest import DataIngester

df = pd.read_csv('my_data.csv')
# Format dataframe to match schema
# ...

ingester = DataIngester(db_url)
ingester.connect()
ingester.insert_candles(df)
ingester.disconnect()
```

## Performance Considerations

### Ingestion Speed

- Daily data: ~1000 candles/sec
- Hourly data: ~500 candles/sec
- Minute data: ~200 candles/sec

Factors affecting speed:
- Network latency to Yahoo Finance
- Database write performance
- Data volume

### Optimal Intervals

For backtesting:
- **Long-term strategies (days/weeks):** Use 1d interval
- **Short-term strategies (hours):** Use 1h interval
- **Intraday strategies:** Use 5m or 15m interval

Avoid 1m interval unless necessary:
- Very limited historical coverage (7 days)
- Large data volume
- Slower ingestion and queries

## Future Enhancements

Planned improvements:

1. **Multiple data sources:**
   - Binance API
   - CoinGecko API
   - Coinbase Pro

2. **Real-time ingestion:**
   - WebSocket connections for live data
   - Continuous ingestion daemon

3. **Data validation:**
   - Check for price anomalies
   - Validate OHLCV consistency
   - Alert on data gaps

4. **Metadata tracking:**
   - Data quality scores
   - Source reliability metrics
   - Freshness indicators

## Additional Resources

- [Yahoo Finance Python API](https://github.com/ranaroussi/yfinance)
- [TimescaleDB Documentation](https://docs.timescale.com/)
- [Database Management Guide](database-management.md)
