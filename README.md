# GPU APM & Cluster Management Suite

[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](https://opensource.org/licenses/ISC)
[![GitHub](https://img.shields.io/badge/GitHub-msSaaS__gpu--apm-181717?logo=github)](https://github.com/akaash-nigam/msSaaS_gpu-apm)

> Enterprise-grade GPU Application Performance Monitoring and Cluster Management platform for frontier AI labs and ML teams.

## 🎯 Overview

This repository contains a comprehensive suite of GPU monitoring, cluster management, and ML workload orchestration tools designed for teams running distributed AI/ML workloads across multi-node GPU clusters. The platform evolved from a simple monitoring tool into a full-featured multi-dashboard system supporting training, inference, and RLHF workflows.

### Key Capabilities

- 📊 **Real-time GPU Monitoring** - Track utilization, memory, temperature, power across your entire fleet
- 🏋️ **Training Job Management** - Submit, schedule, and monitor distributed training jobs
- 🚀 **Multi-Provider Support** - Unified view across AWS, GCP, Azure, Modal, PrimeIntellect, and on-premise
- 💰 **Cost Analytics** - Real-time burn rate tracking and optimization recommendations
- 🔄 **Gang Scheduling** - Ensures multi-node jobs get all required GPUs simultaneously
- 🎛️ **RBAC & Multi-tenancy** - Role-based access control for team collaboration

## 📁 Repository Structure

```
gpu_apm/
├── gpu-cluster-manager/          # 🌟 Primary Project (v2.0)
│   ├── app/                      # Next.js 15 frontend
│   ├── backend/                  # FastAPI backend
│   ├── components/               # React components
│   └── docs/                     # Comprehensive documentation
│
├── gpu-cluster-manager-v1-legacy/ # Legacy version (archived)
├── gpuapm/                       # Original monitoring implementation
└── gpu_cluster_dashboard/        # Reusable dashboard components
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.9+
- **pip** and virtualenv

### Installation

#### 1. Backend Setup

```bash
cd gpu-cluster-manager/backend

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

**Backend runs at:** `http://localhost:5001`
**API docs at:** `http://localhost:5001/docs`

#### 2. Frontend Setup

```bash
cd gpu-cluster-manager

# Install dependencies
npm install

# Create environment file
cp .env.local.example .env.local
# Edit .env.local to set NEXT_PUBLIC_API_URL=http://localhost:5001/api

# Start development server
npm run dev
```

**Frontend runs at:** `http://localhost:3000`

### Default Credentials

After running `init_db.py`:

**Admin User:**
- Email: `admin@example.com`
- Password: `admin123`
- Access: All dashboards

**Regular User:**
- Email: `user@example.com`
- Password: `user123`
- Access: Monitoring + Training

## 📊 Features & Dashboards

### 1. Monitoring Dashboard (GPU-APM)

Real-time cluster monitoring and performance analytics.

**Features:**
- Live GPU utilization, memory, temperature, power metrics
- Node health monitoring with heartbeat tracking
- Multi-provider support (AWS, GCP, Azure, Modal, PrimeIntellect)
- Historical performance analytics
- Cluster-wide statistics and insights

**Routes:**
- `/monitoring` - Overview dashboard
- `/monitoring/nodes` - Node list and status
- `/monitoring/nodes/[id]` - Detailed node metrics
- `/monitoring/metrics` - Real-time metrics viewer
- `/monitoring/analytics` - Performance analytics

### 2. Training Portal

Distributed training job management with advanced scheduling.

**Features:**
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

### 3. Inference Portal (Planned)

Model serving and inference management.

**Features:**
- Model deployment and versioning
- Auto-scaling inference services
- vLLM / TensorRT-LLM integration
- Request routing and load balancing
- Latency and throughput monitoring

### 4. RLHF Studio (Planned)

Reinforcement Learning from Human Feedback orchestration.

**Features:**
- 4-model orchestration (policy, reference, reward, value)
- Human feedback collection and management
- Reward model training
- PPO training coordination
- Iteration tracking across RLHF cycles

### 5. Admin Center

Platform administration and user management.

**Features:**
- User and team management
- Role-based access control (RBAC)
- Dashboard permission management
- Node registration and configuration
- GPU quota management
- Platform-wide analytics and audit logs

## 🛠️ Tech Stack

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

## 🏗️ Architecture

The platform uses a **multi-dashboard architecture** with:

- **Unified Authentication** - Single auth system with granular permissions
- **Multi-Provider Support** - Track GPUs across cloud providers and on-premise
- **Gang Scheduling** - Ensures multi-node jobs get all required GPUs simultaneously
- **Cost Analytics** - Real-time burn rate tracking and optimization
- **Resource Optimization** - GPU utilization monitoring and idle detection

## 📚 Documentation

Comprehensive documentation is available in `gpu-cluster-manager/`:

- **[PRD.md](gpu-cluster-manager/PRD.md)** - Product Requirements Document
- **[JOURNEY.md](gpu-cluster-manager/JOURNEY.md)** - Product evolution story
- **[MULTI_DASHBOARD_ARCHITECTURE.md](gpu-cluster-manager/MULTI_DASHBOARD_ARCHITECTURE.md)** - Architecture design
- **[ML_WORKLOAD_ARCHITECTURE_ANALYSIS.md](gpu-cluster-manager/ML_WORKLOAD_ARCHITECTURE_ANALYSIS.md)** - ML workload analysis
- **[EXTENSION_ROADMAP.md](gpu-cluster-manager/EXTENSION_ROADMAP.md)** - Feature roadmap
- **[HISTORY_OF_CLUSTER_MANAGEMENT.md](gpu-cluster-manager/HISTORY_OF_CLUSTER_MANAGEMENT.md)** - Industry context

## 🌐 API Endpoints

### Authentication
```
POST   /api/auth/login      - Login with email/password
POST   /api/auth/register   - Register new user
GET    /api/auth/me         - Get current user info
```

### Monitoring
```
GET    /api/monitoring/cluster/stats         - Cluster statistics
GET    /api/monitoring/nodes                 - List all nodes
GET    /api/monitoring/nodes/{node_id}       - Node details
POST   /api/monitoring/nodes/{node_id}/metrics - Update metrics
```

### Training
```
GET    /api/training/jobs            - List jobs (with filters)
POST   /api/training/jobs            - Submit new job
POST   /api/training/jobs/{id}/start - Start job
GET    /api/training/queue           - Queue status
```

### Admin
```
GET    /api/admin/users     - List users
POST   /api/admin/users     - Create user
GET    /api/admin/quotas    - List quotas
GET    /api/admin/analytics - Platform analytics
```

## 🎯 Use Cases

### For ML Research Labs
- Monitor GPU utilization across research clusters
- Schedule distributed training jobs efficiently
- Track compute costs and optimize resource usage
- Manage RLHF workflows for frontier AI models

### For AI Startups
- Cost-effective GPU cluster management
- Multi-provider support for cost optimization
- Training job queue management
- Team collaboration with RBAC

### For Enterprise ML Teams
- Centralized GPU resource management
- Advanced scheduling with priorities
- Audit logs and compliance tracking
- Integration with existing infrastructure

## 🚢 Deployment

### Environment Variables

**Frontend (`.env.local`):**
```env
NEXT_PUBLIC_API_URL=http://localhost:5001/api
```

**Backend (`.env`):**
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
- [ ] Set up proper logging and monitoring
- [ ] Configure CORS properly
- [ ] Enable database backups
- [ ] Configure rate limiting
- [ ] Set up alerts for system health

### Recommended Infrastructure

- **Frontend:** Vercel, Netlify, or container-based deployment
- **Backend:** Docker containers on Kubernetes or Cloud Run
- **Database:** Managed PostgreSQL (AWS RDS, GCP Cloud SQL)
- **Monitoring:** Prometheus + Grafana for platform metrics

## 📈 Product Evolution

### Phase 1: GPU-APM (Completed)
- ✅ Real-time GPU metrics collection
- ✅ Node health tracking
- ✅ Basic analytics and visualization

### Phase 2: GPU Cluster Manager (Current)
- ✅ Training job management
- ✅ Resource allocation and scheduling
- ✅ Gang scheduling
- ✅ Multi-user support with authentication

### Phase 3: Multi-Workload Platform (Target)
- 🔄 Specialized dashboards for each workload type
- 🔄 Advanced scheduling (fair-share, SLA-aware)
- 🔄 Inference serving integration
- 🔄 RLHF orchestration for frontier AI research

## 💼 Business Model Potential

### SaaS Offerings

1. **Starter Plan** - Single dashboard (Monitoring only)
2. **Professional Plan** - Training + Monitoring dashboards
3. **Enterprise Plan** - All dashboards + RLHF + dedicated support
4. **On-Premise** - Self-hosted enterprise deployment

### Target Market

- AI research labs and universities
- ML-focused startups
- Enterprise AI teams
- Cloud GPU providers (white-label opportunity)

## 🤝 Contributing

This project is designed for frontier AI labs and ML teams managing multi-node GPU clusters. Contributions, issues, and feature requests are welcome!

## 📄 License

ISC License - see LICENSE file for details

## 🔗 Links

- **GitHub Repository:** https://github.com/akaash-nigam/msSaaS_gpu-apm
- **Documentation:** See `gpu-cluster-manager/` folder
- **Issues:** https://github.com/akaash-nigam/msSaaS_gpu-apm/issues

## 📞 Support

For questions, issues, or collaboration opportunities:
- Create an issue in the GitHub repository
- Refer to comprehensive documentation in the project

---

**Built with ❤️ for the AI/ML community**

*Last Updated: December 17, 2024*
