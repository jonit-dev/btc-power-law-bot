# BTC Yield Bot - Project Documentation

## Project Purpose

This is an autonomous Bitcoin trading bot designed for backtesting and paper trading. The bot implements algorithmic trading strategies, evaluates them against historical market data, and enables risk-free paper trading before live deployment.

**Key Objectives:**
- Backtest trading strategies on historical BTC price data
- Paper trade strategies in real-time without financial risk
- Provide performance analytics and trade visualization
- Support multiple timeframes (1m to 1d intervals)
- Enable configuration-driven strategy development

## Architecture Overview

This is a microservices architecture with 4 main components:

```
┌─────────────────┐
│  React Dashboard│ (Port 3000)
│  (Vite + TS)    │
└────────┬────────┘
         │ HTTP
         ▼
┌─────────────────┐
│   FastAPI       │ (Port 8000)
│   REST API      │
└────────┬────────┘
         │ SQL
         ▼
┌─────────────────┐      ┌──────────────┐
│  TimescaleDB    │◄─────┤ Data Worker  │
│  (PostgreSQL)   │      │ (Yahoo Fin.) │
└─────────────────┘      └──────────────┘
    (Port 5432)
```

### Components

1. **Dashboard** (`/dashboard/`)
   - React + TypeScript + Vite frontend
   - Real-time trading charts and analytics
   - Bot control interface (start/stop/configure)
   - Backtest results visualization
   - Technologies: React 18, Tailwind CSS, Lucide Icons

2. **API Service** (`/services/api/`)
   - FastAPI REST server for bot operations
   - Endpoints: health checks, metrics, bot control (future)
   - CORS enabled for dashboard communication
   - Technologies: FastAPI, Pydantic, SQLAlchemy

3. **Data Worker** (`/services/data-worker/`)
   - Historical data ingestion from Yahoo Finance
   - CLI for manual data operations
   - Automatic initialization on startup (1+ years of BTC data)
   - Technologies: yfinance, Click, Pandas, psycopg2

4. **TimescaleDB** (`/infra/timescaledb/`)
   - Time-series database for OHLCV candles and trades
   - Automatic compression for old data
   - Retention policies to manage storage
   - Hypertables: candles, trades, equity_curve

5. **Strategy Engine** (`/services/strategy-engine/`)
   - PLANNED (Milestone 2) - Not yet implemented
   - Will contain backtesting logic and strategy definitions

## Project Structure

```
btc-yield-bot/
├── dashboard/              # React frontend
│   ├── src/
│   │   ├── App.tsx         # Main app component
│   │   └── components/     # UI components (charts, controls)
│   ├── Dockerfile          # Multi-stage: dev/prod
│   └── package.json        # Frontend dependencies
│
├── services/
│   ├── api/                # FastAPI backend
│   │   ├── main.py         # API entry point
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   │
│   ├── data-worker/        # Data ingestion service
│   │   ├── cli.py          # CLI commands (ingest, stats)
│   │   ├── ingest.py       # Yahoo Finance integration
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   │
│   └── strategy-engine/    # (PLANNED - Milestone 2)
│
├── infra/
│   └── timescaledb/
│       ├── init.sql        # Database initialization
│       └── migrations/     # Schema migrations
│           ├── 000_migration_system.sql
│           └── 001_initial_schema.sql
│
├── docs/                   # Additional documentation
│   ├── database-management.md
│   └── data-ingestion-guide.md
│
├── docker-compose.yml      # Service orchestration
├── Makefile                # Development commands
├── .env.example            # Environment template
├── README.md               # Quick start guide
├── ROADMAP.md              # Milestone timeline
├── CONTRIBUTING.md         # Developer guidelines
└── trading-bot-PRD.md      # Product requirements

```

## Common Commands

### Docker Compose Operations

```bash
# Start all services
docker-compose up

# Start in background
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f

# Rebuild and start
docker-compose up --build
```

### Makefile Commands

The project includes a comprehensive Makefile for common operations:

```bash
# Service Management
make up              # Start all services in background
make down            # Stop all services
make restart         # Restart all services
make logs            # Follow all service logs
make clean           # Stop and remove all containers, volumes

# Database Operations
make db-shell        # Open PostgreSQL shell
make db-stats        # View database statistics
make db-backup       # Create timestamped database backup
make db-restore FILE=backup.sql  # Restore from backup

# Data Ingestion
make ingest          # Manually ingest BTC data (365 days default)

# Service-Specific Logs
make api-logs        # View API service logs
make dashboard-logs  # View dashboard logs
make db-logs         # View database logs

# Help
make help            # Show all available commands
```

### Data Worker CLI

The data-worker service has its own CLI for data operations:

```bash
# Run inside data-worker container
docker-compose exec data-worker python cli.py <command>

# Initialize data (runs automatically on first startup)
docker-compose exec data-worker python cli.py init-data

# Ingest specific symbol and date range
docker-compose exec data-worker python cli.py ingest \
  --symbol BTCUSDT \
  --interval 1h \
  --days-back 365

# View ingestion statistics
docker-compose exec data-worker python cli.py stats

# View ingestion logs
docker-compose exec data-worker python cli.py logs
```

**Available Intervals:**
- `1m` - 1 minute (limited to last 7 days by Yahoo Finance)
- `5m` - 5 minutes (limited to last 60 days)
- `15m` - 15 minutes (limited to last 60 days)
- `30m` - 30 minutes (limited to last 60 days)
- `1h` - 1 hour (limited to last 730 days)
- `1d` - 1 day (no limit)

### Database Access

```bash
# Open PostgreSQL shell
make db-shell
# OR
docker-compose exec timescaledb psql -U postgres -d btc_bot

# Useful SQL queries
SELECT * FROM candles ORDER BY time DESC LIMIT 10;
SELECT COUNT(*) FROM candles;
SELECT symbol, timeframe, COUNT(*) FROM candles GROUP BY symbol, timeframe;
SELECT * FROM ingestion_log ORDER BY created_at DESC;
```

### Frontend Development

```bash
# Access dashboard locally (after docker-compose up)
# Dashboard runs on: http://localhost:3000

# Install dependencies locally (optional)
cd dashboard
npm install

# Run locally (outside Docker)
npm run dev

# Build for production
npm run build

# Type check
npm run typecheck

# Lint code
npm run lint
```

### API Development

```bash
# Access API
# API runs on: http://localhost:8000
# API docs: http://localhost:8000/docs (Swagger UI)

# Health check
curl http://localhost:8000/health

# Metrics endpoint
curl http://localhost:8000/metrics
```

## Environment Configuration

### Required Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Database Configuration
POSTGRES_DB=btc_bot
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres

# API Configuration
API_KEY=dev-api-key-change-me

# Dashboard Configuration
VITE_API_URL=http://localhost:8000
```

### Service-Specific Environment Files

- **Dashboard:** `/dashboard/.env`
  - `VITE_API_URL` - API endpoint for browser (must be `http://localhost:8000`)

## Development Workflow

### First Time Setup

1. **Clone repository and navigate to project:**
   ```bash
   cd /home/joao/projects/btc-yield-bot
   ```

2. **Copy environment file:**
   ```bash
   cp .env.example .env
   # Edit .env if needed
   ```

3. **Start all services:**
   ```bash
   make up
   # OR
   docker-compose up -d
   ```

4. **Verify setup:**
   ```bash
   ./verify-setup.sh
   ```

5. **Access services:**
   - Dashboard: http://localhost:3000
   - API: http://localhost:8000
   - API Docs: http://localhost:8000/docs

### Daily Development

1. **Start services:**
   ```bash
   make up
   ```

2. **View logs:**
   ```bash
   make logs
   # OR specific service:
   make api-logs
   ```

3. **Make code changes:**
   - API: Edit `/services/api/*.py` (auto-reload enabled)
   - Dashboard: Edit `/dashboard/src/**/*.tsx` (HMR enabled)
   - Data Worker: Edit `/services/data-worker/*.py`

4. **Test changes:**
   - Frontend: Check http://localhost:3000
   - API: Check http://localhost:8000/docs

5. **Restart if needed:**
   ```bash
   make restart
   ```

### Adding New Data

```bash
# Ingest more historical data
make ingest

# Or customize:
docker-compose exec data-worker python cli.py ingest \
  --symbol BTCUSDT \
  --interval 1h \
  --days-back 730
```

### Database Management

```bash
# Create backup before major changes
make db-backup

# View statistics
make db-stats

# Open database shell for queries
make db-shell
```

## Testing

### Verify Entire Setup

```bash
./verify-setup.sh
```

This script checks:
- Docker and Docker Compose installation
- Environment file existence
- Service health (API, database)
- Network connectivity

### Manual Testing

```bash
# Test API health
curl http://localhost:8000/health

# Test database connection
make db-shell
# Then: \l to list databases, \dt to list tables

# Test dashboard
# Open http://localhost:3000 in browser
```

## Troubleshooting

### Services Won't Start

```bash
# Check logs
make logs

# Check specific service
docker-compose logs api
docker-compose logs timescaledb
docker-compose logs dashboard

# Rebuild containers
docker-compose up --build

# Clean and restart
make clean
make up
```

### Database Issues

```bash
# Check database is running
docker-compose ps timescaledb

# Check database logs
make db-logs

# Verify database health
make db-shell
# Then: SELECT version();
```

### Dashboard Can't Connect to API

1. **Check API is running:**
   ```bash
   curl http://localhost:8000/health
   ```

2. **Verify VITE_API_URL in dashboard/.env:**
   ```bash
   cat dashboard/.env
   # Should show: VITE_API_URL=http://localhost:8000
   ```

3. **Check CORS settings in API:**
   - See `/services/api/main.py` - CORS should allow all origins in dev

### Data Ingestion Fails

```bash
# Check data-worker logs
docker-compose logs data-worker

# Verify database connection
make db-shell

# Re-run ingestion
docker-compose exec data-worker python cli.py init-data
```

### Port Conflicts

If ports 3000, 5432, or 8000 are already in use:

1. **Stop conflicting services:**
   ```bash
   # Find process using port
   lsof -i :3000
   lsof -i :5432
   lsof -i :8000

   # Kill process
   kill -9 <PID>
   ```

2. **OR change ports in docker-compose.yml:**
   ```yaml
   ports:
     - "3001:3000"  # Dashboard
     - "5433:5432"  # Database
     - "8001:8000"  # API
   ```

## Project Status

**Current Milestone:** Milestone 1 Completed ✅
- Project setup with Docker Compose
- TimescaleDB with historical data schema
- Data ingestion from Yahoo Finance
- React dashboard with trading UI
- FastAPI placeholder API

**Next Milestone:** Milestone 2 - Strategy Engine & Backtester
- Configuration specification format
- Indicator calculation toolkit
- Portfolio state simulator
- Backtesting CLI

See `ROADMAP.md` for detailed timeline.

## Additional Resources

- **README.md** - Quick start and overview
- **ROADMAP.md** - Detailed milestone plan (9+ weeks)
- **CONTRIBUTING.md** - Code style and contribution guidelines
- **trading-bot-PRD.md** - Product requirements document
- **docs/database-management.md** - Database schema and operations
- **docs/data-ingestion-guide.md** - Data ingestion details

## File Locations

All paths are absolute from project root `/home/joao/projects/btc-yield-bot/`:

- API service: `/services/api/`
- Data worker: `/services/data-worker/`
- Dashboard: `/dashboard/`
- Database migrations: `/infra/timescaledb/migrations/`
- Documentation: `/docs/`

For service-specific documentation, see the nested CLAUDE.md files:
- `/dashboard/CLAUDE.md` - Frontend development guide
- `/services/api/CLAUDE.md` - API development guide
- `/services/data-worker/CLAUDE.md` - Data ingestion guide
