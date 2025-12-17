# Deployment Guide

Production deployment guide for GPU Cluster Manager.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Development Setup](#development-setup)
- [Production Deployment](#production-deployment)
- [Docker Deployment](#docker-deployment)
- [Kubernetes Deployment](#kubernetes-deployment)
- [Configuration](#configuration)
- [Security](#security)
- [Monitoring](#monitoring)
- [Backup & Recovery](#backup--recovery)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites

### System Requirements

**Backend Server**
- CPU: 4+ cores
- RAM: 8GB+ (16GB recommended)
- Disk: 50GB+ SSD
- OS: Linux (Ubuntu 20.04+, CentOS 8+) or macOS

**Frontend Server** (if separate)
- CPU: 2+ cores
- RAM: 2GB+
- Disk: 10GB+
- Web server (Nginx, Apache, or CDN)

### Software Requirements

- Python 3.8+
- pip 20.0+
- virtualenv
- Modern web browser (Chrome, Firefox, Safari, Edge)

### Optional
- Docker 20.10+
- Docker Compose 1.29+
- Kubernetes 1.20+ (for k8s deployment)
- PostgreSQL 12+ (for persistent storage)
- Redis 6.0+ (for caching)

---

## Development Setup

### 1. Clone Repository

```bash
git clone https://github.com/yourusername/gpu-cluster-manager.git
cd gpu-cluster-manager
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python3 -m venv venv

# Activate virtual environment
source venv/bin/activate  # Linux/macOS
# or
venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Run development server
python main.py
```

Backend will be available at `http://localhost:5001`

### 3. Frontend Setup

```bash
cd frontend

# Option 1: Simple HTTP server
python -m http.server 8000

# Option 2: Node.js http-server
npm install -g http-server
http-server -p 8000

# Option 3: Just open index.html in browser
open index.html  # macOS
xdg-open index.html  # Linux
```

Frontend will be available at `http://localhost:8000`

---

## Production Deployment

### 1. Backend Deployment

#### Using Gunicorn (Recommended)

```bash
# Install Gunicorn
pip install gunicorn

# Run with 4 worker processes
gunicorn -w 4 -b 0.0.0.0:5001 main:app

# Or with better configuration
gunicorn \
  --workers 4 \
  --worker-class sync \
  --bind 0.0.0.0:5001 \
  --timeout 120 \
  --access-logfile /var/log/gpu-cluster/access.log \
  --error-logfile /var/log/gpu-cluster/error.log \
  --log-level info \
  main:app
```

#### Systemd Service

Create `/etc/systemd/system/gpu-cluster.service`:

```ini
[Unit]
Description=GPU Cluster Manager API
After=network.target

[Service]
Type=notify
User=gpucluster
Group=gpucluster
WorkingDirectory=/opt/gpu-cluster-manager/backend
Environment="PATH=/opt/gpu-cluster-manager/backend/venv/bin"
ExecStart=/opt/gpu-cluster-manager/backend/venv/bin/gunicorn \
  --workers 4 \
  --bind 0.0.0.0:5001 \
  --timeout 120 \
  main:app
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl daemon-reload
sudo systemctl enable gpu-cluster
sudo systemctl start gpu-cluster
sudo systemctl status gpu-cluster
```

### 2. Frontend Deployment

#### Using Nginx

Install Nginx:

```bash
sudo apt-get update
sudo apt-get install nginx
```

Create `/etc/nginx/sites-available/gpu-cluster`:

```nginx
server {
    listen 80;
    server_name gpu-cluster.example.com;

    root /var/www/gpu-cluster-manager/frontend;
    index index.html;

    # Frontend static files
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy API requests to backend
    location /api/ {
        proxy_pass http://localhost:5001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;
}
```

Enable site:

```bash
sudo ln -s /etc/nginx/sites-available/gpu-cluster /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### HTTPS with Let's Encrypt

```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d gpu-cluster.example.com
```

---

## Docker Deployment

### 1. Dockerfile (Backend)

Create `backend/Dockerfile`:

```dockerfile
FROM python:3.9-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn

# Copy application
COPY . .

# Expose port
EXPOSE 5001

# Run with Gunicorn
CMD ["gunicorn", "--workers", "4", "--bind", "0.0.0.0:5001", "main:app"]
```

### 2. Docker Compose

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "5001:5001"
    environment:
      - FLASK_ENV=production
      - DATABASE_URL=postgresql://user:pass@db:5432/gpucluster
      - REDIS_URL=redis://redis:6379/0
    depends_on:
      - db
      - redis
    restart: unless-stopped

  frontend:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./frontend:/usr/share/nginx/html:ro
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      - backend
    restart: unless-stopped

  db:
    image: postgres:14-alpine
    environment:
      - POSTGRES_DB=gpucluster
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=secure_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    restart: unless-stopped

volumes:
  postgres_data:
```

### 3. Run with Docker Compose

```bash
# Build and start
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

---

## Kubernetes Deployment

### 1. Backend Deployment

Create `k8s/backend-deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: gpu-cluster-backend
  labels:
    app: gpu-cluster
    component: backend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: gpu-cluster
      component: backend
  template:
    metadata:
      labels:
        app: gpu-cluster
        component: backend
    spec:
      containers:
      - name: backend
        image: your-registry/gpu-cluster-backend:latest
        ports:
        - containerPort: 5001
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: gpu-cluster-secrets
              key: database-url
        resources:
          requests:
            memory: "512Mi"
            cpu: "500m"
          limits:
            memory: "2Gi"
            cpu: "2000m"
        livenessProbe:
          httpGet:
            path: /api/health
            port: 5001
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /api/ready
            port: 5001
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: gpu-cluster-backend
spec:
  selector:
    app: gpu-cluster
    component: backend
  ports:
  - protocol: TCP
    port: 5001
    targetPort: 5001
  type: ClusterIP
```

### 2. Frontend Deployment

Create `k8s/frontend-deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: gpu-cluster-frontend
  labels:
    app: gpu-cluster
    component: frontend
spec:
  replicas: 2
  selector:
    matchLabels:
      app: gpu-cluster
      component: frontend
  template:
    metadata:
      labels:
        app: gpu-cluster
        component: frontend
    spec:
      containers:
      - name: frontend
        image: nginx:alpine
        ports:
        - containerPort: 80
        volumeMounts:
        - name: frontend-files
          mountPath: /usr/share/nginx/html
        - name: nginx-config
          mountPath: /etc/nginx/conf.d
      volumes:
      - name: frontend-files
        configMap:
          name: gpu-cluster-frontend
      - name: nginx-config
        configMap:
          name: gpu-cluster-nginx
---
apiVersion: v1
kind: Service
metadata:
  name: gpu-cluster-frontend
spec:
  selector:
    app: gpu-cluster
    component: frontend
  ports:
  - protocol: TCP
    port: 80
    targetPort: 80
  type: LoadBalancer
```

### 3. Ingress

Create `k8s/ingress.yaml`:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: gpu-cluster-ingress
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
spec:
  tls:
  - hosts:
    - gpu-cluster.example.com
    secretName: gpu-cluster-tls
  rules:
  - host: gpu-cluster.example.com
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: gpu-cluster-backend
            port:
              number: 5001
      - path: /
        pathType: Prefix
        backend:
          service:
            name: gpu-cluster-frontend
            port:
              number: 80
```

### 4. Deploy to Kubernetes

```bash
# Create namespace
kubectl create namespace gpu-cluster

# Apply configurations
kubectl apply -f k8s/ -n gpu-cluster

# Check status
kubectl get pods -n gpu-cluster
kubectl get services -n gpu-cluster
kubectl get ingress -n gpu-cluster

# View logs
kubectl logs -f deployment/gpu-cluster-backend -n gpu-cluster
```

---

## Configuration

### Environment Variables

Create `.env` file:

```bash
# Server Configuration
HOST=0.0.0.0
PORT=5001
DEBUG=False
SECRET_KEY=your-secret-key-here

# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/gpucluster

# Redis
REDIS_URL=redis://localhost:6379/0

# Provider Credentials
PRIMEINTELLECT_API_KEY=your_key
MODAL_API_KEY=your_key
AWS_ACCESS_KEY=your_key
AWS_SECRET_KEY=your_secret
GCP_SERVICE_ACCOUNT=/path/to/service-account.json
AZURE_SUBSCRIPTION_ID=your_subscription_id

# Cost Tracking
COST_TRACKING_ENABLED=true
COST_UPDATE_INTERVAL=300

# Auto-scaling
AUTOSCALING_ENABLED=false
AUTOSCALING_CHECK_INTERVAL=60

# Monitoring
METRICS_RETENTION_DAYS=30
ALERT_EMAIL_ENABLED=true
ALERT_EMAIL_SMTP_HOST=smtp.gmail.com
ALERT_EMAIL_FROM=alerts@example.com

# Security
JWT_SECRET_KEY=your-jwt-secret
SESSION_COOKIE_SECURE=true
SESSION_COOKIE_HTTPONLY=true
```

---

## Security

### 1. HTTPS/TLS

Always use HTTPS in production:

```bash
# Using Let's Encrypt
sudo certbot --nginx -d gpu-cluster.example.com
```

### 2. Firewall

Configure firewall rules:

```bash
# UFW (Ubuntu)
sudo ufw allow 22/tcp   # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS
sudo ufw enable
```

### 3. Authentication

- Use strong passwords
- Enable JWT tokens
- Implement rate limiting
- Use RBAC for authorization

### 4. API Security

- Validate all inputs
- Use parameterized queries
- Implement CORS properly
- Rate limit API endpoints

---

## Monitoring

### Application Monitoring

```bash
# Install Prometheus
# Add to docker-compose.yml

prometheus:
  image: prom/prometheus
  ports:
    - "9090:9090"
  volumes:
    - ./prometheus.yml:/etc/prometheus/prometheus.yml
```

### Log Aggregation

```bash
# ELK Stack
# Elasticsearch + Logstash + Kibana
docker-compose -f elk-stack.yml up -d
```

### Healthchecks

```bash
# Uptime monitoring
curl https://hc-ping.com/your-uuid/gpu-cluster-api
```

---

## Backup & Recovery

### Database Backup

```bash
# PostgreSQL backup
pg_dump gpucluster > backup_$(date +%Y%m%d).sql

# Automated daily backups
cat > /etc/cron.daily/gpu-cluster-backup << 'EOF'
#!/bin/bash
pg_dump gpucluster | gzip > /backups/gpucluster_$(date +%Y%m%d).sql.gz
find /backups -name "gpucluster_*.sql.gz" -mtime +30 -delete
EOF
chmod +x /etc/cron.daily/gpu-cluster-backup
```

### Restore

```bash
# Restore from backup
psql gpucluster < backup_20240115.sql
```

---

## Troubleshooting

### Common Issues

**1. Backend not starting**
```bash
# Check logs
tail -f /var/log/gpu-cluster/error.log

# Check if port is in use
sudo lsof -i :5001
```

**2. Frontend can't reach API**
```bash
# Check CORS settings
# Verify API_BASE in app.js
# Check nginx proxy configuration
```

**3. Database connection errors**
```bash
# Test connection
psql -h localhost -U user -d gpucluster

# Check DATABASE_URL env variable
echo $DATABASE_URL
```

**4. High memory usage**
```bash
# Monitor processes
htop

# Reduce Gunicorn workers
gunicorn --workers 2 ...
```

### Performance Tuning

```bash
# Increase file descriptors
ulimit -n 65536

# Tune kernel parameters
sysctl -w net.core.somaxconn=1024
sysctl -w net.ipv4.tcp_max_syn_backlog=2048
```

---

For more information, see [Architecture Guide](ARCHITECTURE.md) and [Development Guide](DEVELOPMENT.md).
