# BTC Trading Bot – Product Requirements

## 1. Summary
- **Goal:** Ship a Python-based BTC trading system with backtesting, live (paper) trading, and a visual dashboard for monitoring performance.
- **Deliverables:** Dockerized services orchestrated via `docker-compose`, TimescaleDB for market/storage, FastAPI dashboard API, React front end, reusable strategy engine.
- **Audience:** Quant-minded individual traders and internal stakeholders who need transparent performance tracking.

## 2. Success Criteria
- Backtests can replay at least 1 year of historical BTC data in under 10 minutes on a laptop-class machine.
- Strategy runs in paper mode end-to-end for ≥24 hours without manual intervention.
- Dashboard displays PnL, positions, risk metrics, and backtest curves in near-real time (<2s API latency for cached endpoints).
- All services launch with a single `docker-compose up` and pass smoke checks automatically.

## 3. Scope & Constraints
- **In scope:** Data ingestion, storage schemas, strategy service, order simulator (paper trading), risk/analytics, FastAPI dashboard backend, React dashboard, CLI tooling for backtests.
- **Out of scope:** Real-money execution, user authentication beyond simple API key, multi-asset trading.
- **Tech constraints:** Python 3.11+, TimescaleDB (Postgres 14 base), FastAPI, React + Vite, Docker/Docker Compose. No external network calls during CI builds.

## 4. Personas & Use Cases
1. **Trader/Researcher:** Define strategies, run backtests, inspect metrics, schedule paper runs.
2. **Observer/Stakeholder:** View dashboard summaries, risk exposure, and KPI charts.

Core flows:
- Configure strategy parameters via YAML/JSON.
- Trigger backtest (CLI or API) and retrieve performance artifacts.
- Start paper trading session; monitor via dashboard.

## 5. Functional Requirements
### 5.1 Data Layer
- Ingest historical BTC candles (1m, 5m, 1h) and trades from CSV/Parquet into TimescaleDB hypertables.
- Live data adapter (websocket/poll) persists incremental ticks (mocked for MVP).
- Metadata tables for strategies, runs, and metrics.

### 5.2 Strategy & Execution Engine
- Python service exposing:
  - Strategy interface (indicator pipeline, signal generation).
  - Portfolio manager (positions, PnL, fees).
  - Order simulator with slippage model.
- Backtesting module reuses same strategy code path as live mode.
- Config-driven scheduling (cron-like) for recurring runs.

### 5.3 Backtesting
- CLI command `bot backtest --config path`.
- Outputs: run metadata, trade blotter, KPIs (CAGR, Sharpe, max drawdown), serialized equity curve for dashboard.
- Option to export plots/images for manual review.

### 5.4 Dashboard API (FastAPI)
- REST endpoints:
  - `/health`, `/metrics`.
  - `/strategies`, `/runs`, `/runs/{id}/equity`, `/positions/current`.
  - `/backtests`, `/backtests/{id}/artifacts`.
- WebSocket or SSE endpoint for streaming updates (future stretch).
- Auth via static API key header.

### 5.5 React Dashboard
- Pages: Overview, Backtests, Live Runs, Data Explorer.
- Components: KPI cards, equity curve chart, position table, strategy parameter form, log viewer.
- Uses API client with SWR/React Query for caching.
- Light/dark theme toggle (basic).

### 5.6 Observability
- Centralized structured logging (JSON) shipped to stdout for Docker aggregation.
- Prometheus-style metrics endpoint from strategy service + API.

## 6. Non-Functional Requirements
- **Performance:** <500ms p99 API read latency with warm cache; backtest throughput ≥10k candles/sec.
- **Reliability:** Automatic restart policies; graceful shutdown to flush open DB transactions.
- **Security:** Secrets via `.env` mounted into containers; DB access restricted to internal network.
- **Testability:** Unit tests for strategies/backtester; integration test spins up docker-compose subset.

## 7. Architecture Overview
- `docker-compose` services:
  1. `timescaledb` – persistent volume, init scripts for schemas/extensions.
  2. `data-worker` – ETL + live feeds.
  3. `strategy-engine` – backtests + paper trading API (Python).
  4. `api-gateway` – FastAPI service consuming engine + DB.
  5. `dashboard` – React front end served via Vite dev server or Nginx for prod.
  6. Optional `scheduler` – Celery/APS for recurring jobs.
- Shared network `bot-net`; secrets handled via `.env` + Docker secrets (future).

## 8. Data Model (high level)
- `candles` hypertable (ts, open, high, low, close, volume, source).
- `trades` hypertable (ts, price, size, side, source).
- `strategy_runs` (id, type, status, started_at, ended_at, config_hash).
- `orders`, `positions`, `run_metrics`, `equity_points`.

## 9. Development Roadmap
1. **Foundation**
   - Scaffold repo structure (services, shared lib, configs).
   - Docker Compose baseline with TimescaleDB + FastAPI placeholder + dashboard placeholder.
2. **Data & Storage**
   - Schema migrations, data ingestion CLI.
3. **Strategy Engine & Backtester**
   - Implement indicator toolkit, portfolio, order simulator.
4. **API & Dashboard**
   - FastAPI endpoints, React UI with charts/tables.
5. **Backtest Visualization & Analytics**
   - Upload/export visual artifacts, integrate into dashboard.
6. **Paper Trading & Scheduling**
   - Live loop, monitoring, alerting hooks.

## 10. Risks & Mitigations
- **Historical data volume** → Use chunked ingestion + compression policies; rely on Yahoo Finance + other free feeds as primary source.
- **Sync between engine & API** → Define versioned protobuf/JSON schemas.
- **Performance drift** → Benchmark suite for strategies/backtests.
- **Dashboard staleness** → Push notifications/WebSocket in later milestone.

## 11. Open Questions
- Need for multi-strategy portfolio aggregation?
- Authentication beyond local API key?
- Future hosting plans beyond local environment?
