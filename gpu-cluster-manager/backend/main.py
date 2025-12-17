"""
GPU Cluster Manager - FastAPI Backend
Multi-dashboard platform with unified authentication
Phase 1: PostgreSQL + Redis + Connection Pooling + Rate Limiting
"""

from fastapi import FastAPI, Depends, HTTPException, status, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime, timedelta
import uvicorn
import logging

from database_new import get_db, engine, test_connection, get_connection_pool_status
from models import Base, User, GPUNode, Job, Team
from auth import (
    authenticate_user,
    create_access_token,
    get_current_user,
    get_password_hash,
    require_monitoring_access,
    require_training_access,
    require_admin_access,
)
from pydantic import BaseModel
from config import settings, is_postgresql
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from fastapi_cache import FastAPICache
from fastapi_cache.backends.redis import RedisBackend
from fastapi_cache.decorator import cache
from redis import asyncio as aioredis

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create database tables
Base.metadata.create_all(bind=engine)

# Test database connection on startup
if test_connection():
    logger.info("✓ Database connection successful")
    if is_postgresql():
        pool_status = get_connection_pool_status()
        logger.info(f"Connection pool initialized: {pool_status}")
else:
    logger.error("✗ Database connection failed")

# Initialize rate limiter
limiter = Limiter(key_func=get_remote_address, enabled=settings.rate_limit_enabled)

app = FastAPI(
    title="GPU Cluster Manager API",
    description="Multi-dashboard platform for GPU workload management - Phase 1 Scalability",
    version="2.0.0-phase1",
)

# Add rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Add GZip compression for responses > 1000 bytes
app.add_middleware(GZipMiddleware, minimum_size=1000)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Redis cache on startup
@app.on_event("startup")
async def startup():
    if settings.redis_enabled:
        try:
            redis = aioredis.from_url(
                settings.redis_url,
                encoding="utf8",
                decode_responses=True
            )
            FastAPICache.init(RedisBackend(redis), prefix="gpu-cluster-cache:")
            logger.info(f"✓ Redis cache initialized: {settings.redis_url}")
        except Exception as e:
            logger.warning(f"⚠ Redis cache initialization failed: {e}")
            logger.warning("Continuing without cache...")
    else:
        logger.info("Redis caching disabled")

@app.on_event("shutdown")
async def shutdown():
    if settings.redis_enabled:
        await FastAPICache.clear()
        logger.info("Redis cache cleared")

# ============================================================================
# Pydantic Schemas
# ============================================================================

class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

class UserCreate(BaseModel):
    email: str
    password: str
    full_name: str
    role: str = "user"
    team_id: Optional[int] = None

class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    team_id: Optional[int]
    can_access_monitoring: bool
    can_access_training: bool
    can_access_inference: bool
    can_access_rlhf: bool
    can_access_admin: bool

    class Config:
        from_attributes = True

class NodeCreate(BaseModel):
    name: str
    provider: str
    region: str
    gpu_type: str
    gpu_count: int

class NodeResponse(BaseModel):
    id: int
    name: str
    provider: str
    region: str
    gpu_type: str
    gpu_count: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class JobCreate(BaseModel):
    name: str
    command: str
    gpu_count: int
    template_id: Optional[int] = None

class JobResponse(BaseModel):
    id: int
    name: str
    command: str
    status: str
    gpu_count: int
    user_id: int
    created_at: datetime
    started_at: Optional[datetime]
    completed_at: Optional[datetime]

    class Config:
        from_attributes = True

class ClusterStats(BaseModel):
    total_nodes: int
    total_gpus: int
    active_gpus: int
    idle_gpus: int
    total_jobs: int
    running_jobs: int
    queued_jobs: int

class PaginatedResponse(BaseModel):
    items: List[dict]
    total: int
    skip: int
    limit: int
    has_more: bool

# ============================================================================
# Authentication Routes
# ============================================================================

@app.post("/api/auth/login", response_model=Token)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """Login with email and password"""
    user = authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(data={"sub": user.email})

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "team_id": user.team_id,
            "can_access_monitoring": user.can_access_monitoring,
            "can_access_training": user.can_access_training,
            "can_access_inference": user.can_access_inference,
            "can_access_rlhf": user.can_access_rlhf,
            "can_access_admin": user.can_access_admin,
        },
    }

@app.get("/api/auth/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """Get current user information"""
    return current_user

@app.post("/api/auth/register", response_model=UserResponse)
async def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """Register a new user"""
    # Check if user exists
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    # Create new user
    new_user = User(
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        full_name=user_data.full_name,
        role=user_data.role,
        team_id=user_data.team_id,
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user

# ============================================================================
# Monitoring Dashboard Routes
# ============================================================================

@app.get("/api/monitoring/cluster/stats", response_model=ClusterStats)
@limiter.limit(f"{settings.rate_limit_per_minute}/minute")
@cache(expire=settings.redis_cache_ttl)
async def get_cluster_stats(
    request: Request,
    current_user: User = Depends(require_monitoring_access),
    db: Session = Depends(get_db),
):
    """Get cluster statistics (cached for 5 minutes)"""
    total_nodes = db.query(GPUNode).count()
    total_gpus = db.query(GPUNode).with_entities(
        func.sum(GPUNode.gpu_count)
    ).scalar() or 0

    active_nodes = db.query(GPUNode).filter(GPUNode.status == "active").count()
    active_gpus = db.query(GPUNode).filter(GPUNode.status == "active").with_entities(
        func.sum(GPUNode.gpu_count)
    ).scalar() or 0

    total_jobs = db.query(Job).count()
    running_jobs = db.query(Job).filter(Job.status == "running").count()
    queued_jobs = db.query(Job).filter(Job.status == "queued").count()

    return {
        "total_nodes": total_nodes,
        "total_gpus": total_gpus,
        "active_gpus": active_gpus,
        "idle_gpus": total_gpus - active_gpus,
        "total_jobs": total_jobs,
        "running_jobs": running_jobs,
        "queued_jobs": queued_jobs,
    }

@app.get("/api/monitoring/nodes")
async def get_nodes(
    skip: int = 0,
    limit: int = 100,
    status: Optional[str] = None,
    current_user: User = Depends(require_monitoring_access),
    db: Session = Depends(get_db),
):
    """Get nodes with pagination and filtering"""
    query = db.query(GPUNode)

    # Apply status filter if provided
    if status:
        query = query.filter(GPUNode.status == status)

    # Get total count
    total = query.count()

    # Apply pagination and sorting
    nodes = query.order_by(GPUNode.created_at.desc()).offset(skip).limit(limit).all()

    return {
        "items": [
            {
                "id": node.id,
                "name": node.name,
                "provider": node.provider,
                "region": node.region,
                "gpu_type": node.gpu_type,
                "gpu_count": node.gpu_count,
                "status": node.status,
                "utilization": node.utilization,
                "temperature": node.temperature,
                "power_draw": node.power_draw,
                "created_at": node.created_at.isoformat(),
            }
            for node in nodes
        ],
        "total": total,
        "skip": skip,
        "limit": limit,
        "has_more": skip + limit < total,
    }

@app.get("/api/monitoring/nodes/{node_id}", response_model=NodeResponse)
async def get_node(
    node_id: int,
    current_user: User = Depends(require_monitoring_access),
    db: Session = Depends(get_db),
):
    """Get node details"""
    node = db.query(GPUNode).filter(GPUNode.id == node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")
    return node

@app.get("/api/monitoring/analytics")
async def get_analytics(
    current_user: User = Depends(require_monitoring_access),
    db: Session = Depends(get_db),
):
    """Get monitoring analytics"""
    return {
        "message": "Analytics data",
        "total_nodes": db.query(GPUNode).count(),
        "avg_utilization": 75.5,  # Mock data
    }

# ============================================================================
# Training Portal Routes
# ============================================================================

@app.get("/api/training/jobs")
async def get_jobs(
    skip: int = 0,
    limit: int = 50,
    status: Optional[str] = None,
    current_user: User = Depends(require_training_access),
    db: Session = Depends(get_db),
):
    """Get jobs with pagination and filtering"""
    query = db.query(Job)

    # Filter by user's jobs if not admin
    if current_user.role != "admin":
        query = query.filter(Job.user_id == current_user.id)

    # Apply status filter if provided
    if status:
        query = query.filter(Job.status == status)

    # Get total count
    total = query.count()

    # Apply pagination and sorting (uses indexed created_at column)
    jobs = query.order_by(Job.created_at.desc()).offset(skip).limit(limit).all()

    return {
        "items": [
            {
                "id": job.id,
                "name": job.name,
                "status": job.status,
                "priority": job.priority,
                "gpu_count": job.gpu_count,
                "user_id": job.user_id,
                "command": job.command,
                "created_at": job.created_at.isoformat(),
                "started_at": job.started_at.isoformat() if job.started_at else None,
                "completed_at": job.completed_at.isoformat() if job.completed_at else None,
            }
            for job in jobs
        ],
        "total": total,
        "skip": skip,
        "limit": limit,
        "has_more": skip + limit < total,
    }

@app.get("/api/training/jobs/{job_id}", response_model=JobResponse)
async def get_job(
    job_id: int,
    current_user: User = Depends(require_training_access),
    db: Session = Depends(get_db),
):
    """Get job details"""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    # Check permission
    if current_user.role != "admin" and job.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")

    return job

@app.post("/api/training/jobs", response_model=JobResponse)
async def create_job(
    job_data: JobCreate,
    current_user: User = Depends(require_training_access),
    db: Session = Depends(get_db),
):
    """Submit a new training job"""
    new_job = Job(
        name=job_data.name,
        command=job_data.command,
        gpu_count=job_data.gpu_count,
        user_id=current_user.id,
        template_id=job_data.template_id,
        status="queued",
    )

    db.add(new_job)
    db.commit()
    db.refresh(new_job)

    return new_job

@app.post("/api/training/jobs/{job_id}/start")
async def start_job(
    job_id: int,
    current_user: User = Depends(require_training_access),
    db: Session = Depends(get_db),
):
    """Start a job"""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    if current_user.role != "admin" and job.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")

    job.status = "running"
    job.started_at = datetime.utcnow()
    db.commit()

    return {"message": "Job started", "job_id": job_id}

@app.post("/api/training/jobs/{job_id}/stop")
async def stop_job(
    job_id: int,
    current_user: User = Depends(require_training_access),
    db: Session = Depends(get_db),
):
    """Stop a job"""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    if current_user.role != "admin" and job.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")

    job.status = "stopped"
    job.completed_at = datetime.utcnow()
    db.commit()

    return {"message": "Job stopped", "job_id": job_id}

@app.get("/api/training/queue")
async def get_queue(
    current_user: User = Depends(require_training_access),
    db: Session = Depends(get_db),
):
    """Get queue status"""
    queued_jobs = db.query(Job).filter(Job.status == "queued").all()
    running_jobs = db.query(Job).filter(Job.status == "running").all()

    return {
        "queued": len(queued_jobs),
        "running": len(running_jobs),
        "queued_jobs": queued_jobs[:10],  # First 10
        "running_jobs": running_jobs[:10],
    }

@app.get("/api/training/templates")
async def get_templates(
    current_user: User = Depends(require_training_access),
    db: Session = Depends(get_db),
):
    """Get training templates"""
    return {
        "templates": [
            {"id": 1, "name": "PyTorch Distributed", "description": "Multi-GPU PyTorch training"},
            {"id": 2, "name": "DeepSpeed", "description": "DeepSpeed distributed training"},
            {"id": 3, "name": "Hugging Face", "description": "Fine-tune LLMs with Hugging Face"},
        ]
    }

@app.get("/api/training/analytics")
async def get_training_analytics(
    current_user: User = Depends(require_training_access),
    db: Session = Depends(get_db),
):
    """Get training analytics"""
    return {
        "total_jobs": db.query(Job).count(),
        "success_rate": 85.5,  # Mock data
        "avg_duration": 3600,  # seconds
    }

# ============================================================================
# Admin Center Routes
# ============================================================================

@app.get("/api/admin/users", response_model=List[UserResponse])
async def get_users(
    current_user: User = Depends(require_admin_access),
    db: Session = Depends(get_db),
):
    """Get all users"""
    users = db.query(User).all()
    return users

@app.post("/api/admin/users", response_model=UserResponse)
async def create_user(
    user_data: UserCreate,
    current_user: User = Depends(require_admin_access),
    db: Session = Depends(get_db),
):
    """Create a new user"""
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    new_user = User(
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        full_name=user_data.full_name,
        role=user_data.role,
        team_id=user_data.team_id,
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user

@app.put("/api/admin/users/{user_id}")
async def update_user(
    user_id: int,
    user_data: dict,
    current_user: User = Depends(require_admin_access),
    db: Session = Depends(get_db),
):
    """Update user"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    for key, value in user_data.items():
        if hasattr(user, key) and key != "hashed_password":
            setattr(user, key, value)

    db.commit()
    db.refresh(user)

    return user

@app.delete("/api/admin/users/{user_id}")
async def delete_user(
    user_id: int,
    current_user: User = Depends(require_admin_access),
    db: Session = Depends(get_db),
):
    """Delete user"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    db.delete(user)
    db.commit()

    return {"message": "User deleted"}

@app.get("/api/admin/teams")
async def get_teams(
    current_user: User = Depends(require_admin_access),
    db: Session = Depends(get_db),
):
    """Get all teams"""
    teams = db.query(Team).all()
    return teams

@app.post("/api/admin/nodes", response_model=NodeResponse)
async def create_node(
    node_data: NodeCreate,
    current_user: User = Depends(require_admin_access),
    db: Session = Depends(get_db),
):
    """Register a new node"""
    new_node = GPUNode(
        name=node_data.name,
        provider=node_data.provider,
        region=node_data.region,
        gpu_type=node_data.gpu_type,
        gpu_count=node_data.gpu_count,
        status="active",
    )

    db.add(new_node)
    db.commit()
    db.refresh(new_node)

    return new_node

@app.delete("/api/admin/nodes/{node_id}")
async def delete_node(
    node_id: int,
    current_user: User = Depends(require_admin_access),
    db: Session = Depends(get_db),
):
    """Delete a node"""
    node = db.query(GPUNode).filter(GPUNode.id == node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")

    db.delete(node)
    db.commit()

    return {"message": "Node deleted"}

@app.get("/api/admin/analytics")
async def get_admin_analytics(
    current_user: User = Depends(require_admin_access),
    db: Session = Depends(get_db),
):
    """Get platform analytics"""
    return {
        "total_users": db.query(User).count(),
        "total_nodes": db.query(GPUNode).count(),
        "total_jobs": db.query(Job).count(),
        "active_users": db.query(User).filter(User.role != "inactive").count(),
    }

# ============================================================================
# Health Check
# ============================================================================

@app.get("/api/health")
@limiter.limit(f"{settings.rate_limit_per_minute}/minute")
async def health_check(request: Request):
    """Health check endpoint with Phase 1 status"""
    health_data = {
        "status": "healthy",
        "version": "2.0.0-phase1",
        "timestamp": datetime.utcnow().isoformat(),
        "database": "postgresql" if is_postgresql() else "sqlite",
        "redis_enabled": settings.redis_enabled,
        "rate_limiting_enabled": settings.rate_limit_enabled,
    }

    # Add connection pool status for PostgreSQL
    if is_postgresql():
        health_data["connection_pool"] = get_connection_pool_status()

    return health_data

@app.get("/api/metrics/pool")
@limiter.limit(f"{settings.rate_limit_per_minute}/minute")
async def get_pool_metrics(request: Request):
    """Get database connection pool metrics (PostgreSQL only)"""
    if not is_postgresql():
        raise HTTPException(
            status_code=400,
            detail="Connection pool metrics only available for PostgreSQL"
        )

    return {
        "pool_status": get_connection_pool_status(),
        "timestamp": datetime.utcnow().isoformat(),
    }

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "GPU Cluster Manager API v2.0.0",
        "docs": "/docs",
        "health": "/api/health",
    }

# ============================================================================
# Run Server
# ============================================================================

if __name__ == "__main__":
    # Development mode: Use uvicorn directly with auto-reload
    # Production mode: Use gunicorn with multiple workers
    # Command: gunicorn -c gunicorn_conf.py main:app

    import os

    # Check if running with gunicorn (production)
    if "gunicorn" in os.environ.get("SERVER_SOFTWARE", ""):
        logger.info("Running in production mode with Gunicorn")
    else:
        logger.info("Running in development mode with Uvicorn")
        uvicorn.run(
            "main:app",
            host=settings.host,
            port=settings.port,
            reload=settings.reload,
            log_level="info",
        )
