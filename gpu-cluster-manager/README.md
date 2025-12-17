# GPU Cluster Manager

A production-ready, multi-dashboard platform for managing GPU clusters across training, inference, and RLHF workloads.

## Overview

GPU Cluster Manager is an enterprise-grade platform that evolved from GPU-APM (GPU Application Performance Monitoring) into a comprehensive multi-workload management system. It provides specialized dashboards for different ML workload types, unified authentication, and advanced resource management.

## Architecture

The platform consists of **5 specialized dashboards**, each tailored to specific workflows:

### 📊 Monitoring Dashboard (GPU-APM)
Real-time cluster monitoring and performance analytics.

**Key Features:**
- Live GPU utilization, memory, temperature, power metrics
- Node health monitoring and heartbeat tracking
- Multi-provider support (AWS, GCP, Azure, Modal, PrimeIntellect, on-premise)
- Historical performance analytics
- Cluster-wide statistics and insights

**Routes:**
- `/monitoring` - Overview dashboard
- `/monitoring/nodes` - Node list and status
- `/monitoring/nodes/[id]` - Detailed node metrics
- `/monitoring/metrics` - Real-time metrics viewer
- `/monitoring/analytics` - Performance analytics

### 🏋️ Training Portal
Distributed training job management with advanced scheduling.

**Key Features:**
- Training job submission and lifecycle management
- Multi-node GPU allocation with gang scheduling
- Job template library for common workloads
- Queue management with priority scheduling
- Training metrics tracking (loss, accuracy, learning rate)
- Cost tracking per job
- Checkpoint management

**Routes:**
- `/training` - Training overview
- `/training/jobs` - Job list and filtering
- `/training/jobs/[id]` - Job details and metrics
- `/training/jobs/new` - Submit new job
- `/training/queue` - Queue status and scheduler
- `/training/templates` - Template library
- `/training/templates/[id]` - Template editor
- `/training/analytics` - Training analytics

### 🚀 Inference Portal (Future)
Model serving and inference management.

**Key Features:**
- Model deployment and versioning
- Auto-scaling inference services
- vLLM / TensorRT-LLM integration
- Request routing and load balancing
- Latency and throughput monitoring
- A/B testing support

**Routes:**
- `/inference` - Inference overview
- `/inference/deployments` - Active deployments
- `/inference/models` - Model registry
- `/inference/endpoints` - API endpoints
- `/inference/analytics` - Serving analytics

### 🧪 RLHF Studio (Future)
Reinforcement Learning from Human Feedback orchestration.

**Key Features:**
- 4-model orchestration (policy, reference, reward, value)
- Human feedback collection and management
- Reward model training
- PPO training coordination
- Iteration tracking across RLHF cycles

**Routes:**
- `/rlhf` - RLHF overview
- `/rlhf/runs` - RLHF run management
- `/rlhf/feedback` - Human feedback interface
- `/rlhf/models` - Model configurations
- `/rlhf/analytics` - RLHF metrics

### ⚙️ Admin Center
Platform administration and user management.

**Key Features:**
- User and team management
- Role-based access control (RBAC)
- Dashboard permission management
- Node registration and configuration
- GPU quota management
- Platform-wide analytics
- Audit logs

**Routes:**
- `/admin` - Admin overview
- `/admin/users` - User management
- `/admin/users/[id]` - User details
- `/admin/teams` - Team management
- `/admin/nodes` - Node management
- `/admin/nodes/[id]` - Node configuration
- `/admin/quotas` - Quota management
- `/admin/analytics` - Platform analytics

## Unified Authentication

All dashboards share a single authentication system with granular permissions:

**Permission Model:**
- `can_access_monitoring` - Access GPU-APM dashboard (default: true)
- `can_access_training` - Access Training Portal (default: true)
- `can_access_inference` - Access Inference Portal (default: false)
- `can_access_rlhf` - Access RLHF Studio (default: false)
- `can_access_admin` - Access Admin Center (default: false)

**Authentication Flow:**
1. User logs in at `/login` with email/password
2. Backend validates credentials and returns JWT token
3. Frontend stores token and fetches user permissions
4. Landing page at `/` shows available dashboards based on permissions
5. Each dashboard validates permissions on entry

## Tech Stack

### Frontend
- **Next.js 15** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **TanStack Query** - Data fetching and caching
- **Recharts** - Dashboard visualizations
- **shadcn/ui** - Component library

### Backend
- **FastAPI** - High-performance Python async API
- **SQLAlchemy** - ORM for database operations
- **Pydantic** - Data validation
- **JWT + bcrypt** - Authentication
- **Alembic** - Database migrations
- **Python 3.9+** - Modern Python features

### Database
- **SQLite** (development)
- **PostgreSQL** (production recommended)

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Python 3.9+
- pip and virtualenv

### Quick Start

#### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Initialize database
python init_db.py

# Start FastAPI server
python main.py
```

Backend runs at: `http://localhost:5001`
API docs at: `http://localhost:5001/docs`

#### 2. Frontend Setup

```bash
# Install dependencies
npm install

# Create environment file
cp .env.local.example .env.local

# Start development server
npm run dev
```

Frontend runs at: `http://localhost:3000`

### Default Credentials

After running `init_db.py`, use these credentials:

**Admin User:**
- Email: `admin@example.com`
- Password: `admin123`
- Permissions: All dashboards

**Regular User:**
- Email: `user@example.com`
- Password: `user123`
- Permissions: Monitoring + Training

## Project Structure

```
gpu-cluster-manager/
├── app/                           # Next.js App Router
│   ├── page.tsx                   # Landing page (portal selector)
│   ├── login/
│   │   └── page.tsx               # Login page
│   │
│   ├── monitoring/                # 📊 GPU-APM Dashboard
│   │   ├── page.tsx               # Overview
│   │   ├── nodes/
│   │   │   ├── page.tsx           # Node list
│   │   │   └── [id]/page.tsx      # Node details
│   │   ├── metrics/
│   │   │   └── page.tsx           # Real-time metrics
│   │   └── analytics/
│   │       └── page.tsx           # Analytics
│   │
│   ├── training/                  # 🏋️ Training Portal
│   │   ├── page.tsx               # Overview
│   │   ├── jobs/
│   │   │   ├── page.tsx           # Job list
│   │   │   ├── [id]/page.tsx      # Job details
│   │   │   └── new/page.tsx       # Submit job
│   │   ├── queue/
│   │   │   └── page.tsx           # Queue status
│   │   ├── templates/
│   │   │   ├── page.tsx           # Template library
│   │   │   └── [id]/page.tsx      # Template editor
│   │   └── analytics/
│   │       └── page.tsx           # Training analytics
│   │
│   ├── inference/                 # 🚀 Inference Portal (Future)
│   │   └── page.tsx
│   │
│   ├── rlhf/                      # 🧪 RLHF Studio (Future)
│   │   └── page.tsx
│   │
│   └── admin/                     # ⚙️ Admin Center
│       ├── page.tsx               # Overview
│       ├── users/
│       │   ├── page.tsx           # User list
│       │   └── [id]/page.tsx      # User details
│       ├── teams/
│       │   └── page.tsx           # Team management
│       ├── nodes/
│       │   ├── page.tsx           # Node management
│       │   └── [id]/page.tsx      # Node config
│       ├── quotas/
│       │   └── page.tsx           # Quota management
│       └── analytics/
│           └── page.tsx           # Platform analytics
│
├── components/                    # Shared React components
│   ├── DashboardLayout.tsx        # Layout with navigation
│   ├── MetricCard.tsx             # Metric display card
│   ├── GPUMetricsChart.tsx        # GPU metrics visualization
│   └── PermissionGuard.tsx        # Permission checking
│
├── lib/                           # Utilities and helpers
│   ├── auth-context.tsx           # Auth provider
│   ├── api/
│   │   ├── monitoring-api.ts      # Monitoring API client
│   │   ├── training-api.ts        # Training API client
│   │   ├── admin-api.ts           # Admin API client
│   │   └── auth-api.ts            # Auth API client
│   └── utils.ts                   # Utility functions
│
├── types/                         # TypeScript type definitions
│   └── index.ts
│
└── public/                        # Static assets

backend/
├── main.py                        # FastAPI application
├── auth.py                        # Authentication & permissions
├── models.py                      # Database models
├── database.py                    # Database connection
├── init_db.py                     # Database initialization
│
├── services/                      # Business logic
│   ├── monitoring_service.py      # GPU monitoring
│   ├── training_service.py        # Training jobs
│   ├── admin_service.py           # Admin operations
│   └── scheduler.py               # Job scheduler
│
├── requirements.txt               # Python dependencies
└── venv/                          # Virtual environment
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login with email/password
- `POST /api/auth/register` - Register new user
- `GET /api/auth/me` - Get current user info

### Monitoring Dashboard
- `GET /api/monitoring/cluster/stats` - Cluster statistics
- `GET /api/monitoring/nodes` - List all nodes
- `GET /api/monitoring/nodes/{node_id}` - Node details
- `POST /api/monitoring/nodes/{node_id}/metrics` - Update metrics
- `GET /api/monitoring/analytics` - Historical analytics

### Training Portal
- `GET /api/training/jobs` - List jobs (with filters)
- `GET /api/training/jobs/{job_id}` - Job details
- `POST /api/training/jobs` - Submit new job
- `POST /api/training/jobs/{job_id}/start` - Start job
- `POST /api/training/jobs/{job_id}/stop` - Stop job
- `GET /api/training/queue` - Queue status
- `GET /api/training/templates` - List templates
- `POST /api/training/templates` - Create template
- `POST /api/training/allocate` - Allocate resources

### Admin Center
- `GET /api/admin/users` - List users
- `POST /api/admin/users` - Create user
- `PUT /api/admin/users/{user_id}` - Update user
- `DELETE /api/admin/users/{user_id}` - Delete user
- `GET /api/admin/teams` - List teams
- `POST /api/admin/nodes` - Register node
- `GET /api/admin/quotas` - List quotas
- `GET /api/admin/analytics` - Platform analytics

## Development

### Frontend Commands
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run type-check   # TypeScript type checking
```

### Backend Commands
```bash
python main.py              # Start FastAPI server
python init_db.py           # Initialize database
alembic revision --autogenerate -m "message"  # Create migration
alembic upgrade head        # Run migrations
```

## Features in Detail

### Multi-Provider Support
Track and manage GPUs from:
- AWS (p4d, p5, g5 instances)
- GCP (A100, H100 instances)
- Azure (ND-series instances)
- Modal (on-demand GPU cloud)
- PrimeIntellect (frontier AI compute)
- On-premise clusters

### Gang Scheduling
Ensure multi-node jobs get all required GPUs simultaneously or not at all. Critical for distributed training workloads.

### Cost Analytics
- Real-time burn rate tracking
- Provider cost comparison
- Idle GPU detection
- Optimization recommendations
- Per-job cost tracking

### Resource Optimization
- GPU utilization monitoring
- Automatic idle detection
- Queue-based scheduling
- Fair-share allocation
- Priority-based scheduling

## Product Evolution

**Phase 1: GPU-APM** (Monitoring Only)
- Real-time GPU metrics
- Node health tracking
- Basic analytics

**Phase 2: GPU Cluster Manager** (Current)
- Training job management
- Resource allocation
- Basic scheduling

**Phase 3: Multi-Workload Platform** (Target)
- Specialized dashboards for each workload type
- Advanced scheduling (gang, fair-share, SLA-aware)
- Inference serving integration
- RLHF orchestration

## Documentation

Comprehensive documentation is available in the project:

- `PRD.md` - Product Requirements Document
- `JOURNEY.md` - Product evolution story
- `MULTI_DASHBOARD_ARCHITECTURE.md` - Architecture design
- `ROUTE_MIGRATION_PLAN.md` - Route reorganization
- `ML_WORKLOAD_ARCHITECTURE_ANALYSIS.md` - ML workload analysis
- `EXTENSION_ROADMAP.md` - Feature roadmap
- `WORKLOAD_SEPARATION_STRATEGY.md` - Dashboard separation rationale

## Deployment

### Docker (Coming Soon)
Docker configurations will be provided for easy deployment.

### Environment Variables

**Frontend (.env.local):**
```env
NEXT_PUBLIC_API_URL=http://localhost:5001/api
```

**Backend (.env):**
```env
DATABASE_URL=sqlite:///./cluster.db
SECRET_KEY=your-secret-key-here
PORT=5001
HOST=0.0.0.0
```

### Production Checklist
- [ ] Set strong JWT secret key
- [ ] Use PostgreSQL instead of SQLite
- [ ] Enable HTTPS/TLS
- [ ] Set up proper logging
- [ ] Configure CORS properly
- [ ] Set up monitoring and alerting
- [ ] Enable database backups
- [ ] Configure rate limiting

## Contributing

This project is designed for frontier AI labs and ML teams managing multi-node GPU clusters.

## License

ISC

---

**Legacy Project:** The previous single-dashboard version is preserved at `../gpu-cluster-manager-v1-legacy/` for reference.

**Version:** 2.0.0 (Multi-Dashboard Architecture)
**Last Updated:** 2025-10-16
