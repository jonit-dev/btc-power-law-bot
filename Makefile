.PHONY: help setup up down logs clean restart api-logs dashboard-logs db-logs test

# Detect docker compose command
DOCKER_COMPOSE := $(shell command -v docker-compose 2> /dev/null)
ifndef DOCKER_COMPOSE
	DOCKER_COMPOSE := docker compose
endif

help:
	@echo "BTC Trading Bot - Development Commands"
	@echo ""
	@echo "make setup       - Initial setup (copy .env.example to .env)"
	@echo "make up          - Start all services"
	@echo "make down        - Stop all services"
	@echo "make restart     - Restart all services"
	@echo "make logs        - View all logs"
	@echo "make api-logs    - View API service logs"
	@echo "make dashboard-logs - View dashboard logs"
	@echo "make db-logs     - View database logs"
	@echo "make clean       - Stop services and remove volumes"
	@echo "make test        - Run tests (placeholder)"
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
