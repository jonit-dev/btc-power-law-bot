# API Service - FastAPI Backend

## Purpose

The API service is the central REST backend for the BTC trading bot. It provides endpoints for bot control, strategy management, performance metrics, trade history, and market data queries. The API communicates with TimescaleDB for data storage and serves the React dashboard.

**Current Status:** Milestone 0/1 - Placeholder implementation with health checks. Full endpoints to be implemented in Milestone 3+.

**Key Responsibilities:**
- Bot lifecycle management (start/stop/configure)
- Strategy selection and configuration
- Performance metrics aggregation
- Trade history queries
- Market data (OHLCV candles) endpoints
- Backtest execution and results
- Database interaction via SQLAlchemy

## Technology Stack

- **FastAPI 0.109.0** - Modern async web framework
- **Uvicorn 0.27.0** - ASGI server with auto-reload
- **Pydantic 2.5.3** - Data validation and settings management
- **SQLAlchemy 2.0.25** - ORM and database toolkit
- **PostgreSQL/TimescaleDB** - Database (via psycopg2-binary + asyncpg)
- **Python 3.11** - Programming language

## Project Structure

```
services/api/
├── main.py              # FastAPI app entry point
├── requirements.txt     # Python dependencies
├── Dockerfile           # Container definition
│
└── (Future structure)
    ├── models/          # SQLAlchemy ORM models
    ├── schemas/         # Pydantic request/response models
    ├── routers/         # API route handlers
    ├── services/        # Business logic
    ├── database.py      # Database connection
    └── config.py        # Configuration management
```

## File Locations

All paths are relative to `/home/joao/projects/btc-yield-bot/services/api/`:

- Entry point: `main.py`
- Dependencies: `requirements.txt`
- Docker: `Dockerfile`

## Current Implementation

### main.py

**Lines:** 66

**Key Components:**

1. **FastAPI App Initialization:**
   ```python
   app = FastAPI(
       title="BTC Trading Bot API",
       description="REST API for BTC trading bot - backtesting and paper trading",
       version="0.1.0"
   )
   ```

2. **CORS Middleware:**
   ```python
   app.add_middleware(
       CORSMiddleware,
       allow_origins=["*"],  # In production, replace with specific origins
       allow_credentials=True,
       allow_methods=["*"],
       allow_headers=["*"],
   )
   ```
   - Allows all origins (development mode)
   - **TODO:** Restrict to dashboard origin in production

3. **Endpoints:**

   **GET /** - Root endpoint
   ```python
   {
     "message": "BTC Trading Bot API",
     "status": "running",
     "timestamp": "2025-10-25T12:34:56.789012",
     "version": "0.1.0"
   }
   ```

   **GET /health** - Health check
   ```python
   {
     "status": "healthy",
     "timestamp": "2025-10-25T12:34:56.789012",
     "database": "connected" | "disconnected"
   }
   ```

   **GET /metrics** - Prometheus metrics placeholder
   ```python
   {
     "api_requests_total": 0,
     "active_strategies": 0,
     "active_positions": 0
   }
   ```

4. **Database Check:**
   ```python
   def check_db_connection() -> bool:
       """Check if database connection is available"""
       database_url = os.getenv("DATABASE_URL", "")
       return bool(database_url)  # Placeholder - checks if env var is set
   ```

## Development Setup

### Environment Variables

Required in `.env` (project root):

```bash
# Database connection string
DATABASE_URL=postgresql://postgres:postgres@timescaledb:5432/btc_bot

# API authentication key (future use)
API_KEY=dev-api-key-change-me
```

**DATABASE_URL Format:**
```
postgresql://<user>:<password>@<host>:<port>/<database>
```

### Install Dependencies

```bash
cd services/api
pip install -r requirements.txt
```

### Running Locally (Without Docker)

```bash
# Make sure TimescaleDB is running
docker-compose up timescaledb

# Set environment variable
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/btc_bot

# Run with auto-reload
uvicorn main:app --reload --host 0.0.0.0 --port 8000

# Access:
# - API: http://localhost:8000
# - Docs: http://localhost:8000/docs
# - ReDoc: http://localhost:8000/redoc
```

### Running with Docker (Recommended)

```bash
# From project root
docker-compose up api

# Access:
# - API: http://localhost:8000
# - Docs: http://localhost:8000/docs
```

## Dependencies

### requirements.txt

```
fastapi==0.109.0           # Web framework
uvicorn[standard]==0.27.0  # ASGI server (with websockets, httptools)
pydantic==2.5.3            # Data validation
pydantic-settings==2.1.0   # Settings management from env
psycopg2-binary==2.9.9     # PostgreSQL driver (sync)
sqlalchemy==2.0.25         # ORM and database toolkit
asyncpg==0.29.0            # Async PostgreSQL driver
python-dotenv==1.0.0       # .env file loading
python-multipart==0.0.6    # Form data parsing
```

**Key Libraries:**

- **FastAPI:** Modern, fast web framework with automatic API docs
- **Uvicorn:** Lightning-fast ASGI server
- **Pydantic:** Runtime type checking and validation
- **SQLAlchemy 2.0:** ORM with async support
- **psycopg2-binary:** Sync PostgreSQL driver (for migrations)
- **asyncpg:** Async PostgreSQL driver (for FastAPI endpoints)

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

EXPOSE 8000

# Default command (overridden in docker-compose)
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

**Key Points:**
- `python:3.11-slim` - Minimal Python image
- `gcc` - Required for compiling some Python packages
- `postgresql-client` - For database debugging (`psql`)
- `--no-cache-dir` - Reduces image size

### Docker Compose Integration

From `docker-compose.yml`:

```yaml
api:
  build:
    context: ./services/api
    dockerfile: Dockerfile
  container_name: btc-bot-api
  environment:
    DATABASE_URL: postgresql://${POSTGRES_USER:-postgres}:${POSTGRES_PASSWORD:-postgres}@timescaledb:5432/${POSTGRES_DB:-btc_bot}
    API_KEY: ${API_KEY:-dev-api-key-change-me}
  ports:
    - "8000:8000"
  depends_on:
    timescaledb:
      condition: service_healthy  # Waits for DB to be ready
  volumes:
    - ./services/api:/app  # Live code sync
  networks:
    - btc-bot-network
  command: uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

**Features:**
- Waits for TimescaleDB health check before starting
- Auto-reload on code changes (`--reload` flag)
- Volume mounting for live development
- Internal Docker network for service communication

## API Documentation

FastAPI automatically generates interactive API documentation:

### Swagger UI

**URL:** http://localhost:8000/docs

**Features:**
- Interactive endpoint testing
- Request/response schemas
- Try it out functionality
- Authentication testing (when implemented)

### ReDoc

**URL:** http://localhost:8000/redoc

**Features:**
- Alternative documentation UI
- Better for reading/printing
- Clean hierarchical structure

### OpenAPI Schema

**URL:** http://localhost:8000/openapi.json

**Features:**
- Machine-readable API specification
- Can be used with code generators
- Standard OpenAPI 3.0 format

## Planned Endpoints (Milestone 3+)

### Bot Control

```python
POST   /api/bot/start
POST   /api/bot/stop
GET    /api/bot/status
POST   /api/bot/configure
```

**Example Request:**
```json
POST /api/bot/start
{
  "strategy": "mean-reversion",
  "risk_level": "medium",
  "max_drawdown": 5.0,
  "position_size": 1000
}
```

**Example Response:**
```json
{
  "status": "success",
  "run_id": "550e8400-e29b-41d4-a716-446655440000",
  "message": "Bot started successfully"
}
```

### Strategy Management

```python
GET    /api/strategies              # List available strategies
GET    /api/strategies/{id}         # Get strategy details
POST   /api/strategies/{id}/activate # Activate strategy
```

### Performance Metrics

```python
GET    /api/performance/stats       # Overall performance stats
GET    /api/performance/equity      # Equity curve data
GET    /api/performance/drawdown    # Drawdown chart data
```

**Example Response:**
```json
GET /api/performance/stats
{
  "total_profit": 12457.89,
  "profit_percentage": 27.2,
  "win_rate": 68.5,
  "total_trades": 343,
  "winning_trades": 235,
  "average_roi": 4.2,
  "sharpe_ratio": 2.34,
  "max_drawdown": -8.5,
  "current_balance": 45892.34
}
```

### Trade History

```python
GET    /api/trades                  # List recent trades
GET    /api/trades/{id}             # Get trade details
GET    /api/positions               # Current open positions
```

**Example Response:**
```json
GET /api/trades?limit=10
{
  "trades": [
    {
      "id": "uuid",
      "symbol": "BTCUSDT",
      "side": "BUY",
      "entry_price": 98234.50,
      "entry_time": "2025-10-25T10:15:00Z",
      "exit_price": 99123.20,
      "exit_time": "2025-10-25T12:30:00Z",
      "quantity": 0.05,
      "pnl": 44.44,
      "pnl_percentage": 0.9,
      "status": "CLOSED"
    }
  ],
  "total": 343,
  "page": 1,
  "limit": 10
}
```

### Market Data

```python
GET    /api/candles                 # OHLCV candlestick data
GET    /api/price/current           # Current price
GET    /api/price/history           # Historical prices
```

**Example Request:**
```
GET /api/candles?symbol=BTCUSDT&interval=1h&limit=100&start=2025-10-01T00:00:00Z
```

**Example Response:**
```json
{
  "symbol": "BTCUSDT",
  "interval": "1h",
  "candles": [
    {
      "time": "2025-10-01T00:00:00Z",
      "open": 98000.00,
      "high": 98500.00,
      "low": 97800.00,
      "close": 98200.00,
      "volume": 123.45,
      "trades_count": 1234
    }
  ]
}
```

### Backtesting

```python
POST   /api/backtest/run            # Run backtest
GET    /api/backtest/{id}           # Get backtest results
GET    /api/backtest/history        # List past backtests
```

**Example Request:**
```json
POST /api/backtest/run
{
  "strategy": "mean-reversion",
  "symbol": "BTCUSDT",
  "start_date": "2024-01-01T00:00:00Z",
  "end_date": "2024-12-31T23:59:59Z",
  "interval": "1h",
  "initial_capital": 10000,
  "commission": 0.1,
  "config": {
    "lookback_period": 20,
    "std_dev_multiplier": 2.0
  }
}
```

**Example Response:**
```json
{
  "run_id": "uuid",
  "status": "completed",
  "metrics": {
    "total_return": 45.2,
    "sharpe_ratio": 1.87,
    "max_drawdown": -12.3,
    "win_rate": 62.0,
    "total_trades": 156,
    "profit_factor": 2.1
  },
  "equity_curve": [...],
  "trades": [...]
}
```

## Database Models (Future)

### models/candle.py

```python
from sqlalchemy import Column, String, Numeric, Integer, DateTime, PrimaryKeyConstraint
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()

class Candle(Base):
    __tablename__ = "candles"

    symbol = Column(String, primary_key=True)
    timeframe = Column(String, primary_key=True)
    time = Column(DateTime, primary_key=True)
    open = Column(Numeric(20, 8))
    high = Column(Numeric(20, 8))
    low = Column(Numeric(20, 8))
    close = Column(Numeric(20, 8))
    volume = Column(Numeric(30, 8))
    quote_volume = Column(Numeric(30, 8))
    trades_count = Column(Integer)

    __table_args__ = (
        PrimaryKeyConstraint('symbol', 'timeframe', 'time'),
    )
```

### models/strategy_run.py

```python
from sqlalchemy import Column, String, DateTime, Enum, JSON
from sqlalchemy.dialects.postgresql import UUID
import uuid

class StrategyRun(Base):
    __tablename__ = "strategy_runs"

    run_id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    strategy_name = Column(String, nullable=False)
    run_type = Column(Enum('backtest', 'paper', 'live', name='run_type_enum'))
    config = Column(JSON)
    status = Column(String)
    metrics = Column(JSON)
    start_time = Column(DateTime)
    end_time = Column(DateTime)
    created_at = Column(DateTime)
    updated_at = Column(DateTime)
```

## Pydantic Schemas (Future)

### schemas/bot.py

```python
from pydantic import BaseModel, Field
from typing import Literal
from uuid import UUID

class BotStartRequest(BaseModel):
    strategy: str
    risk_level: Literal['low', 'medium', 'high']
    max_drawdown: float = Field(gt=0, le=100)
    position_size: float = Field(gt=0)

class BotStatusResponse(BaseModel):
    status: Literal['active', 'paused', 'stopped']
    run_id: UUID | None
    current_strategy: str | None
    uptime_seconds: int
    active_positions: int
```

### schemas/trade.py

```python
from pydantic import BaseModel
from datetime import datetime
from uuid import UUID

class TradeResponse(BaseModel):
    id: UUID
    symbol: str
    side: Literal['BUY', 'SELL']
    entry_price: float
    entry_time: datetime
    exit_price: float | None
    exit_time: datetime | None
    quantity: float
    pnl: float | None
    pnl_percentage: float | None
    status: Literal['OPEN', 'CLOSED']

    class Config:
        from_attributes = True  # For SQLAlchemy model conversion
```

## Testing

### Manual Testing

```bash
# Health check
curl http://localhost:8000/health

# Root endpoint
curl http://localhost:8000/

# Metrics
curl http://localhost:8000/metrics

# Pretty print JSON
curl http://localhost:8000/health | jq
```

### Interactive Testing

1. **Open Swagger UI:** http://localhost:8000/docs
2. **Click on endpoint** (e.g., `/health`)
3. **Click "Try it out"**
4. **Click "Execute"**
5. **View response**

### Future: Pytest Tests

```python
# tests/test_main.py
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_read_root():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "running"

def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    assert "status" in response.json()
```

## Common Development Tasks

### Adding a New Endpoint

1. **Create router file (future):**
   ```python
   # routers/trades.py
   from fastapi import APIRouter, Depends
   from sqlalchemy.orm import Session

   router = APIRouter(prefix="/api/trades", tags=["trades"])

   @router.get("/")
   async def get_trades(limit: int = 10):
       # Implementation
       return {"trades": []}
   ```

2. **Include router in main.py:**
   ```python
   from routers import trades
   app.include_router(trades.router)
   ```

### Database Query Example

```python
from sqlalchemy import select
from models.candle import Candle

async def get_latest_candles(session: AsyncSession, symbol: str, limit: int = 100):
    stmt = select(Candle).where(
        Candle.symbol == symbol
    ).order_by(
        Candle.time.desc()
    ).limit(limit)

    result = await session.execute(stmt)
    return result.scalars().all()
```

### Adding Authentication

```python
from fastapi import Depends, HTTPException, status
from fastapi.security import APIKeyHeader

API_KEY_HEADER = APIKeyHeader(name="X-API-Key")

async def verify_api_key(api_key: str = Depends(API_KEY_HEADER)):
    if api_key != os.getenv("API_KEY"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API key"
        )
    return api_key

# Use in endpoint
@app.get("/protected", dependencies=[Depends(verify_api_key)])
async def protected_route():
    return {"message": "Protected data"}
```

## Troubleshooting

### API Won't Start

**Issue:** Container fails to start

**Solutions:**
1. Check logs:
   ```bash
   docker-compose logs api
   ```

2. Verify database is healthy:
   ```bash
   docker-compose ps timescaledb
   ```

3. Check DATABASE_URL format in `.env`

4. Rebuild container:
   ```bash
   docker-compose up --build api
   ```

### Import Errors

**Issue:** `ModuleNotFoundError`

**Solutions:**
1. Check `requirements.txt` includes the package
2. Rebuild container:
   ```bash
   docker-compose build api
   ```
3. Verify WORKDIR in Dockerfile is `/app`

### Database Connection Fails

**Issue:** Can't connect to TimescaleDB

**Solutions:**
1. Verify DATABASE_URL:
   ```python
   import os
   print(os.getenv("DATABASE_URL"))
   ```

2. Test connection manually:
   ```bash
   docker-compose exec api python
   >>> import psycopg2
   >>> conn = psycopg2.connect(os.getenv("DATABASE_URL"))
   >>> conn.close()
   ```

3. Check TimescaleDB is healthy:
   ```bash
   docker-compose exec timescaledb pg_isready
   ```

### CORS Errors in Dashboard

**Issue:** Browser blocks API requests

**Solutions:**
1. Verify CORS middleware in `main.py`
2. Check `allow_origins` includes dashboard origin
3. During development, use `["*"]`
4. In production, specify exact origins:
   ```python
   allow_origins=["http://localhost:3000", "https://app.example.com"]
   ```

### Auto-Reload Not Working

**Issue:** Code changes don't trigger reload

**Solutions:**
1. Verify `--reload` flag in docker-compose command
2. Check volume mounting: `./services/api:/app`
3. Restart container:
   ```bash
   docker-compose restart api
   ```

## Best Practices

### Code Organization

- Use routers for endpoint grouping
- Keep business logic in `services/` layer
- Database models in `models/`
- Pydantic schemas in `schemas/`
- Configuration in `config.py`

### Error Handling

```python
from fastapi import HTTPException, status

@app.get("/trades/{trade_id}")
async def get_trade(trade_id: str):
    trade = await fetch_trade(trade_id)
    if not trade:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trade {trade_id} not found"
        )
    return trade
```

### Async Best Practices

- Use `async def` for I/O-bound operations
- Use `await` for database queries
- Use `AsyncSession` for SQLAlchemy
- Avoid blocking operations in async functions

### Logging

```python
import logging

logger = logging.getLogger(__name__)

@app.get("/data")
async def get_data():
    logger.info("Fetching data")
    try:
        data = await fetch_data()
        logger.info(f"Retrieved {len(data)} records")
        return data
    except Exception as e:
        logger.error(f"Error fetching data: {e}")
        raise
```

### Validation

```python
from pydantic import BaseModel, validator, Field

class TradeRequest(BaseModel):
    symbol: str = Field(..., min_length=1, max_length=20)
    quantity: float = Field(..., gt=0)
    price: float = Field(..., gt=0)

    @validator('symbol')
    def validate_symbol(cls, v):
        if not v.endswith('USDT'):
            raise ValueError('Symbol must end with USDT')
        return v.upper()
```

## Next Steps

1. **Implement Database Connection (Milestone 2):**
   - Add `database.py` with SQLAlchemy setup
   - Create ORM models for all tables
   - Add dependency injection for database sessions

2. **Add Bot Control Endpoints (Milestone 3):**
   - Start/stop/configure bot
   - Status monitoring
   - Strategy selection

3. **Implement Trade Endpoints (Milestone 3):**
   - Query recent trades
   - Get trade details
   - Position management

4. **Add Performance Metrics (Milestone 4):**
   - Aggregate performance stats
   - Equity curve generation
   - Drawdown calculations

5. **Backtest API (Milestone 5):**
   - Run backtest jobs asynchronously
   - Store and retrieve results
   - Generate backtest reports

6. **Authentication & Authorization:**
   - API key validation
   - JWT tokens
   - Rate limiting

7. **Testing:**
   - Unit tests with pytest
   - Integration tests
   - API endpoint tests

## Related Documentation

- **Root CLAUDE.md** - Overall project structure
- **services/data-worker/CLAUDE.md** - Data ingestion service
- **dashboard/CLAUDE.md** - Frontend documentation
- **docs/database-management.md** - Database schema details
- **FastAPI Docs:** https://fastapi.tiangolo.com/
- **SQLAlchemy Docs:** https://docs.sqlalchemy.org/
