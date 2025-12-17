from sqlalchemy import Boolean, Column, Integer, String, Float, DateTime, ForeignKey, JSON, Index
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="user", index=True)  # admin, user, researcher, engineer, viewer - indexed for role-based queries
    team_id = Column(Integer, ForeignKey("teams.id"), nullable=True, index=True)  # indexed for team queries
    status = Column(String, default="active", index=True)  # active, inactive - indexed for filtering
    gpu_quota = Column(Integer, default=8)
    gpu_used = Column(Integer, default=0)

    # Dashboard permissions
    can_access_monitoring = Column(Boolean, default=True)
    can_access_training = Column(Boolean, default=True)
    can_access_inference = Column(Boolean, default=False)
    can_access_rlhf = Column(Boolean, default=False)
    can_access_admin = Column(Boolean, default=False)

    last_login = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    jobs = relationship("Job", back_populates="owner")
    team = relationship("Team", back_populates="users")

class GPUNode(Base):
    __tablename__ = "gpu_nodes"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    provider = Column(String, nullable=False)  # AWS, GCP, Azure, Modal, PrimeIntellect, On-Premise
    region = Column(String, nullable=False)
    status = Column(String, default="active", index=True)  # active, maintenance, offline - indexed for filtering
    gpu_type = Column(String, nullable=False, index=True)  # indexed for grouping queries
    gpu_count = Column(Integer, default=1)
    memory_gb = Column(Integer, default=80)
    utilization = Column(Float, default=0.0)
    temperature = Column(Float, default=0.0)
    power_draw = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)  # indexed for sorting

    __table_args__ = (
        Index('idx_gpu_nodes_status_created', 'status', 'created_at'),  # Composite index for common queries
    )

class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)  # indexed for user-specific queries
    status = Column(String, default="queued", index=True)  # indexed for status filtering (critical!)
    priority = Column(Integer, default=5, index=True)  # indexed for queue sorting
    gpu_count = Column(Integer, default=1)
    command = Column(String, nullable=False)
    docker_image = Column(String, nullable=True)
    env_vars = Column(JSON, default={})
    template_id = Column(Integer, ForeignKey("templates.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)  # indexed for sorting
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    duration_seconds = Column(Integer, nullable=True)

    owner = relationship("User", back_populates="jobs")
    template = relationship("Template")

    __table_args__ = (
        Index('idx_jobs_status_created', 'status', 'created_at'),  # For queue listings
        Index('idx_jobs_user_status', 'user_id', 'status'),  # For user-specific job listings
        Index('idx_jobs_status_priority', 'status', 'priority'),  # For scheduler
    )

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
    description = Column(String, nullable=True)
    members = Column(Integer, default=0)
    gpu_quota = Column(Integer, default=16)
    gpu_used = Column(Integer, default=0)
    cost_budget = Column(Float, default=10000.0)
    cost_used = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)

    users = relationship("User", back_populates="team")
