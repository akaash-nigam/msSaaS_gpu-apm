from sqlalchemy import Boolean, Column, Integer, String, Float, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="user")  # admin, user, viewer
    team = Column(String, nullable=True)
    status = Column(String, default="active")  # active, inactive
    gpu_quota = Column(Integer, default=8)
    gpu_used = Column(Integer, default=0)
    last_login = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    jobs = relationship("Job", back_populates="owner")

class GPUNode(Base):
    __tablename__ = "gpu_nodes"

    id = Column(Integer, primary_key=True, index=True)
    node_id = Column(String, unique=True, index=True)
    name = Column(String, nullable=False)
    status = Column(String, default="idle")  # idle, running, offline
    gpu_type = Column(String, nullable=False)
    gpu_count = Column(Integer, default=1)
    memory_gb = Column(Integer, nullable=False)
    utilization = Column(Float, default=0.0)
    temperature = Column(Float, default=0.0)
    power_draw = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)

class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(String, unique=True, index=True)
    name = Column(String, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"))
    status = Column(String, default="queued")  # queued, running, completed, failed
    priority = Column(Integer, default=5)
    gpu_count = Column(Integer, default=1)
    docker_image = Column(String, nullable=False)
    command = Column(String, nullable=False)
    env_vars = Column(JSON, default={})
    created_at = Column(DateTime, default=datetime.utcnow)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    duration_seconds = Column(Integer, nullable=True)

    owner = relationship("User", back_populates="jobs")

class Template(Base):
    __tablename__ = "templates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    category = Column(String, nullable=False)  # training, inference, preprocessing, custom
    framework = Column(String, nullable=False)
    gpu_count = Column(Integer, default=1)
    memory_gb = Column(Integer, nullable=False)
    docker_image = Column(String, nullable=False)
    command = Column(String, nullable=False)
    env_vars = Column(JSON, default={})
    volumes = Column(JSON, default=[])
    created_by = Column(String, nullable=False)
    usage_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

class Team(Base):
    __tablename__ = "teams"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    members = Column(Integer, default=0)
    gpu_quota = Column(Integer, default=16)
    gpu_used = Column(Integer, default=0)
    cost_budget = Column(Float, default=10000.0)
    cost_used = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)
