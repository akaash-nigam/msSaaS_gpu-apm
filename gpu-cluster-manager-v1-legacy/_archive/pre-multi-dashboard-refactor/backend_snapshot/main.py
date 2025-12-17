from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import List, Optional
from pydantic import BaseModel
import random

import models
import auth
from database import engine, get_db

# Pydantic models for request bodies
class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str

class CreateJobRequest(BaseModel):
    name: str
    gpu_count: int
    docker_image: str
    command: str
    priority: int = 5

# Create database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="GPU Cluster Manager API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==================== AUTH ENDPOINTS ====================

@app.post("/auth/register")
def register(request: RegisterRequest, db: Session = Depends(get_db)):
    # Check if user exists
    db_user = db.query(models.User).filter(models.User.email == request.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    # Create new user
    hashed_password = auth.get_password_hash(request.password)
    user = models.User(
        email=request.email,
        name=request.name,
        hashed_password=hashed_password,
        role="user",
        team="Default Team",
        gpu_quota=8
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"message": "User created successfully", "user_id": user.id}

@app.post("/auth/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Update last login
    user.last_login = datetime.utcnow()
    db.commit()

    access_token = auth.create_access_token(data={"sub": user.email})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "role": user.role,
            "team": user.team
        }
    }

@app.get("/auth/me")
def get_me(current_user: models.User = Depends(auth.get_current_active_user)):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "name": current_user.name,
        "role": current_user.role,
        "team": current_user.team,
        "gpu_quota": current_user.gpu_quota,
        "gpu_used": current_user.gpu_used,
        "status": current_user.status
    }

# ==================== USERS & ADMIN ENDPOINTS ====================

@app.get("/users")
def get_users(current_user: models.User = Depends(auth.get_current_active_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")

    users = db.query(models.User).all()
    return [{
        "id": u.id,
        "name": u.name,
        "email": u.email,
        "role": u.role,
        "team": u.team,
        "status": u.status,
        "gpu_quota": u.gpu_quota,
        "gpu_used": u.gpu_used,
        "last_login": u.last_login.isoformat() if u.last_login else None,
        "created_at": u.created_at.isoformat()
    } for u in users]

@app.get("/teams")
def get_teams(current_user: models.User = Depends(auth.get_current_active_user), db: Session = Depends(get_db)):
    teams = db.query(models.Team).all()
    return [{
        "id": t.id,
        "name": t.name,
        "members": t.members,
        "gpu_quota": t.gpu_quota,
        "gpu_used": t.gpu_used,
        "cost_budget": t.cost_budget,
        "cost_used": t.cost_used
    } for t in teams]

# ==================== GPU NODES ENDPOINTS ====================

@app.get("/nodes")
def get_nodes(current_user: models.User = Depends(auth.get_current_active_user), db: Session = Depends(get_db)):
    nodes = db.query(models.GPUNode).all()
    if not nodes:
        # Return dummy data if no nodes exist
        return [
            {
                "id": i,
                "node_id": f"gpu-node-{i}",
                "name": f"GPU Node {i}",
                "status": random.choice(["idle", "running"]),
                "gpu_type": "NVIDIA A100",
                "gpu_count": random.choice([4, 8]),
                "memory_gb": 80,
                "utilization": round(random.uniform(0, 100), 1),
                "temperature": round(random.uniform(45, 75), 1),
                "power_draw": round(random.uniform(200, 350), 1)
            }
            for i in range(1, 5)
        ]

    return [{
        "id": n.id,
        "node_id": n.node_id,
        "name": n.name,
        "status": n.status,
        "gpu_type": n.gpu_type,
        "gpu_count": n.gpu_count,
        "memory_gb": n.memory_gb,
        "utilization": n.utilization,
        "temperature": n.temperature,
        "power_draw": n.power_draw
    } for n in nodes]

# ==================== JOBS ENDPOINTS ====================

@app.get("/jobs")
def get_jobs(current_user: models.User = Depends(auth.get_current_active_user), db: Session = Depends(get_db)):
    jobs = db.query(models.Job).all()
    if not jobs:
        # Return dummy data
        return [
            {
                "id": i,
                "job_id": f"job-{i:04d}",
                "name": f"Training Job {i}",
                "user_id": current_user.id,
                "user_name": current_user.name,
                "status": random.choice(["queued", "running", "completed"]),
                "priority": random.randint(1, 10),
                "gpu_count": random.choice([1, 2, 4, 8]),
                "docker_image": "pytorch/pytorch:2.1.0-cuda12.1",
                "created_at": (datetime.utcnow() - timedelta(hours=random.randint(1, 48))).isoformat(),
                "duration_seconds": random.randint(300, 7200) if random.random() > 0.5 else None
            }
            for i in range(1, 11)
        ]

    return [{
        "id": j.id,
        "job_id": j.job_id,
        "name": j.name,
        "user_id": j.user_id,
        "user_name": j.owner.name if j.owner else "Unknown",
        "status": j.status,
        "priority": j.priority,
        "gpu_count": j.gpu_count,
        "docker_image": j.docker_image,
        "created_at": j.created_at.isoformat(),
        "started_at": j.started_at.isoformat() if j.started_at else None,
        "completed_at": j.completed_at.isoformat() if j.completed_at else None,
        "duration_seconds": j.duration_seconds
    } for j in jobs]

@app.post("/jobs")
def create_job(
    request: CreateJobRequest,
    current_user: models.User = Depends(auth.get_current_active_user),
    db: Session = Depends(get_db)
):
    job = models.Job(
        job_id=f"job-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}",
        name=request.name,
        user_id=current_user.id,
        gpu_count=request.gpu_count,
        docker_image=request.docker_image,
        command=request.command,
        priority=request.priority,
        status="queued"
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return {"message": "Job created successfully", "job_id": job.job_id}

# ==================== TEMPLATES ENDPOINTS ====================

@app.get("/templates")
def get_templates(current_user: models.User = Depends(auth.get_current_active_user), db: Session = Depends(get_db)):
    templates = db.query(models.Template).all()
    if not templates:
        # Return dummy data
        return [
            {
                "id": 1,
                "name": "PyTorch Distributed Training",
                "description": "Multi-GPU distributed training template",
                "category": "training",
                "framework": "PyTorch 2.1",
                "gpu_count": 4,
                "memory_gb": 320,
                "docker_image": "pytorch/pytorch:2.1.0-cuda12.1",
                "command": "torchrun --nproc_per_node=4 train.py",
                "env_vars": {"NCCL_DEBUG": "INFO"},
                "volumes": ["/data:/workspace/data"],
                "created_by": current_user.name,
                "usage_count": 145,
                "avg_runtime": "2.3 hrs",
                "success_rate": 97.2
            }
        ]

    return [{
        "id": t.id,
        "name": t.name,
        "description": t.description,
        "category": t.category,
        "framework": t.framework,
        "gpu_count": t.gpu_count,
        "memory_gb": t.memory_gb,
        "docker_image": t.docker_image,
        "command": t.command,
        "env_vars": t.env_vars,
        "volumes": t.volumes,
        "created_by": t.created_by,
        "usage_count": t.usage_count
    } for t in templates]

# ==================== MONITORING ENDPOINTS ====================

@app.get("/monitoring/metrics")
def get_metrics(current_user: models.User = Depends(auth.get_current_active_user)):
    # Return simulated real-time metrics
    return {
        "gpu_metrics": [
            {
                "gpu_id": f"GPU-{i}",
                "name": f"NVIDIA A100 {i}",
                "utilization": round(random.uniform(0, 100), 1),
                "memory_used": round(random.uniform(0, 80), 1),
                "memory_total": 80,
                "temperature": round(random.uniform(45, 75), 1),
                "power_draw": round(random.uniform(200, 350), 1),
                "power_limit": 400
            }
            for i in range(4)
        ],
        "system_metrics": {
            "cpu_percent": round(random.uniform(20, 80), 1),
            "memory_percent": round(random.uniform(50, 90), 1),
            "disk_usage": round(random.uniform(40, 70), 1),
            "network_in": round(random.uniform(100, 1000), 1),
            "network_out": round(random.uniform(80, 800), 1)
        }
    }

# ==================== ANALYTICS ENDPOINTS ====================

@app.get("/analytics/overview")
def get_analytics(current_user: models.User = Depends(auth.get_current_active_user), db: Session = Depends(get_db)):
    total_jobs = db.query(models.Job).count() or 245
    completed_jobs = db.query(models.Job).filter(models.Job.status == "completed").count() or 230

    return {
        "total_gpus": 16,
        "active_gpus": 12,
        "avg_utilization": 78.5,
        "total_jobs": total_jobs,
        "completed_jobs": completed_jobs,
        "failed_jobs": total_jobs - completed_jobs,
        "avg_queue_time": 4.2,
        "cost_breakdown": {
            "compute_cost": 12450,
            "storage_cost": 890,
            "network_cost": 340,
            "total_cost": 13680,
            "cost_per_gpu_hour": 2.85
        }
    }

# ==================== HEALTH CHECK ====================

@app.get("/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

@app.get("/")
def root():
    return {"message": "GPU Cluster Manager API", "version": "1.0.0", "status": "running"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
