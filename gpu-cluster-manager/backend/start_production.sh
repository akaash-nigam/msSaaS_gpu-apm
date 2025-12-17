#!/bin/bash
###############################################################################
# GPU Cluster Manager - Production Startup Script
# Runs FastAPI backend with Gunicorn + 4 Uvicorn workers
###############################################################################

set -e  # Exit on error

echo "🚀 Starting GPU Cluster Manager Backend (Production Mode)"
echo "=================================================="

# Activate virtual environment
echo "📦 Activating virtual environment..."
source venv/bin/activate

# Check if PostgreSQL is running
echo "🔍 Checking PostgreSQL connection..."
if ! pg_isready -h localhost -p 5432 > /dev/null 2>&1; then
    echo "⚠️  WARNING: PostgreSQL does not appear to be running"
    echo "   The server will start but may fail to connect to the database"
fi

# Check if Redis is running
echo "🔍 Checking Redis connection..."
if ! redis-cli ping > /dev/null 2>&1; then
    echo "⚠️  WARNING: Redis does not appear to be running"
    echo "   Caching will be disabled"
fi

# Load environment variables
if [ -f .env ]; then
    echo "📝 Loading environment variables from .env"
    export $(cat .env | grep -v '^#' | xargs)
fi

# Display configuration
echo ""
echo "📊 Configuration:"
echo "   Workers: ${WORKERS:-4}"
echo "   Host: ${HOST:-0.0.0.0}"
echo "   Port: ${PORT:-5001}"
echo "   Database: PostgreSQL"
echo "   Redis: ${REDIS_ENABLED:-True}"
echo ""

# Start Gunicorn with Uvicorn workers
echo "🎯 Starting Gunicorn with ${WORKERS:-4} Uvicorn workers..."
echo ""

exec gunicorn -c gunicorn_conf.py main:app
