#!/bin/bash

# Verification script for Milestone 0 completion
# Run this after setting up Docker to verify the setup

echo "=== BTC Trading Bot - Setup Verification ==="
echo ""

# Check Docker
echo "Checking Docker..."
if command -v docker &> /dev/null; then
    echo "✓ Docker is installed"
    docker --version
else
    echo "✗ Docker not found"
    echo "  Please install Docker Desktop and enable WSL integration"
    exit 1
fi

# Check Docker Compose
echo ""
echo "Checking Docker Compose..."
if command -v docker-compose &> /dev/null; then
    echo "✓ docker-compose is available"
    docker-compose --version
elif docker compose version &> /dev/null; then
    echo "✓ docker compose is available"
    docker compose version
else
    echo "✗ Docker Compose not found"
    exit 1
fi

# Check .env file
echo ""
echo "Checking environment..."
if [ -f .env ]; then
    echo "✓ .env file exists"
else
    echo "! .env file not found, creating from template..."
    cp .env.example .env
    echo "✓ Created .env file"
fi

# Start services
echo ""
echo "Starting services..."
make up

# Wait for services to be ready
echo ""
echo "Waiting for services to start..."
sleep 10

# Check API
echo ""
echo "Checking API..."
if curl -s http://localhost:8000/health > /dev/null; then
    echo "✓ API is responding"
    curl -s http://localhost:8000/health | python3 -m json.tool
else
    echo "✗ API not responding"
    echo "  Check logs with: make api-logs"
fi

# Check Dashboard
echo ""
echo "Checking Dashboard..."
if curl -s http://localhost:3000 > /dev/null; then
    echo "✓ Dashboard is responding"
else
    echo "! Dashboard may still be building (this is normal)"
    echo "  Check logs with: make dashboard-logs"
fi

# Check Database
echo ""
echo "Checking Database..."
if docker exec btc-bot-timescaledb pg_isready -U postgres > /dev/null 2>&1; then
    echo "✓ Database is ready"
else
    echo "✗ Database not ready"
    echo "  Check logs with: make db-logs"
fi

echo ""
echo "=== Verification Complete ==="
echo ""
echo "Next steps:"
echo "1. Visit http://localhost:8000/docs for API documentation"
echo "2. Visit http://localhost:3000 for the dashboard"
echo "3. Check logs with 'make logs'"
echo "4. Proceed to Milestone 1 - Data & Storage Foundation"
echo ""
