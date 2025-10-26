"""
Data Ingestion Module
Fetches historical cryptocurrency data from Yahoo Finance and loads into TimescaleDB
"""

import yfinance as yf
import pandas as pd
import psycopg2
from psycopg2.extras import execute_values
from datetime import datetime, timedelta
import logging
from typing import Optional, Tuple
import uuid

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


class DataIngester:
    """Handles data ingestion from Yahoo Finance to TimescaleDB"""

    def __init__(self, db_url: str):
        """
        Initialize the data ingester

        Args:
            db_url: PostgreSQL connection string
        """
        self.db_url = db_url
        self.conn = None
        self.cursor = None

    def connect(self):
        """Establish database connection"""
        try:
            self.conn = psycopg2.connect(self.db_url)
            self.cursor = self.conn.cursor()
            logger.info("Database connection established")
        except Exception as e:
            logger.error(f"Failed to connect to database: {e}")
            raise

    def disconnect(self):
        """Close database connection"""
        if self.cursor:
            self.cursor.close()
        if self.conn:
            self.conn.close()
        logger.info("Database connection closed")

    def fetch_yahoo_data(
        self,
        symbol: str,
        start_date: str,
        end_date: str,
        interval: str = '1m'
    ) -> pd.DataFrame:
        """
        Fetch OHLCV data from Yahoo Finance

        Args:
            symbol: Ticker symbol (e.g., 'BTC-USD')
            start_date: Start date in YYYY-MM-DD format
            end_date: End date in YYYY-MM-DD format
            interval: Data interval (1m, 5m, 15m, 30m, 1h, 1d)

        Returns:
            DataFrame with OHLCV data
        """
        logger.info(f"Fetching {symbol} data from {start_date} to {end_date} (interval: {interval})")

        try:
            ticker = yf.Ticker(symbol)

            # Note: Yahoo Finance has limitations on minute data
            # 1m data: last 7 days only
            # 5m, 15m, 30m: last 60 days
            # 1h: last 730 days
            # 1d: no limit

            df = ticker.history(
                start=start_date,
                end=end_date,
                interval=interval,
                auto_adjust=True,
                actions=False
            )

            if df.empty:
                logger.warning(f"No data returned for {symbol}")
                return df

            # Reset index to get datetime as column
            df = df.reset_index()

            # Rename columns to match our schema
            df = df.rename(columns={
                'Date': 'time' if interval in ['1d', '1wk', '1mo'] else 'Datetime',
                'Datetime': 'time',
                'Open': 'open',
                'High': 'high',
                'Low': 'low',
                'Close': 'close',
                'Volume': 'volume'
            })

            # Ensure time column exists
            if 'time' not in df.columns:
                df = df.rename(columns={'Datetime': 'time'})

            # Add symbol and timeframe
            df['symbol'] = symbol
            df['timeframe'] = interval

            # Calculate quote_volume if not present
            if 'quote_volume' not in df.columns:
                df['quote_volume'] = df['volume'] * df['close']

            # Select only the columns we need
            df = df[['time', 'symbol', 'timeframe', 'open', 'high', 'low', 'close', 'volume', 'quote_volume']]

            logger.info(f"Fetched {len(df)} candles for {symbol}")
            return df

        except Exception as e:
            logger.error(f"Error fetching data from Yahoo Finance: {e}")
            raise

    def insert_candles(self, df: pd.DataFrame) -> Tuple[int, int, int]:
        """
        Insert candle data into TimescaleDB using UPSERT

        Args:
            df: DataFrame with candle data

        Returns:
            Tuple of (inserted, updated, skipped) counts
        """
        if df.empty:
            logger.warning("No data to insert")
            return (0, 0, 0)

        try:
            # Prepare data for insertion
            records = []
            for _, row in df.iterrows():
                records.append((
                    row['time'],
                    row['symbol'],
                    row['timeframe'],
                    float(row['open']),
                    float(row['high']),
                    float(row['low']),
                    float(row['close']),
                    float(row['volume']),
                    float(row['quote_volume']) if pd.notna(row['quote_volume']) else None,
                    None  # trades_count
                ))

            # Use INSERT ... ON CONFLICT DO UPDATE for upsert
            query = """
                INSERT INTO candles (time, symbol, timeframe, open, high, low, close, volume, quote_volume, trades_count)
                VALUES %s
                ON CONFLICT (symbol, timeframe, time)
                DO UPDATE SET
                    open = EXCLUDED.open,
                    high = EXCLUDED.high,
                    low = EXCLUDED.low,
                    close = EXCLUDED.close,
                    volume = EXCLUDED.volume,
                    quote_volume = EXCLUDED.quote_volume,
                    trades_count = EXCLUDED.trades_count
            """

            execute_values(self.cursor, query, records)
            self.conn.commit()

            inserted = len(records)
            logger.info(f"Inserted/updated {inserted} candles")

            return (inserted, 0, 0)

        except Exception as e:
            self.conn.rollback()
            logger.error(f"Error inserting candles: {e}")
            raise

    def log_ingestion(
        self,
        symbol: str,
        timeframe: str,
        source: str,
        start_time: datetime,
        end_time: datetime,
        records_inserted: int,
        records_updated: int,
        records_skipped: int,
        status: str,
        error_message: Optional[str] = None,
        started_at: Optional[datetime] = None,
        completed_at: Optional[datetime] = None
    ):
        """
        Log the ingestion job to the ingestion_log table

        Args:
            symbol: Symbol being ingested
            timeframe: Timeframe of the data
            source: Data source (e.g., 'yahoo')
            start_time: Start time of data range
            end_time: End time of data range
            records_inserted: Number of records inserted
            records_updated: Number of records updated
            records_skipped: Number of records skipped
            status: Job status ('success', 'partial', 'failed')
            error_message: Error message if failed
            started_at: Job start timestamp
            completed_at: Job completion timestamp
        """
        try:
            log_id = uuid.uuid4()
            duration = None
            if started_at and completed_at:
                duration = (completed_at - started_at).total_seconds()

            query = """
                INSERT INTO ingestion_log (
                    log_id, symbol, timeframe, source,
                    start_time, end_time,
                    records_inserted, records_updated, records_skipped,
                    status, error_message,
                    started_at, completed_at, duration_seconds
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """

            self.cursor.execute(query, (
                log_id, symbol, timeframe, source,
                start_time, end_time,
                records_inserted, records_updated, records_skipped,
                status, error_message,
                started_at, completed_at, duration
            ))
            self.conn.commit()

            logger.info(f"Logged ingestion job: {log_id}")

        except Exception as e:
            logger.error(f"Error logging ingestion: {e}")
            # Don't raise - logging failure shouldn't break the ingestion

    def ingest_symbol(
        self,
        symbol: str,
        start_date: str,
        end_date: str,
        interval: str = '1d'
    ) -> Tuple[int, int, int]:
        """
        Complete ingestion flow for a symbol

        Args:
            symbol: Ticker symbol (e.g., 'BTC-USD')
            start_date: Start date in YYYY-MM-DD format
            end_date: End date in YYYY-MM-DD format
            interval: Data interval

        Returns:
            Tuple of (inserted, updated, skipped) counts
        """
        started_at = datetime.utcnow()
        status = 'success'
        error_message = None
        inserted, updated, skipped = 0, 0, 0

        try:
            # Fetch data
            df = self.fetch_yahoo_data(symbol, start_date, end_date, interval)

            if df.empty:
                status = 'partial'
                error_message = 'No data returned from source'
            else:
                # Insert data
                inserted, updated, skipped = self.insert_candles(df)

        except Exception as e:
            status = 'failed'
            error_message = str(e)
            logger.error(f"Ingestion failed: {e}")
            raise

        finally:
            completed_at = datetime.utcnow()

            # Log the ingestion
            self.log_ingestion(
                symbol=symbol,
                timeframe=interval,
                source='yahoo',
                start_time=datetime.fromisoformat(start_date),
                end_time=datetime.fromisoformat(end_date),
                records_inserted=inserted,
                records_updated=updated,
                records_skipped=skipped,
                status=status,
                error_message=error_message,
                started_at=started_at,
                completed_at=completed_at
            )

        return (inserted, updated, skipped)


def ingest_historical_btc(
    db_url: str,
    days_back: int = 365,
    interval: str = '1d'
):
    """
    Convenience function to ingest historical BTC data

    Args:
        db_url: Database connection string
        days_back: Number of days of historical data to fetch
        interval: Data interval (1d, 1h, etc.)
    """
    ingester = DataIngester(db_url)

    try:
        ingester.connect()

        # Calculate date range
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days_back)

        # Format dates
        start_str = start_date.strftime('%Y-%m-%d')
        end_str = end_date.strftime('%Y-%m-%d')

        logger.info(f"Starting BTC-USD ingestion: {start_str} to {end_str}")

        # Ingest BTC-USD
        inserted, updated, skipped = ingester.ingest_symbol(
            symbol='BTC-USD',
            start_date=start_str,
            end_date=end_str,
            interval=interval
        )

        logger.info(f"Ingestion complete: {inserted} inserted, {updated} updated, {skipped} skipped")

    finally:
        ingester.disconnect()


if __name__ == '__main__':
    # Example usage
    import os
    from dotenv import load_dotenv

    load_dotenv()

    db_url = os.getenv('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/btc_bot')

    # Ingest 1 year of daily BTC data
    ingest_historical_btc(db_url, days_back=365, interval='1d')
