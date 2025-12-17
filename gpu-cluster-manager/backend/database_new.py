"""
Enhanced Database Configuration with PostgreSQL Support and Connection Pooling
"""

from sqlalchemy import create_engine, event, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import NullPool, QueuePool
from config import settings, is_postgresql, is_sqlite, get_database_connect_args
import logging

logger = logging.getLogger(__name__)

# Database engine configuration
engine_kwargs = {
    "url": settings.database_url,
    "connect_args": get_database_connect_args(),
}

# Add pooling configuration for PostgreSQL
if is_postgresql():
    engine_kwargs.update({
        "poolclass": QueuePool,
        "pool_size": settings.database_pool_size,
        "max_overflow": settings.database_max_overflow,
        "pool_pre_ping": settings.database_pool_pre_ping,
        "pool_recycle": 3600,  # Recycle connections after 1 hour
        "echo_pool": settings.debug,
    })
    logger.info(f"Configuring PostgreSQL with pool_size={settings.database_pool_size}")
elif is_sqlite():
    # SQLite doesn't benefit from connection pooling
    engine_kwargs["poolclass"] = NullPool
    logger.info("Using SQLite with NullPool (no connection pooling)")

# Add SQL echo for debugging
if settings.database_echo:
    engine_kwargs["echo"] = True

# Create engine
engine = create_engine(**engine_kwargs)

# Add connection pool logging for PostgreSQL
if is_postgresql():
    @event.listens_for(engine, "connect")
    def receive_connect(dbapi_conn, connection_record):
        logger.debug("Database connection established")

    @event.listens_for(engine, "checkout")
    def receive_checkout(dbapi_conn, connection_record, connection_proxy):
        logger.debug("Connection checked out from pool")

    @event.listens_for(engine, "checkin")
    def receive_checkin(dbapi_conn, connection_record):
        logger.debug("Connection returned to pool")

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for models
Base = declarative_base()


def get_db():
    """
    Dependency function for FastAPI routes
    Yields a database session and ensures it's closed after use
    """
    db = SessionLocal()
    try:
        yield db
    except Exception as e:
        logger.error(f"Database session error: {e}")
        db.rollback()
        raise
    finally:
        db.close()


def get_connection_pool_status() -> dict:
    """
    Get current connection pool status (PostgreSQL only)
    Returns connection pool metrics for monitoring
    """
    if not is_postgresql():
        return {"message": "Connection pooling not applicable for SQLite"}

    pool = engine.pool
    return {
        "size": pool.size(),
        "checked_in": pool.checkedin(),
        "checked_out": pool.checkedout(),
        "overflow": pool.overflow(),
        "total_connections": pool.size() + pool.overflow(),
    }


def test_connection() -> bool:
    """
    Test database connection
    Returns True if connection is successful
    """
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info(f"✓ Successfully connected to database: {settings.database_url.split('@')[-1] if '@' in settings.database_url else 'SQLite'}")
        return True
    except Exception as e:
        logger.error(f"✗ Failed to connect to database: {e}")
        return False
