"""
BTC Trading Bot - FastAPI Service
Milestone 0: Hello World placeholder
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from datetime import datetime

app = FastAPI(
    title="BTC Trading Bot API",
    description="REST API for BTC trading bot - backtesting and paper trading",
    version="0.1.0"
)

# CORS middleware for React dashboard
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    """Root endpoint - Hello World"""
    return {
        "message": "BTC Trading Bot API",
        "status": "running",
        "timestamp": datetime.utcnow().isoformat(),
        "version": "0.1.0"
    }

@app.get("/health")
async def health():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "database": "connected" if check_db_connection() else "disconnected"
    }

@app.get("/metrics")
async def metrics():
    """Placeholder metrics endpoint for Prometheus"""
    return {
        "api_requests_total": 0,
        "active_strategies": 0,
        "active_positions": 0
    }

def check_db_connection() -> bool:
    """Check if database connection is available"""
    try:
        database_url = os.getenv("DATABASE_URL", "")
        # For now, just check if URL is set
        # In Milestone 1, we'll add actual connection check
        return bool(database_url)
    except Exception:
        return False

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
