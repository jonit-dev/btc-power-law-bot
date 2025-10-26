# BTC Trading Bot – Delivery Roadmap

This roadmap translates the PRD into actionable milestones. Each milestone is sized for 1–2 week iterations assuming a small team (1–2 engineers). All work is designed for local execution (no cloud hosting) and uses free historical data sources (Yahoo Finance or similar).

## Timeline Overview
| Week | Focus | Primary Deliverables |
| --- | --- | --- |
| 0 | Milestone 0 – Project Setup | Repo scaffolding, docker-compose skeleton, CI smoke job |
| 1–2 | Milestone 1 – Data & Storage | TimescaleDB schemas, Yahoo Finance ingestion CLI, data-worker container |
| 3–4 | Milestone 2 – Strategy Engine | Config spec, indicator toolkit, portfolio/order simulator, backtest CLI |
| 5 | Milestone 3 – FastAPI API | REST endpoints, caching layer, structured logging |
| 6–7 | Milestone 4 – React Dashboard | Overview/Backtests/Live pages, charting, theming |
| 8 | Milestone 5 – Visualization/Analytics | Backtest artifact pipeline, dashboard plots, Prometheus metrics |
| 9+ | Milestone 6 – Paper Trading Loop | Scheduler, live adapter stub, alerts, dashboard live monitoring |

## Milestone 0 – Project Setup (Week 0.5)
- **Goals:** Confirm scope, repo hygiene, developer tooling.
- **Key Tasks:**
  - Lock PRD + roadmap sign-off, track open questions (multi-strat scope, future auth/hosting).
  - Initialize monorepo structure (`/services`, `/infra`, `/dashboard`, `/docs`).
  - Configure shared dev containers, pre-commit hooks, linting, and Make/Task runners.
  - Author CONTRIBUTING.md and coding guidelines.
- **Exit Criteria:** `docker-compose up` bootstraps placeholder services (hello world FastAPI + React) and TimescaleDB image with extensions enabled; CI smoke job passes.

## Milestone 1 – Data & Storage Foundation (Week 1–2)
- **Goals:** Reliable historical data ingestion and schema baseline.
- **Key Tasks:**
  - Design SQL migrations for TimescaleDB hypertables (`candles`, `trades`, run metadata).
  - Implement ingestion CLI to download Yahoo Finance BTC data (CSV) and load via COPY in batches.
  - Build data-worker container with scheduling hooks (manual trigger for now).
  - Document retention/compression policies and backup strategy.
- **Exit Criteria:** Historical dataset (≥1 year, 1m candles) loaded locally; repeating ingestion succeeds idempotently; schema migrations versioned.

## Milestone 2 – Strategy Engine & Backtester (Week 3–4)
- **Goals:** Unified strategy interface supporting backtests and paper trading logic.
- **Key Tasks:**
  - Define strategy config spec (YAML/JSON) and validation.
  - Implement indicator library + signal pipeline.
  - Build portfolio manager (positions, fees, PnL) and order simulator with configurable slippage.
  - Create CLI `bot backtest --config PATH` producing run artifacts (blotter, KPIs, equity curve JSON).
- **Exit Criteria:** Sample strategy (e.g., moving-average crossover) completes 1-year backtest in <10 min with metrics persisted to DB; unit tests cover engine components.

## Milestone 3 – FastAPI Dashboard API (Week 5)
- **Goals:** Expose strategy/backtest data via REST.
- **Key Tasks:**
  - Scaffold FastAPI service with dependency injection, Pydantic models, and local API-key auth.
  - Implement endpoints: `/health`, `/metrics`, `/strategies`, `/runs`, `/runs/{id}/equity`, `/positions/current`, `/backtests/{id}/artifacts`.
  - Add caching layer for read-heavy endpoints (e.g., in-memory TTL).
  - Integrate with TimescaleDB + strategy engine gRPC/HTTP calls (local network).
- **Exit Criteria:** Postman/pytest contract tests pass; p99 latency <500ms on warmed cache; service logs structured JSON.

## Milestone 4 – React Dashboard (Week 6–7)
- **Goals:** Visual monitoring surface for researchers and observers.
- **Key Tasks:**
  - Bootstrap React + Vite app with routing, theming, and API client (React Query/SWR).
  - Implement Overview page (KPI cards, live positions), Backtests page (table + detail view with equity chart), Live Runs page, Data Explorer (candles preview).
  - Add charting (Recharts/Victory) with responsive layout and light/dark toggle.
  - Wire up API key handling and local storage for preferences.
- **Exit Criteria:** Dashboard consumes FastAPI endpoints end-to-end; UI smoke tests (Playwright/Cypress) run in CI; `docker-compose up dashboard` serves production build.

## Milestone 5 – Visualization & Analytics Enhancements (Week 8)
- **Goals:** Rich artifacts and observability for backtests.
- **Key Tasks:**
  - Generate PNG/HTML plots (equity curve, drawdowns, factor exposure) during backtests.
  - Store artifact metadata in DB and deliver via API/download.
  - Extend dashboard to display plots/logs inline.
  - Add Prometheus-style `/metrics` endpoints on strategy engine + API; document Grafana-ready metrics even if not deployed yet.
- **Exit Criteria:** Backtest runs surface visual outputs in dashboard within seconds; monitoring endpoints expose core KPIs (latency, errors, throughput).

## Milestone 6 – Paper Trading Loop & Scheduling (Week 9+)
- **Goals:** Continuous paper sessions with basic monitoring.
- **Key Tasks:**
  - Build scheduler (APS/Celery beat) to trigger strategies, refresh data, and rotate logs.
  - Implement live market adapter stub (mock websocket polling) that feeds the strategy engine in paper mode.
  - Add alerting hooks (email/log webhook) for failures.
  - Dashboard live view shows current positions, open orders, recent signals.
- **Exit Criteria:** Paper trading session runs ≥24h unattended with recoverable restarts; alerts raised on failure; dashboard refreshes live metrics <2s latency.

## Cross-Cutting Workstreams
- **Testing & QA:** Expand unit/integration coverage each milestone; nightly docker-compose integration test using recorded data; property-based tests for strategy math.
- **Documentation:** Update `/docs` per milestone (data ingestion guide, strategy cookbook, dashboard playbook).
- **Security & Secrets:** `.env` templates, secret rotation instructions, static API key regen procedure.
- **DevEx:** Benchmark suite for backtester, profiling scripts, sample notebooks for strategy research.

## Tracking & Reporting
- Maintain milestone board in project tracker (Kanban with swimlanes per service).
- Weekly checkpoint: demo completed stories, review metrics (backtest throughput, API latency).
- Definition of Done requires docs + tests + docker-compose smoke run.
