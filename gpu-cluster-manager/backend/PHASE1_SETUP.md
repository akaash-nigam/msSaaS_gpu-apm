# Phase 1: Scalability Implementation Guide

## Overview
This guide walks through implementing Phase 1 scalability improvements:
1. PostgreSQL database migration
2. Redis caching layer
3. Connection pooling
4. API rate limiting

## Prerequisites Installation

### macOS (Homebrew)
```bash
# Install PostgreSQL
brew install postgresql@16
brew services start postgresql@16

# Install Redis
brew install redis
brew services start redis

# Verify installations
psql --version
redis-cli ping  # Should return "PONG"
```

### Linux (Ubuntu/Debian)
```bash
# Install PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql

# Install Redis
sudo apt install redis-server
sudo systemctl start redis-server
```

### Docker (Alternative - Recommended for Development)
```bash
# Create docker-compose.yml in backend directory
docker-compose up -d
```

## Step 1: Install Python Dependencies

```bash
cd /Users/aakashnigam/Desktop/gpu-cluster-manager/backend
source venv/bin/activate

# Install PostgreSQL driver
pip install psycopg2-binary==2.9.9

# Install Redis and caching
pip install redis==5.0.1
pip install 'fastapi-cache2[redis]==0.2.1'

# Install rate limiting
pip install slowapi==0.1.9
```

## Step 2: Create PostgreSQL Database

```bash
# Connect to PostgreSQL
psql postgres

# Create database and user
CREATE DATABASE gpu_cluster_db;
CREATE USER gpu_admin WITH ENCRYPTED PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE gpu_cluster_db TO gpu_admin;
\\q
```

## Step 3: Configure Environment Variables

Create `.env` file in backend directory:

```env
# Database Configuration
DATABASE_URL=postgresql://gpu_admin:your_secure_password@localhost:5432/gpu_cluster_db
DATABASE_POOL_SIZE=20
DATABASE_MAX_OVERFLOW=0
DATABASE_POOL_PRE_PING=true

# Redis Configuration
REDIS_URL=redis://localhost:6379
REDIS_CACHE_TTL=300

# Rate Limiting
RATE_LIMIT_ENABLED=true
RATE_LIMIT_PER_MINUTE=100

# JWT Configuration
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Environment
ENVIRONMENT=development
```

## Step 4: Data Migration

The application will automatically create tables on first run with the new configuration.

### Optional: Migrate existing SQLite data to PostgreSQL

```bash
# Export data from SQLite
python scripts/export_sqlite_data.py

# Import data to PostgreSQL
python scripts/import_to_postgres.py
```

## Step 5: Test the Setup

```bash
# Start the application
python main.py

# In another terminal, test Redis connection
redis-cli ping

# Test database connection
psql -U gpu_admin -d gpu_cluster_db -c "SELECT version();"
```

## Step 6: Verify Implementation

1. **Check logs** for successful connections:
   - `Connected to PostgreSQL`
   - `Connected to Redis`

2. **Test rate limiting**:
   ```bash
   # Should fail after 100 requests
   for i in {1..101}; do
     curl http://localhost:5001/api/health
   done
   ```

3. **Check caching**:
   - First request to `/api/monitoring/cluster/stats` should be slow
   - Subsequent requests (within 5min) should be instant

4. **Monitor performance**:
   ```bash
   # PostgreSQL connections
   psql -U gpu_admin -d gpu_cluster_db -c "SELECT count(*) FROM pg_stat_activity;"

   # Redis keys
   redis-cli DBSIZE
   ```

## Performance Improvements Expected

| Metric | Before (SQLite) | After (PostgreSQL + Redis) |
|--------|-----------------|----------------------------|
| Concurrent Users | ~50 | 500+ |
| API Response Time | 200-500ms | 10-50ms (cached) |
| Write Throughput | ~10 req/sec | 1000+ req/sec |
| Database Locks | Frequent | None |

## Troubleshooting

### PostgreSQL Connection Issues
```bash
# Check if PostgreSQL is running
brew services list  # macOS
sudo systemctl status postgresql  # Linux

# Check connection
psql -U gpu_admin -d gpu_cluster_db
```

### Redis Connection Issues
```bash
# Check if Redis is running
brew services list  # macOS
sudo systemctl status redis  # Linux

# Test Redis
redis-cli ping
```

### Permission Issues
```bash
# Grant all privileges
psql postgres
GRANT ALL PRIVILEGES ON DATABASE gpu_cluster_db TO gpu_admin;
GRANT ALL ON SCHEMA public TO gpu_admin;
```

## Next Steps (Phase 2)

Once Phase 1 is complete and tested:
- Implement WebSocket for real-time updates
- Add Celery for background tasks
- Set up Prometheus monitoring
- Configure multi-worker Uvicorn

## Rollback Plan

If issues occur, you can quickly rollback to SQLite:

1. Stop the application
2. Update `DATABASE_URL` in `.env`:
   ```env
   DATABASE_URL=sqlite:///./gpu_cluster.db
   ```
3. Restart the application

Your SQLite database file remains unchanged during Phase 1.
