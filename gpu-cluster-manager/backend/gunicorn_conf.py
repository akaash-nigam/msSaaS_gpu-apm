"""
Gunicorn configuration for GPU Cluster Manager
Production-ready multi-worker setup
"""

import multiprocessing
import os
from config import settings

# Server socket
bind = f"{settings.host}:{settings.port}"
backlog = 2048

# Worker processes
workers = settings.workers
worker_class = "uvicorn.workers.UvicornWorker"
worker_connections = 1000
max_requests = 1000  # Restart workers after 1000 requests (prevents memory leaks)
max_requests_jitter = 50
timeout = 120
keepalive = 5

# Logging
accesslog = "-"  # Log to stdout
errorlog = "-"   # Log to stderr
loglevel = "info"
access_log_format = '%(h)s %(l)s %(u)s %(t)s "%(r)s" %(s)s %(b)s "%(f)s" "%(a)s" %(D)s'

# Process naming
proc_name = "gpu-cluster-manager"

# Server mechanics
daemon = False
pidfile = None
umask = 0
user = None
group = None
tmp_upload_dir = None

# SSL (for production)
keyfile = None
certfile = None

# Development/Production mode
reload = settings.reload
reload_engine = "auto"

print(f"Gunicorn starting with {workers} workers on {bind}")
