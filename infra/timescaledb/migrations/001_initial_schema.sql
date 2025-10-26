-- Migration 001: Initial Schema
-- Description: Create base tables for OHLCV candles, trades, and run metadata
-- Author: BTC Trading Bot Team
-- Date: 2025-10-25

-- =============================================================================
-- CANDLES TABLE (OHLCV Data)
-- =============================================================================
CREATE TABLE IF NOT EXISTS candles (
    time TIMESTAMPTZ NOT NULL,
    symbol VARCHAR(20) NOT NULL,
    timeframe VARCHAR(10) NOT NULL,  -- e.g., '1m', '5m', '1h', '1d'
    open NUMERIC(20, 8) NOT NULL,
    high NUMERIC(20, 8) NOT NULL,
    low NUMERIC(20, 8) NOT NULL,
    close NUMERIC(20, 8) NOT NULL,
    volume NUMERIC(20, 8) NOT NULL,
    quote_volume NUMERIC(20, 8),     -- Volume in quote currency (USD)
    trades_count INTEGER,             -- Number of trades in this candle
    created_at TIMESTAMPTZ DEFAULT NOW(),

    -- Ensure unique candles per symbol/timeframe/time
    CONSTRAINT candles_pkey PRIMARY KEY (symbol, timeframe, time)
);

-- Convert to hypertable (partitioned by time)
SELECT create_hypertable('candles', 'time', if_not_exists => TRUE);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_candles_symbol_timeframe_time
    ON candles (symbol, timeframe, time DESC);
CREATE INDEX IF NOT EXISTS idx_candles_time
    ON candles (time DESC);

-- Add compression policy (compress data older than 7 days)
ALTER TABLE candles SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = 'symbol,timeframe',
    timescaledb.compress_orderby = 'time DESC'
);

SELECT add_compression_policy('candles', INTERVAL '7 days', if_not_exists => TRUE);


-- =============================================================================
-- TRADES TABLE (Individual Trades - Optional, for detailed analysis)
-- =============================================================================
CREATE TABLE IF NOT EXISTS trades (
    time TIMESTAMPTZ NOT NULL,
    symbol VARCHAR(20) NOT NULL,
    trade_id VARCHAR(50),
    price NUMERIC(20, 8) NOT NULL,
    quantity NUMERIC(20, 8) NOT NULL,
    quote_quantity NUMERIC(20, 8),
    side VARCHAR(10),                 -- 'buy' or 'sell'
    is_buyer_maker BOOLEAN,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT trades_pkey PRIMARY KEY (symbol, time, trade_id)
);

-- Convert to hypertable
SELECT create_hypertable('trades', 'time', if_not_exists => TRUE);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_trades_symbol_time
    ON trades (symbol, time DESC);

-- Compression for trades (older than 3 days)
ALTER TABLE trades SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = 'symbol',
    timescaledb.compress_orderby = 'time DESC'
);

SELECT add_compression_policy('trades', INTERVAL '3 days', if_not_exists => TRUE);


-- =============================================================================
-- STRATEGY RUNS (Backtest and Paper Trading Sessions)
-- =============================================================================
CREATE TABLE IF NOT EXISTS strategy_runs (
    run_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    strategy_name VARCHAR(100) NOT NULL,
    run_type VARCHAR(20) NOT NULL,   -- 'backtest' or 'paper' or 'live'
    config JSONB NOT NULL,            -- Strategy configuration
    status VARCHAR(20) NOT NULL,      -- 'running', 'completed', 'failed', 'stopped'

    -- Time range for the run
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ,

    -- Performance metrics
    metrics JSONB,                    -- KPIs: total_return, sharpe, max_drawdown, etc.

    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    error_message TEXT,

    -- Constraints
    CHECK (run_type IN ('backtest', 'paper', 'live')),
    CHECK (status IN ('running', 'completed', 'failed', 'stopped'))
);

-- Indexes for strategy runs
CREATE INDEX IF NOT EXISTS idx_strategy_runs_status
    ON strategy_runs (status);
CREATE INDEX IF NOT EXISTS idx_strategy_runs_created_at
    ON strategy_runs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_strategy_runs_strategy_name
    ON strategy_runs (strategy_name);


-- =============================================================================
-- POSITIONS (Track positions during runs)
-- =============================================================================
CREATE TABLE IF NOT EXISTS positions (
    position_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID NOT NULL REFERENCES strategy_runs(run_id) ON DELETE CASCADE,
    symbol VARCHAR(20) NOT NULL,

    -- Position details
    side VARCHAR(10) NOT NULL,        -- 'long' or 'short'
    entry_price NUMERIC(20, 8) NOT NULL,
    entry_time TIMESTAMPTZ NOT NULL,
    quantity NUMERIC(20, 8) NOT NULL,

    -- Exit details (NULL if still open)
    exit_price NUMERIC(20, 8),
    exit_time TIMESTAMPTZ,

    -- PnL
    realized_pnl NUMERIC(20, 8),
    fees NUMERIC(20, 8) DEFAULT 0,

    -- Status
    status VARCHAR(20) NOT NULL,      -- 'open' or 'closed'

    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CHECK (side IN ('long', 'short')),
    CHECK (status IN ('open', 'closed'))
);

-- Indexes for positions
CREATE INDEX IF NOT EXISTS idx_positions_run_id
    ON positions (run_id);
CREATE INDEX IF NOT EXISTS idx_positions_status
    ON positions (status);
CREATE INDEX IF NOT EXISTS idx_positions_entry_time
    ON positions (entry_time DESC);


-- =============================================================================
-- ORDERS (Track all orders during runs)
-- =============================================================================
CREATE TABLE IF NOT EXISTS orders (
    order_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID NOT NULL REFERENCES strategy_runs(run_id) ON DELETE CASCADE,
    position_id UUID REFERENCES positions(position_id) ON DELETE SET NULL,

    symbol VARCHAR(20) NOT NULL,
    order_type VARCHAR(20) NOT NULL,  -- 'market', 'limit', 'stop', etc.
    side VARCHAR(10) NOT NULL,        -- 'buy' or 'sell'

    -- Order details
    quantity NUMERIC(20, 8) NOT NULL,
    price NUMERIC(20, 8),             -- NULL for market orders
    filled_quantity NUMERIC(20, 8) DEFAULT 0,
    avg_fill_price NUMERIC(20, 8),

    -- Status
    status VARCHAR(20) NOT NULL,      -- 'pending', 'filled', 'partial', 'cancelled', 'rejected'

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    filled_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- Metadata
    error_message TEXT,

    CHECK (order_type IN ('market', 'limit', 'stop', 'stop_limit')),
    CHECK (side IN ('buy', 'sell')),
    CHECK (status IN ('pending', 'filled', 'partial', 'cancelled', 'rejected'))
);

-- Indexes for orders
CREATE INDEX IF NOT EXISTS idx_orders_run_id
    ON orders (run_id);
CREATE INDEX IF NOT EXISTS idx_orders_status
    ON orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at
    ON orders (created_at DESC);


-- =============================================================================
-- EQUITY CURVE (Track portfolio value over time)
-- =============================================================================
CREATE TABLE IF NOT EXISTS equity_curve (
    time TIMESTAMPTZ NOT NULL,
    run_id UUID NOT NULL REFERENCES strategy_runs(run_id) ON DELETE CASCADE,

    -- Portfolio values
    total_value NUMERIC(20, 8) NOT NULL,
    cash_balance NUMERIC(20, 8) NOT NULL,
    position_value NUMERIC(20, 8) NOT NULL,

    -- Metrics at this point in time
    unrealized_pnl NUMERIC(20, 8),
    realized_pnl NUMERIC(20, 8),
    total_pnl NUMERIC(20, 8),

    created_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT equity_curve_pkey PRIMARY KEY (run_id, time)
);

-- Convert to hypertable
SELECT create_hypertable('equity_curve', 'time', if_not_exists => TRUE);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_equity_curve_run_id_time
    ON equity_curve (run_id, time DESC);

-- Compression
ALTER TABLE equity_curve SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = 'run_id',
    timescaledb.compress_orderby = 'time DESC'
);

SELECT add_compression_policy('equity_curve', INTERVAL '30 days', if_not_exists => TRUE);


-- =============================================================================
-- DATA INGESTION LOG (Track ingestion jobs)
-- =============================================================================
CREATE TABLE IF NOT EXISTS ingestion_log (
    log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    symbol VARCHAR(20) NOT NULL,
    timeframe VARCHAR(10) NOT NULL,
    source VARCHAR(50) NOT NULL,      -- 'yahoo', 'binance', etc.

    -- Time range ingested
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,

    -- Results
    records_inserted INTEGER,
    records_updated INTEGER,
    records_skipped INTEGER,

    status VARCHAR(20) NOT NULL,      -- 'success', 'partial', 'failed'
    error_message TEXT,

    -- Timing
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    duration_seconds NUMERIC(10, 2),

    CHECK (status IN ('success', 'partial', 'failed'))
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_ingestion_log_symbol_timeframe
    ON ingestion_log (symbol, timeframe);
CREATE INDEX IF NOT EXISTS idx_ingestion_log_started_at
    ON ingestion_log (started_at DESC);
CREATE INDEX IF NOT EXISTS idx_ingestion_log_status
    ON ingestion_log (status);


-- =============================================================================
-- RETENTION POLICIES
-- =============================================================================

-- Retention policy for trades (keep 90 days of raw trade data)
SELECT add_retention_policy('trades', INTERVAL '90 days', if_not_exists => TRUE);

-- Note: candles and equity_curve have no retention policy - keep all historical data
-- Compression will handle storage efficiency


-- =============================================================================
-- HELPER VIEWS
-- =============================================================================

-- View for latest candles per symbol/timeframe
CREATE OR REPLACE VIEW latest_candles AS
SELECT DISTINCT ON (symbol, timeframe)
    symbol,
    timeframe,
    time,
    open,
    high,
    low,
    close,
    volume
FROM candles
ORDER BY symbol, timeframe, time DESC;

-- View for active strategy runs
CREATE OR REPLACE VIEW active_runs AS
SELECT
    run_id,
    strategy_name,
    run_type,
    status,
    start_time,
    created_at,
    EXTRACT(EPOCH FROM (NOW() - created_at)) / 60 as runtime_minutes
FROM strategy_runs
WHERE status = 'running'
ORDER BY created_at DESC;

-- View for open positions summary
CREATE OR REPLACE VIEW open_positions_summary AS
SELECT
    p.run_id,
    sr.strategy_name,
    p.symbol,
    p.side,
    p.entry_price,
    p.entry_time,
    p.quantity,
    EXTRACT(EPOCH FROM (NOW() - p.entry_time)) / 3600 as hours_held
FROM positions p
JOIN strategy_runs sr ON p.run_id = sr.run_id
WHERE p.status = 'open'
ORDER BY p.entry_time DESC;


-- =============================================================================
-- COMMENTS
-- =============================================================================

COMMENT ON TABLE candles IS 'OHLCV candle data partitioned by time using TimescaleDB hypertable';
COMMENT ON TABLE trades IS 'Individual trade data for detailed analysis';
COMMENT ON TABLE strategy_runs IS 'Metadata for backtest and paper trading sessions';
COMMENT ON TABLE positions IS 'Trading positions opened during strategy runs';
COMMENT ON TABLE orders IS 'All orders placed during strategy runs';
COMMENT ON TABLE equity_curve IS 'Portfolio value over time for each run';
COMMENT ON TABLE ingestion_log IS 'Audit log for data ingestion jobs';
