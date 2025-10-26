"""
Data Worker CLI
Command-line interface for data ingestion tasks
"""

import click
import os
from datetime import datetime, timedelta
from dotenv import load_dotenv
from ingest import DataIngester, ingest_historical_btc
import logging

# Load environment variables
load_dotenv()

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@click.group()
def cli():
    """BTC Trading Bot - Data Worker CLI"""
    pass


@cli.command()
@click.option('--symbol', default='BTC-USD', help='Symbol to ingest (default: BTC-USD)')
@click.option('--start-date', help='Start date (YYYY-MM-DD)')
@click.option('--end-date', help='End date (YYYY-MM-DD)')
@click.option('--days-back', type=int, default=365, help='Days of historical data (default: 365)')
@click.option('--interval', default='1d', help='Data interval (1m, 5m, 1h, 1d, etc.)')
@click.option('--db-url', envvar='DATABASE_URL', help='Database connection string')
def ingest(symbol, start_date, end_date, days_back, interval, db_url):
    """
    Ingest historical data from Yahoo Finance

    Examples:
        # Ingest 1 year of daily BTC data
        python cli.py ingest

        # Ingest specific date range
        python cli.py ingest --start-date 2023-01-01 --end-date 2024-01-01

        # Ingest hourly data for last 30 days
        python cli.py ingest --days-back 30 --interval 1h
    """
    if not db_url:
        click.echo("Error: DATABASE_URL not set", err=True)
        return

    ingester = DataIngester(db_url)

    try:
        ingester.connect()

        # Calculate date range
        if start_date and end_date:
            start_str = start_date
            end_str = end_date
        else:
            end_date_obj = datetime.now()
            start_date_obj = end_date_obj - timedelta(days=days_back)
            start_str = start_date_obj.strftime('%Y-%m-%d')
            end_str = end_date_obj.strftime('%Y-%m-%d')

        click.echo(f"Ingesting {symbol} from {start_str} to {end_str} (interval: {interval})")

        # Ingest data
        inserted, updated, skipped = ingester.ingest_symbol(
            symbol=symbol,
            start_date=start_str,
            end_date=end_str,
            interval=interval
        )

        click.echo(f"✓ Complete: {inserted} inserted, {updated} updated, {skipped} skipped")

    except Exception as e:
        click.echo(f"✗ Error: {e}", err=True)
        raise

    finally:
        ingester.disconnect()


@cli.command()
@click.option('--db-url', envvar='DATABASE_URL', help='Database connection string')
def init_data(db_url):
    """
    Initialize database with 1+ year of BTC historical data
    This is run automatically on first container startup
    """
    if not db_url:
        click.echo("Error: DATABASE_URL not set", err=True)
        return

    click.echo("=" * 60)
    click.echo("Initializing historical data...")
    click.echo("=" * 60)

    ingester = DataIngester(db_url)

    try:
        ingester.connect()

        # Check if we already have data
        ingester.cursor.execute(
            "SELECT COUNT(*) FROM candles WHERE symbol = 'BTC-USD'"
        )
        existing_count = ingester.cursor.fetchone()[0]

        if existing_count > 0:
            click.echo(f"Found {existing_count} existing BTC candles - skipping initialization")
            return

        click.echo("No existing data found - fetching historical data...")

        # Ingest 2 years of daily data
        end_date = datetime.now()
        start_date = end_date - timedelta(days=730)

        start_str = start_date.strftime('%Y-%m-%d')
        end_str = end_date.strftime('%Y-%m-%d')

        click.echo(f"Fetching BTC-USD from {start_str} to {end_str}")

        inserted, updated, skipped = ingester.ingest_symbol(
            symbol='BTC-USD',
            start_date=start_str,
            end_date=end_str,
            interval='1d'
        )

        click.echo(f"✓ Initialized: {inserted} candles loaded")
        click.echo("=" * 60)

    except Exception as e:
        click.echo(f"✗ Error during initialization: {e}", err=True)
        raise

    finally:
        ingester.disconnect()


@cli.command()
@click.option('--db-url', envvar='DATABASE_URL', help='Database connection string')
def stats(db_url):
    """Show database statistics"""
    if not db_url:
        click.echo("Error: DATABASE_URL not set", err=True)
        return

    ingester = DataIngester(db_url)

    try:
        ingester.connect()

        # Get candle stats
        ingester.cursor.execute("""
            SELECT
                symbol,
                timeframe,
                COUNT(*) as count,
                MIN(time) as earliest,
                MAX(time) as latest
            FROM candles
            GROUP BY symbol, timeframe
            ORDER BY symbol, timeframe
        """)

        results = ingester.cursor.fetchall()

        if not results:
            click.echo("No data in database")
            return

        click.echo("\n" + "=" * 80)
        click.echo("DATABASE STATISTICS")
        click.echo("=" * 80)

        for row in results:
            symbol, timeframe, count, earliest, latest = row
            click.echo(f"\n{symbol} ({timeframe}):")
            click.echo(f"  Records: {count:,}")
            click.echo(f"  Range: {earliest} to {latest}")

        # Get ingestion log stats
        ingester.cursor.execute("""
            SELECT
                COUNT(*) as total_jobs,
                SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as successful,
                SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed
            FROM ingestion_log
        """)

        log_stats = ingester.cursor.fetchone()
        total_jobs, successful, failed = log_stats

        click.echo(f"\nIngestion Jobs:")
        click.echo(f"  Total: {total_jobs}")
        click.echo(f"  Successful: {successful}")
        click.echo(f"  Failed: {failed}")
        click.echo("=" * 80 + "\n")

    finally:
        ingester.disconnect()


@cli.command()
@click.option('--db-url', envvar='DATABASE_URL', help='Database connection string')
@click.option('--limit', default=10, help='Number of recent jobs to show')
def logs(db_url, limit):
    """Show recent ingestion logs"""
    if not db_url:
        click.echo("Error: DATABASE_URL not set", err=True)
        return

    ingester = DataIngester(db_url)

    try:
        ingester.connect()

        ingester.cursor.execute("""
            SELECT
                symbol,
                timeframe,
                status,
                records_inserted,
                started_at,
                duration_seconds,
                error_message
            FROM ingestion_log
            ORDER BY started_at DESC
            LIMIT %s
        """, (limit,))

        results = ingester.cursor.fetchall()

        if not results:
            click.echo("No ingestion logs found")
            return

        click.echo("\n" + "=" * 80)
        click.echo("RECENT INGESTION LOGS")
        click.echo("=" * 80)

        for row in results:
            symbol, timeframe, status, records, started_at, duration, error = row
            status_icon = "✓" if status == "success" else "✗"

            click.echo(f"\n{status_icon} {symbol} ({timeframe}) - {status.upper()}")
            click.echo(f"  Time: {started_at}")
            click.echo(f"  Records: {records}")
            click.echo(f"  Duration: {duration:.2f}s" if duration else "  Duration: N/A")
            if error:
                click.echo(f"  Error: {error}")

        click.echo("=" * 80 + "\n")

    finally:
        ingester.disconnect()


if __name__ == '__main__':
    cli()
