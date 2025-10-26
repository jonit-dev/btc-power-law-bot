# BTC Trading Bot

A local Bitcoin trading bot with backtesting and paper trading capabilities, built with FastAPI, TimescaleDB, and React.

## Project Status

**Current Milestone:** Milestone 1 - Data & Storage Foundation ✓

See [ROADMAP.md](ROADMAP.md) for full project timeline.

## Architecture

```
btc-yield-bot/
├── services/
│   ├── api/              # FastAPI REST API
│   ├── data-worker/      # Data ingestion service (Milestone 1)
│   └── strategy-engine/  # Trading strategy engine (Milestone 2)
├── dashboard/            # React dashboard (Vite)
├── infra/
│   └── timescaledb/      # Database initialization scripts
└── docs/                 # Documentation
```

## Prerequisites

- Docker & Docker Compose
  - **WSL2 Users:** Enable WSL integration in Docker Desktop settings
  - See: https://docs.docker.com/desktop/wsl/
- Make (optional, for convenience commands)

## Quick Start

1. **Setup environment:**
   ```bash
   make setup
   # or manually: cp .env.example .env
   ```

2. **Start all services:**
   ```bash
   make up
   # or: docker-compose up -d
   ```

3. **Access services:**
   - API: http://localhost:8000
   - API Docs: http://localhost:8000/docs
   - Dashboard: http://localhost:3000
   - Database: localhost:5432

4. **View logs:**
   ```bash
   make logs              # All services
   make api-logs          # API only
   make dashboard-logs    # Dashboard only
   make db-logs           # Database only
   ```

## Development Commands

### Service Management
```bash
make help         # Show all available commands
make up           # Start all services
make down         # Stop all services
make restart      # Restart all services
make logs         # View logs
make clean        # Stop and remove volumes
```

### Database Operations
```bash
make db-shell     # Open PostgreSQL shell
make db-stats     # Show database statistics
make db-backup    # Create compressed backup
make db-restore BACKUP_FILE=path/to/backup.sql.gz  # Restore from backup
```

### Data Ingestion
```bash
make ingest       # Manually run data ingestion (365 days)
```

## Services

### API (FastAPI)
- Port: 8000
- Health check: http://localhost:8000/health
- Metrics: http://localhost:8000/metrics
- Interactive docs: http://localhost:8000/docs

### Dashboard (React + Vite)
- Port: 3000
- Hot reload enabled for development

### TimescaleDB
- Port: 5432
- Database: btc_bot
- User: postgres (configurable via .env)
- Features:
  - Hypertables for time-series data (candles, trades, equity curves)
  - Automatic compression (90%+ storage reduction)
  - Retention policies for trades (90 days)
  - Migration system with versioning

### Data Worker
- Runs on startup to initialize historical data
- Fetches BTC-USD data from Yahoo Finance
- Supports intervals: 1m, 5m, 15m, 30m, 1h, 1d
- Idempotent ingestion (safe to re-run)
- Logs all ingestion jobs

**Note:** Yahoo Finance limits:
- 1m data: last 7 days only
- 5m, 15m, 30m: last 60 days
- 1h: last 730 days
- 1d: no limit

On first startup, the system loads 2 years of daily BTC data automatically.

## Project Roadmap

- [x] **Milestone 0:** Project Setup (Week 0.5)
- [x] **Milestone 1:** Data & Storage Foundation (Week 1-2)
  - TimescaleDB schema with hypertables
  - Yahoo Finance data ingestion
  - Compression & retention policies
  - Migration system
  - Database backup/restore tools
- [ ] **Milestone 2:** Strategy Engine & Backtester (Week 3-4)
- [ ] **Milestone 3:** FastAPI Dashboard API (Week 5)
- [ ] **Milestone 4:** React Dashboard (Week 6-7)
- [ ] **Milestone 5:** Visualization & Analytics (Week 8)
- [ ] **Milestone 6:** Paper Trading Loop (Week 9+)

See [ROADMAP.md](ROADMAP.md) for detailed milestone breakdown.

## Database Management

The project uses TimescaleDB (PostgreSQL with time-series extensions) for efficient storage of historical price data.

**Quick Commands:**
```bash
# View database statistics
make db-stats

# Access PostgreSQL shell
make db-shell

# Create backup
make db-backup

# Restore from backup
make db-restore BACKUP_FILE=backups/btc_bot_YYYYMMDD_HHMMSS.sql.gz
```

**Data Coverage:**
- Automatically loads 2 years of daily BTC-USD data on first startup
- Compression reduces storage by 90%+
- Trades data retained for 90 days
- Candles and equity curves kept forever

For detailed information on schema, retention policies, backup strategies, and maintenance operations, see [docs/database-management.md](docs/database-management.md).

## Configuration

Edit `.env` file to customize:
- Database credentials
- API keys
- Service ports
- Dashboard API URL

## Troubleshooting

**Services won't start:**
```bash
make clean
make up
```

**Dashboard can't connect to API:**
- Check VITE_API_URL in .env
- Verify API is running: `curl http://localhost:8000/health`

**Database connection issues:**
- Wait for database to be healthy: `docker-compose ps`
- Check logs: `make db-logs`

## Testing

```bash
# Not yet implemented (Milestone 2+)
make test
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines (to be created).

## License

MIT
