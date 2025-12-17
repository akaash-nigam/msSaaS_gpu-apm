# GPU Cluster Manager - Deployment Guide

## Quick Start with Docker

The easiest way to run the GPU Cluster Manager is using Docker Compose:

```bash
# From the Desktop directory
docker-compose up -d
```

This will start both the frontend (port 3000) and backend (port 5001) in containers.

Access the application at: http://localhost:3000

## Manual Setup

### Backend (FastAPI)

1. Navigate to backend directory:
```bash
cd GPUAPM/backend
```

2. Create virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Start the server:
```bash
python main.py
```

Backend API: http://localhost:5001
API Docs: http://localhost:5001/docs

### Frontend (Next.js)

1. Navigate to frontend directory:
```bash
cd gpu-cluster-manager
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

Frontend: http://localhost:3000

## Initial Setup

### Load Demo Data

To populate the cluster with demo nodes and runs:

```bash
curl -X POST http://localhost:5001/api/demo/setup
```

This creates:
- 3 GPU nodes (PrimeIntellect, Modal, AWS)
- 3 training runs (2 running, 1 pending)
- Various GPU types (A100, H100, V100)

## Architecture

```
┌─────────────────────────────────────────────────┐
│         Frontend (Next.js 15 + React)           │
│              Port 3000                           │
│  - Dashboard (Overview)                          │
│  - Nodes Management                              │
│  - Training Runs                                 │
│  - Resource Allocation                           │
│  - Cost Analytics                                │
└─────────────────┬───────────────────────────────┘
                  │ HTTP/REST API
                  │
┌─────────────────▼───────────────────────────────┐
│         Backend (FastAPI + Python)               │
│              Port 5001                           │
│  - Cluster Manager                               │
│  - Cost Analytics Engine                         │
│  - Resource Allocator                            │
│  - Metrics Collector                             │
└──────────────────────────────────────────────────┘
```

## Production Deployment

### Environment Variables

**Frontend (.env.local):**
```env
NEXT_PUBLIC_API_URL=http://backend:5001/api
```

**Backend:**
```env
HOST=0.0.0.0
PORT=5001
```

### Docker Deployment

Build and run with Docker Compose:

```bash
# Build images
docker-compose build

# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Production Build (Manual)

**Frontend:**
```bash
cd gpu-cluster-manager
npm run build
npm start
```

**Backend:**
```bash
cd GPUAPM/backend
python main.py
```

### Kubernetes Deployment (Advanced)

For Kubernetes deployment, you'll need:

1. Container registry (Docker Hub, GCR, ECR)
2. Kubernetes cluster
3. kubectl configured

Example deployment structure:
```yaml
# backend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: gpu-cluster-backend
spec:
  replicas: 2
  selector:
    matchLabels:
      app: gpu-cluster-backend
  template:
    metadata:
      labels:
        app: gpu-cluster-backend
    spec:
      containers:
      - name: backend
        image: your-registry/gpu-cluster-backend:latest
        ports:
        - containerPort: 5001
        env:
        - name: HOST
          value: "0.0.0.0"
        - name: PORT
          value: "5001"

---
# frontend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: gpu-cluster-frontend
spec:
  replicas: 2
  selector:
    matchLabels:
      app: gpu-cluster-frontend
  template:
    metadata:
      labels:
        app: gpu-cluster-frontend
    spec:
      containers:
      - name: frontend
        image: your-registry/gpu-cluster-frontend:latest
        ports:
        - containerPort: 3000
        env:
        - name: NEXT_PUBLIC_API_URL
          value: "http://gpu-cluster-backend:5001/api"
```

## Monitoring & Observability

### Health Checks

**Backend Health:**
```bash
curl http://localhost:5001/api/health
```

**Frontend:**
```bash
curl http://localhost:3000
```

### Logs

**Docker:**
```bash
docker-compose logs -f backend
docker-compose logs -f frontend
```

**Manual:**
```bash
# Backend logs are printed to stdout
# Frontend logs: check .next/server logs
```

## Security Considerations

### Production Checklist

- [ ] Enable HTTPS/TLS
- [ ] Set up authentication (NextAuth.js recommended)
- [ ] Configure CORS properly
- [ ] Set up API rate limiting
- [ ] Use environment-specific configs
- [ ] Enable request validation
- [ ] Set up logging and monitoring
- [ ] Regular security updates

### Authentication (Coming Soon)

The platform is designed to support:
- NextAuth.js for frontend authentication
- JWT tokens for API authentication
- Role-based access control (RBAC)
- OAuth providers (Google, GitHub, etc.)

## Scaling

### Horizontal Scaling

**Frontend:**
- Deploy multiple Next.js instances behind a load balancer
- Use CDN for static assets
- Enable Redis for session management

**Backend:**
- Deploy multiple FastAPI instances
- Use Redis for caching
- PostgreSQL for persistent storage (future)

### Performance Optimization

- Enable Next.js static optimization
- Use Redis for API caching
- Implement database connection pooling
- Enable gzip compression
- Use CDN for static assets

## Troubleshooting

### Common Issues

**Port Already in Use:**
```bash
# Find process using port 3000
lsof -ti:3000 | xargs kill -9

# Find process using port 5001
lsof -ti:5001 | xargs kill -9
```

**Docker Build Fails:**
```bash
# Clean Docker cache
docker-compose down
docker system prune -a
docker-compose build --no-cache
```

**API Connection Issues:**
- Check backend is running: `curl http://localhost:5001/api/health`
- Verify NEXT_PUBLIC_API_URL in frontend .env.local
- Check CORS settings in backend main.py

**Frontend Build Errors:**
```bash
# Clear Next.js cache
rm -rf .next
rm -rf node_modules/.cache
npm run build
```

## Support

For issues and questions:
- Check the README.md for API documentation
- Review the code in /backend and /gpu-cluster-manager
- Ensure all dependencies are installed correctly

## Roadmap

Future enhancements:
- PostgreSQL database integration
- Real-time WebSocket updates
- Advanced scheduling algorithms
- Multi-cluster support
- Grafana/Prometheus integration
- Authentication & RBAC
- Advanced cost forecasting
- GPU marketplace integration
