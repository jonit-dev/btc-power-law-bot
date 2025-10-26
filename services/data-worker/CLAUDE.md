# Data Worker - Historical Data Ingestion Service

## Purpose

The data-worker service is responsible for fetching historical cryptocurrency price data from Yahoo Finance and storing it in TimescaleDB. It provides a CLI for manual data operations and automatically initializes the database with 1+ years of BTC historical data on first startup.

**Key Responsibilities:**
- Fetch OHLCV (Open, High, Low, Close, Volume) candlestick data from Yahoo Finance
- Store historical price data in TimescaleDB hypertables
- Prevent duplicate data ingestion
- Log all ingestion jobs for auditing
- Provide statistics on stored data
- Support multiple symbols and timeframes

## Technology Stack

- **Python 3.11** - Programming language
- **yfinance 0.2.35** - Yahoo Finance API wrapper
- **Click 8.1.7** - CLI framework
- **Pandas 2.1.4** - Data manipulation
- **psycopg2-binary 2.9.9** - PostgreSQL driver
- **SQLAlchemy 2.0.25** - Database toolkit
- **structlog 24.1.0** - Structured logging

## Project Structure

```
services/data-worker/
├── cli.py               # Click-based CLI commands (200+ lines)
├── ingest.py            # DataIngester class (300+ lines)
├── requirements.txt     # Python dependencies
└── Dockerfile           # Container definition
```

## File Locations

All paths are relative to `/home/joao/projects/btc-yield-bot/services/data-worker/`:

- CLI entry point: `cli.py`
- Data ingestion logic: `ingest.py`
- Dependencies: `requirements.txt`
- Docker: `Dockerfile`

## Core Components

### cli.py

**Purpose:** Command-line interface for data operations

**Main Commands:**

1. **`init-data`** - Automatic initialization (runs on startup)
   - Ingests 365 days of BTC data at 1h interval
   - Used by docker-compose to populate database
   - Runs once and exits

2. **`ingest`** - Manual data ingestion
   - Options: `--symbol`, `--interval`, `--start-date`, `--end-date`, `--days-back`
   - Flexible date range selection
   - Prevents duplicates

3. **`stats`** - Display database statistics
   - Shows row counts by symbol and timeframe
   - Latest candle timestamps
   - Total records

4. **`logs`** - View ingestion job logs
   - Shows recent ingestion jobs
   - Displays status, row counts, errors
   - Ordered by creation time

**Implementation Details:**

```python
import click
import os
from ingest import DataIngester

@click.group()
def cli():
    """BTC Trading Bot - Data Worker CLI"""
    pass

@cli.command()
@click.option('--symbol', default='BTC-USD', help='Trading symbol')
@click.option('--interval', default='1h', help='Candle interval')
@click.option('--days-back', default=365, help='Days to fetch')
def init_data(symbol, interval, days_back):
    """Initialize database with historical data"""
    ingester = DataIngester(os.getenv("DATABASE_URL"))
    ingester.ingest_symbol(symbol, interval, days_back=days_back)
```

### ingest.py

**Purpose:** Data ingestion logic and Yahoo Finance integration

**Key Class: DataIngester**

```python
class DataIngester:
    def __init__(self, database_url: str):
        self.database_url = database_url
        self.logger = structlog.get_logger()

    def fetch_yahoo_data(self, symbol: str, interval: str, start: str, end: str):
        """Fetch data from Yahoo Finance using yfinance"""

    def ingest_symbol(self, symbol: str, interval: str, start_date=None, end_date=None, days_back=None):
        """Main ingestion method"""

    def check_duplicates(self, symbol: str, timeframe: str, times: list):
        """Check if data already exists in database"""
```

**Features:**
- Batch insertion using `psycopg2.execute_values()` for performance
- Duplicate detection before insertion
- Structured logging with timestamps and context
- Error handling and retry logic
- Job tracking in `ingestion_log` table

**Supported Intervals:**

| Interval | Description | Yahoo Finance Limitation |
|----------|-------------|--------------------------|
| `1m`     | 1 minute    | Last 7 days only         |
| `5m`     | 5 minutes   | Last 60 days only        |
| `15m`    | 15 minutes  | Last 60 days only        |
| `30m`    | 30 minutes  | Last 60 days only        |
| `1h`     | 1 hour      | Last 730 days (2 years)  |
| `1d`     | 1 day       | No limit                 |

**Important:** Yahoo Finance imposes data availability limits. Requesting data outside these windows will return empty results.

## Dependencies

### requirements.txt

```
yfinance==0.2.35           # Yahoo Finance API wrapper
pandas==2.1.4              # Data manipulation
numpy==1.26.3              # Numerical operations
psycopg2-binary==2.9.9     # PostgreSQL driver
sqlalchemy==2.0.25         # Database toolkit
click==8.1.7               # CLI framework
python-dotenv==1.0.0       # .env file loading
pytz==2023.3               # Timezone support
structlog==24.1.0          # Structured logging
```

**Key Libraries:**

- **yfinance:** Download market data from Yahoo Finance
- **pandas:** Transform and manipulate time-series data
- **click:** Build user-friendly CLI
- **structlog:** Structured, contextual logging
- **psycopg2:** High-performance PostgreSQL driver

## Environment Configuration

### Required Environment Variables

Set in `.env` (project root):

```bash
# Database connection string
DATABASE_URL=postgresql://postgres:postgres@timescaledb:5432/btc_bot
```

**Format:**
```
postgresql://<user>:<password>@<host>:<port>/<database>
```

## Development Setup

### Install Dependencies

```bash
cd services/data-worker
pip install -r requirements.txt
```

### Running Locally (Without Docker)

```bash
# Make sure TimescaleDB is running
docker-compose up timescaledb

# Set environment variable
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/btc_bot

# Run CLI
python cli.py --help
python cli.py init-data
python cli.py ingest --symbol BTC-USD --interval 1h --days-back 365
python cli.py stats
```

### Running with Docker (Recommended)

```bash
# From project root
docker-compose up data-worker

# Or run specific command
docker-compose run data-worker python cli.py stats
docker-compose exec data-worker python cli.py logs
```

## Docker Configuration

### Dockerfile

```dockerfile
FROM python:3.11-slim

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Default command (shows help)
CMD ["python", "cli.py", "--help"]
```

### Docker Compose Integration

From `docker-compose.yml`:

```yaml
data-worker:
  build:
    context: ./services/data-worker
    dockerfile: Dockerfile
  container_name: btc-bot-data-worker
  environment:
    DATABASE_URL: postgresql://${POSTGRES_USER:-postgres}:${POSTGRES_PASSWORD:-postgres}@timescaledb:5432/${POSTGRES_DB:-btc_bot}
  depends_on:
    timescaledb:
      condition: service_healthy  # Waits for DB to be ready
  volumes:
    - ./services/data-worker:/app  # Live code sync
  networks:
    - btc-bot-network
  command: python cli.py init-data
  restart: "no"  # Run once and exit
```

**Key Points:**
- Runs `init-data` command on startup
- `restart: "no"` - Runs once, then exits (not a long-running service)
- Waits for TimescaleDB to be healthy before starting
- Volume mounting for development

## CLI Usage

### Initialize Database

```bash
# Automatic (runs in docker-compose)
docker-compose up data-worker

# Manual
docker-compose run data-worker python cli.py init-data

# Custom parameters
docker-compose run data-worker python cli.py init-data \
  --symbol BTC-USD \
  --interval 1h \
  --days-back 730
```

**Default Behavior:**
- Symbol: `BTC-USD`
- Interval: `1h`
- Days back: `365` (1 year)

### Manual Ingestion

```bash
# Ingest with days-back
docker-compose exec data-worker python cli.py ingest \
  --symbol BTC-USD \
  --interval 1h \
  --days-back 365

# Ingest with specific date range
docker-compose exec data-worker python cli.py ingest \
  --symbol BTC-USD \
  --interval 1d \
  --start-date 2020-01-01 \
  --end-date 2024-12-31

# Ingest 5-minute data (limited to last 60 days)
docker-compose exec data-worker python cli.py ingest \
  --symbol BTC-USD \
  --interval 5m \
  --days-back 60

# Ingest Ethereum data
docker-compose exec data-worker python cli.py ingest \
  --symbol ETH-USD \
  --interval 1h \
  --days-back 365
```

### View Statistics

```bash
docker-compose exec data-worker python cli.py stats
```

**Example Output:**
```
Database Statistics:
--------------------
Symbol: BTCUSDT, Timeframe: 1h, Rows: 8,760, Latest: 2025-10-25 12:00:00
Symbol: BTCUSDT, Timeframe: 1d, Rows: 365, Latest: 2025-10-24 00:00:00
Total Records: 9,125
```

### View Ingestion Logs

```bash
docker-compose exec data-worker python cli.py logs
```

**Example Output:**
```
Recent Ingestion Jobs:
----------------------
[2025-10-25 12:00:00] BTC-USD (1h): SUCCESS - 8,760 rows inserted
[2025-10-24 10:30:00] ETH-USD (1h): SUCCESS - 8,760 rows inserted
[2025-10-23 14:00:00] BTC-USD (1d): SUCCESS - 365 rows inserted
```

## Database Schema

### Tables Used

**candles** (Hypertable)
- Primary key: `(symbol, timeframe, time)`
- Stores OHLCV data
- Compressed after 7 days
- No retention policy (keeps all data)

**ingestion_log** (Regular table)
- Tracks all ingestion jobs
- Fields: `symbol`, `timeframe`, `start_time`, `end_time`, `status`, `rows_inserted`, `error_message`, `created_at`
- Used for auditing and debugging

### Data Ingestion Flow

```
1. CLI Command
   ↓
2. DataIngester.ingest_symbol()
   ↓
3. DataIngester.fetch_yahoo_data()
   ↓ (yfinance API call)
4. Pandas DataFrame processing
   ↓
5. DataIngester.check_duplicates()
   ↓ (Skip existing data)
6. Batch insert with execute_values()
   ↓
7. Log job to ingestion_log table
   ↓
8. Return success/failure
```

### Example Query

```sql
-- View recent candles
SELECT * FROM candles
WHERE symbol = 'BTCUSDT' AND timeframe = '1h'
ORDER BY time DESC
LIMIT 10;

-- Count candles by symbol and timeframe
SELECT symbol, timeframe, COUNT(*) as count
FROM candles
GROUP BY symbol, timeframe;

-- View ingestion logs
SELECT * FROM ingestion_log
ORDER BY created_at DESC
LIMIT 10;
```

## Data Processing

### Yahoo Finance Symbol Mapping

| Our Symbol | Yahoo Symbol | Description        |
|------------|--------------|-------------------|
| BTCUSDT    | BTC-USD      | Bitcoin/USD Tether |
| ETHUSDT    | ETH-USD      | Ethereum/USD      |
| (custom)   | (custom)     | Any Yahoo symbol  |

**Note:** Yahoo Finance uses `-` separator (e.g., `BTC-USD`), but we store as `BTCUSDT` in database.

### Data Validation

**ingest.py performs:**
- Null value checks
- Timestamp validation
- Duplicate prevention
- Range validation (prices > 0)

### Duplicate Handling

Before inserting data, the ingester:

1. Queries existing timestamps for the symbol/timeframe
2. Filters out duplicates from new data
3. Only inserts new records
4. Logs number of skipped duplicates

**Example:**
```python
def check_duplicates(self, symbol: str, timeframe: str, times: list):
    """Check if data already exists in database"""
    query = """
        SELECT time FROM candles
        WHERE symbol = %s AND timeframe = %s AND time = ANY(%s)
    """
    existing = self.execute_query(query, (symbol, timeframe, times))
    return set(row[0] for row in existing)
```

## Common Development Tasks

### Add Support for New Symbol

```bash
# Ingest new cryptocurrency
docker-compose exec data-worker python cli.py ingest \
  --symbol SOL-USD \
  --interval 1h \
  --days-back 365

# Verify
docker-compose exec data-worker python cli.py stats
```

### Backfill Missing Data

```bash
# Identify gaps in data (manual SQL query)
docker-compose exec timescaledb psql -U postgres -d btc_bot -c \
  "SELECT MIN(time), MAX(time) FROM candles WHERE symbol='BTCUSDT' AND timeframe='1h'"

# Backfill specific date range
docker-compose exec data-worker python cli.py ingest \
  --symbol BTC-USD \
  --interval 1h \
  --start-date 2023-01-01 \
  --end-date 2023-12-31
```

### Update to Latest Data

```bash
# Re-run init-data (will skip duplicates)
docker-compose run data-worker python cli.py init-data

# Or manually ingest recent data
docker-compose exec data-worker python cli.py ingest \
  --symbol BTC-USD \
  --interval 1h \
  --days-back 7
```

### Add New CLI Command

```python
# In cli.py
@cli.command()
@click.option('--symbol', required=True)
def delete_symbol(symbol):
    """Delete all data for a symbol"""
    conn = psycopg2.connect(os.getenv("DATABASE_URL"))
    cursor = conn.cursor()
    cursor.execute("DELETE FROM candles WHERE symbol = %s", (symbol,))
    conn.commit()
    click.echo(f"Deleted {cursor.rowcount} rows for {symbol}")
```

## Troubleshooting

### No Data Ingested

**Issue:** Ingestion completes but no rows inserted

**Causes & Solutions:**

1. **Date range outside Yahoo Finance limits:**
   - Check supported intervals table
   - For 1m data, only last 7 days available
   - Solution: Reduce `--days-back` or use higher interval

2. **All data already exists (duplicates):**
   - Check logs: "Skipped X duplicates"
   - Solution: This is normal behavior

3. **Invalid symbol:**
   - Verify symbol exists on Yahoo Finance
   - Try searching on finance.yahoo.com first
   - Solution: Use correct Yahoo symbol format (e.g., `BTC-USD`)

### Database Connection Error

**Issue:** `psycopg2.OperationalError: could not connect to server`

**Solutions:**

1. Verify TimescaleDB is running:
   ```bash
   docker-compose ps timescaledb
   ```

2. Check DATABASE_URL:
   ```bash
   docker-compose exec data-worker python -c "import os; print(os.getenv('DATABASE_URL'))"
   ```

3. Test connection manually:
   ```bash
   docker-compose exec timescaledb psql -U postgres -d btc_bot -c "SELECT 1"
   ```

4. Check network:
   ```bash
   docker network ls
   docker network inspect btc-bot-network
   ```

### Yahoo Finance API Error

**Issue:** `yfinance` raises exception or returns empty data

**Solutions:**

1. **Rate limiting:**
   - Wait a few minutes and retry
   - Yahoo Finance has undocumented rate limits

2. **Invalid date range:**
   - Check interval limitations
   - Don't request 1m data for more than 7 days

3. **Symbol not found:**
   - Verify symbol on finance.yahoo.com
   - Use `-` separator (e.g., `BTC-USD`, not `BTCUSD`)

4. **Network issues:**
   - Check internet connectivity
   - Try fetching data manually:
     ```python
     import yfinance as yf
     ticker = yf.Ticker("BTC-USD")
     data = ticker.history(period="1d", interval="1h")
     print(data)
     ```

### Duplicate Key Violation

**Issue:** `psycopg2.IntegrityError: duplicate key value violates unique constraint`

**Cause:** Trying to insert data that already exists

**Solutions:**

1. **This should not happen** - `check_duplicates()` prevents this
2. If it occurs, check duplicate detection logic in `ingest.py`
3. Verify primary key constraint:
   ```sql
   SELECT * FROM pg_indexes WHERE tablename = 'candles';
   ```

### Memory Issues

**Issue:** Ingesting large datasets causes OOM errors

**Solutions:**

1. **Reduce batch size:**
   - Modify `ingest.py` to process data in chunks
   - Use pandas `.iloc[]` to slice DataFrame

2. **Increase Docker memory:**
   - Allocate more RAM to Docker Desktop
   - Settings → Resources → Memory

3. **Use smaller date ranges:**
   ```bash
   # Instead of 2 years at once, do 1 year chunks
   docker-compose exec data-worker python cli.py ingest --days-back 365
   docker-compose exec data-worker python cli.py ingest --start-date 2023-01-01 --end-date 2023-12-31
   ```

## Best Practices

### Data Ingestion Strategy

1. **Start with daily data:**
   ```bash
   python cli.py ingest --symbol BTC-USD --interval 1d --days-back 1825  # 5 years
   ```

2. **Add hourly data for recent period:**
   ```bash
   python cli.py ingest --symbol BTC-USD --interval 1h --days-back 730  # 2 years
   ```

3. **Add minute data for very recent:**
   ```bash
   python cli.py ingest --symbol BTC-USD --interval 5m --days-back 60
   ```

### Logging

Use structured logging for better debugging:

```python
import structlog

logger = structlog.get_logger()

logger.info("ingestion_started", symbol=symbol, interval=interval, rows=len(data))
logger.error("ingestion_failed", symbol=symbol, error=str(e))
logger.info("ingestion_completed", symbol=symbol, rows_inserted=inserted)
```

### Error Handling

Always handle exceptions gracefully:

```python
try:
    data = fetch_yahoo_data(symbol, interval, start, end)
    if data.empty:
        logger.warning("no_data_returned", symbol=symbol, interval=interval)
        return
    insert_data(data)
except Exception as e:
    logger.error("ingestion_error", symbol=symbol, error=str(e))
    log_job(symbol, interval, status="failed", error=str(e))
    raise
```

### Database Performance

- Use batch inserts with `execute_values()` instead of row-by-row
- Check for duplicates in memory before querying database
- Use indexes on frequently queried columns
- Monitor compression policies

## Performance Optimization

### Batch Insert Performance

Current implementation uses `psycopg2.extras.execute_values()`:

```python
from psycopg2.extras import execute_values

query = """
    INSERT INTO candles (symbol, timeframe, time, open, high, low, close, volume, quote_volume, trades_count)
    VALUES %s
    ON CONFLICT (symbol, timeframe, time) DO NOTHING
"""

execute_values(cursor, query, data_tuples, page_size=1000)
```

**Benefits:**
- 10-100x faster than individual inserts
- Single round-trip to database
- PostgreSQL optimization

### Data Chunking

For very large datasets (millions of rows):

```python
chunk_size = 10000
for i in range(0, len(df), chunk_size):
    chunk = df.iloc[i:i+chunk_size]
    insert_chunk(chunk)
```

## Monitoring

### Check Data Freshness

```sql
-- Latest data timestamps
SELECT symbol, timeframe, MAX(time) as latest
FROM candles
GROUP BY symbol, timeframe;
```

### Monitor Ingestion Jobs

```sql
-- Recent ingestion success rate
SELECT
    DATE_TRUNC('day', created_at) as date,
    COUNT(*) as total_jobs,
    SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as successful,
    SUM(rows_inserted) as total_rows
FROM ingestion_log
GROUP BY DATE_TRUNC('day', created_at)
ORDER BY date DESC
LIMIT 7;
```

### Disk Space Usage

```sql
-- Table sizes
SELECT
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

## Next Steps

1. **Add More Symbols:**
   - Support multiple cryptocurrencies
   - ETH, SOL, ADA, etc.

2. **Real-Time Data Ingestion:**
   - WebSocket integration for live data
   - Continuous ingestion in background
   - Update candles as they form

3. **Data Quality Checks:**
   - Detect and fill gaps
   - Validate OHLC relationships (high >= low, etc.)
   - Alert on missing data

4. **Scheduling:**
   - Cron job for daily updates
   - Automated backfill for missing periods

5. **Multiple Data Sources:**
   - Binance API as primary source
   - Yahoo Finance as fallback
   - CoinGecko for additional data

6. **Metrics & Alerts:**
   - Prometheus metrics export
   - Alert on ingestion failures
   - Monitor data lag

## Related Documentation

- **Root CLAUDE.md** - Overall project structure
- **services/api/CLAUDE.md** - API service documentation
- **docs/data-ingestion-guide.md** - Detailed ingestion guide
- **docs/database-management.md** - Database schema and operations
- **yfinance Docs:** https://pypi.org/project/yfinance/
- **Click Docs:** https://click.palletsprojects.com/
- **pandas Docs:** https://pandas.pydata.org/
