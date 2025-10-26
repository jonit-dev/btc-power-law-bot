.PHONY: help setup up down logs clean restart api-logs dashboard-logs db-logs db-stats db-backup db-restore db-shell ingest test

# Detect docker compose command
DOCKER_COMPOSE := $(shell command -v docker-compose 2> /dev/null)
ifndef DOCKER_COMPOSE
	DOCKER_COMPOSE := docker compose
endif

help:
	@echo "BTC Trading Bot - Development Commands"
	@echo ""
	@echo "=== Service Management ==="
	@echo "make setup       - Initial setup (copy .env.example to .env)"
	@echo "make up          - Start all services"
	@echo "make down        - Stop all services"
	@echo "make restart     - Restart all services"
	@echo "make clean       - Stop services and remove volumes"
	@echo ""
	@echo "=== Logs ==="
	@echo "make logs        - View all logs"
	@echo "make api-logs    - View API service logs"
	@echo "make dashboard-logs - View dashboard logs"
	@echo "make db-logs     - View database logs"
	@echo ""
	@echo "=== Database ==="
	@echo "make db-shell    - Open PostgreSQL shell"
	@echo "make db-stats    - Show database statistics"
	@echo "make db-backup   - Create database backup"
	@echo "make db-restore  - Restore from backup (requires BACKUP_FILE=path)"
	@echo ""
	@echo "=== Data Ingestion ==="
	@echo "make ingest      - Manually run data ingestion"
	@echo ""
	@echo "=== Testing ==="
	@echo "make test        - Run tests (Milestone 2+)"
	@echo ""

setup:
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo "Created .env file from .env.example"; \
		echo "Please review and update .env as needed"; \
	else \
		echo ".env file already exists"; \
	fi

up: setup
	$(DOCKER_COMPOSE) up -d
	@echo ""
	@echo "Services starting..."
	@echo "API: http://localhost:8000"
	@echo "Dashboard: http://localhost:3000"
	@echo "Database: localhost:5432"
	@echo ""
	@echo "Run 'make logs' to view logs"

down:
	$(DOCKER_COMPOSE) down

restart:
	$(DOCKER_COMPOSE) restart

logs:
	$(DOCKER_COMPOSE) logs -f

api-logs:
	$(DOCKER_COMPOSE) logs -f api

dashboard-logs:
	$(DOCKER_COMPOSE) logs -f dashboard

db-logs:
	$(DOCKER_COMPOSE) logs -f timescaledb

clean:
	$(DOCKER_COMPOSE) down -v
	@echo "All services stopped and volumes removed"

test:
	@echo "Tests not yet implemented (Milestone 2+)"

db-shell:
	docker exec -it btc-bot-timescaledb psql -U postgres btc_bot

db-stats:
	$(DOCKER_COMPOSE) run --rm data-worker python cli.py stats

db-backup:
	@mkdir -p backups
	@echo "Creating database backup..."
	docker exec btc-bot-timescaledb pg_dump -U postgres btc_bot | \
		gzip > backups/btc_bot_$(shell date +%Y%m%d_%H%M%S).sql.gz
	@echo "Backup created in backups/ directory"

db-restore:
ifndef BACKUP_FILE
	@echo "Error: BACKUP_FILE not specified"
	@echo "Usage: make db-restore BACKUP_FILE=backups/btc_bot_YYYYMMDD_HHMMSS.sql.gz"
	@exit 1
endif
	@echo "Restoring database from $(BACKUP_FILE)..."
	@echo "WARNING: This will overwrite the current database!"
	@read -p "Continue? [y/N] " confirm && [ "$$confirm" = "y" ] || exit 1
	gunzip -c $(BACKUP_FILE) | docker exec -i btc-bot-timescaledb psql -U postgres btc_bot
	@echo "Restore complete"

ingest:
	$(DOCKER_COMPOSE) run --rm data-worker python cli.py ingest --days-back 365
