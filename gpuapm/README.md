# GPU Cluster Manager

A comprehensive, enterprise-grade GPU cluster management platform for orchestrating distributed training workloads across heterogeneous GPU infrastructure.

## Overview

GPU Cluster Manager is a full-stack solution for managing GPU resources across multiple providers (PrimeIntellect, Modal, AWS, GCP, Azure, on-premise). It provides intelligent scheduling, real-time monitoring, cost optimization, and collaborative features for ML/AI teams.

## Key Features

### 1. Multi-Provider GPU Management
- Unified interface for managing GPUs across cloud providers and on-premise infrastructure
- Support for PrimeIntellect, Modal, AWS, GCP, Azure, and on-premise clusters
- Automatic provider discovery and registration
- Real-time GPU inventory and availability tracking

### 2. Intelligent Job Scheduling
- Priority-based queue management
- Preemption support for high-priority workloads
- Fair-share scheduling across teams and users
- GPU affinity and constraint-based placement
- Automatic retry and error handling

### 3. Real-Time Monitoring
- Live GPU metrics (utilization, temperature, power, memory)
- System resource monitoring (CPU, RAM, disk, network)
- Training metrics tracking (loss, learning rate, accuracy)
- Historical data visualization with Chart.js
- Alerting and anomaly detection

### 4. Cost Management & Optimization
- Real-time cost tracking across all providers
- Burn rate analysis and forecasting
- Provider cost comparison
- Idle GPU detection and waste prevention
- Automated cost optimization recommendations

### 5. Health Checks & Diagnostics
- Automated health checks for nodes and GPUs
- GPU stress testing with configurable workloads
- Network connectivity and bandwidth testing
- Comprehensive diagnostic reports
- Predictive maintenance with failure detection

### 6. Team Collaboration
- Multi-organization and team support
- Role-based access control (Admin, Manager, Member)
- Resource quota management
- Approval workflows for resource requests
- Activity logging and audit trails

### 7. Auto-Scaling
- Automatic cluster scaling based on demand
- Provider-specific scaling policies
- Cost-aware scaling decisions
- Manual and scheduled scaling support

### 8. Advanced Analytics
- Cluster efficiency metrics
- GPU utilization patterns
- Cost per training run
- Performance benchmarking

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                             │
│  (Vanilla JS + Chart.js + Modern CSS)                       │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ REST API
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Flask Backend (Python)                    │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ Cluster  │  │ Scheduler│  │Monitoring│  │   Cost   │   │
│  │ Manager  │  │  Engine  │  │  Service │  │ Analyzer │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  Health  │  │   User   │  │Autoscaler│  │Analytics │   │
│  │ Checker  │  │ Manager  │  │ Service  │  │  Engine  │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ Provider APIs
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    GPU Infrastructure                        │
│  ┌──────────────┐  ┌──────────┐  ┌───────────────────┐    │
│  │PrimeIntellect │  │  Modal   │  │  Cloud Providers  │    │
│  │   Cluster    │  │ Serverless│  │ (AWS/GCP/Azure)   │    │
│  └──────────────┘  └──────────┘  └───────────────────┘    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │            On-Premise GPU Clusters                   │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## Quick Start

### Prerequisites

- Python 3.8+
- pip and virtualenv
- Modern web browser

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/gpu-cluster-manager.git
cd gpu-cluster-manager
```

2. Set up backend:
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

3. Start the backend server:
```bash
python main.py
```

4. Open the frontend:
```bash
# Open frontend/index.html in your browser
# Or use a simple HTTP server:
cd ../frontend
python -m http.server 8000
# Navigate to http://localhost:8000
```

The application will be available at:
- Frontend: http://localhost:8000
- Backend API: http://localhost:5001

## Documentation

Comprehensive documentation is available in the `/docs` directory:

- [Architecture Guide](docs/ARCHITECTURE.md) - System design and components
- [API Documentation](docs/API.md) - REST API reference
- [Features Guide](docs/FEATURES.md) - Detailed feature documentation
- [Deployment Guide](docs/DEPLOYMENT.md) - Production deployment
- [User Guide](docs/USER_GUIDE.md) - End-user documentation
- [Development Guide](docs/DEVELOPMENT.md) - Contributing and development

## Project Structure

```
gpu-cluster-manager/
├── backend/
│   ├── models/              # Data models
│   │   ├── cluster.py       # Cluster entities
│   │   ├── runs.py          # Training runs
│   │   ├── scheduler.py     # Scheduler models
│   │   ├── users.py         # User management
│   │   ├── diagnostics.py   # Health checks
│   │   └── templates.py     # Run templates
│   ├── services/            # Business logic
│   │   ├── cluster_manager.py
│   │   ├── scheduler.py
│   │   ├── monitoring.py
│   │   ├── cost_analyzer.py
│   │   ├── health_checker.py
│   │   ├── autoscaler.py
│   │   └── analytics.py
│   ├── routes/              # API routes
│   │   ├── cluster.py
│   │   ├── runs.py
│   │   ├── scheduler.py
│   │   ├── cost.py
│   │   └── health.py
│   ├── main.py             # Application entry point
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── index.html          # Main HTML
│   ├── app.js              # Core application logic
│   ├── styles.css          # Styling
│   ├── monitoring.js       # Monitoring features
│   ├── diagnostics.js      # Health check UI
│   ├── collaboration.js    # Team features
│   └── analytics.js        # Analytics UI
├── docs/                   # Documentation
└── README.md              # This file
```

## Tech Stack

### Backend
- **Framework**: Flask 2.3.0
- **Language**: Python 3.8+
- **Data Models**: Custom Python classes
- **API**: RESTful JSON API
- **Monitoring**: psutil, GPUtil

### Frontend
- **Framework**: Vanilla JavaScript (no framework dependencies)
- **Charts**: Chart.js 3.9.1
- **Styling**: Custom CSS with CSS Grid and Flexbox
- **Architecture**: Single Page Application (SPA)

## Usage Examples

### Submit a Training Run

```python
import requests

response = requests.post('http://localhost:5001/api/runs', json={
    "name": "BERT Training",
    "command": "python train.py --model bert-base",
    "gpu_type": "A100",
    "num_gpus": 4,
    "priority": 5
})

run = response.json()
print(f"Run submitted: {run['run_id']}")
```

### Monitor Cluster Stats

```python
response = requests.get('http://localhost:5001/api/cluster/stats')
stats = response.json()

print(f"Total GPUs: {stats['total_gpus']}")
print(f"Available: {stats['available_gpus']}")
print(f"Utilization: {stats['avg_gpu_utilization']}%")
```

## API Overview

### Core Endpoints

```
GET    /api/cluster/stats          # Cluster statistics
GET    /api/nodes                  # List all nodes
GET    /api/nodes/:id              # Get node details
GET    /api/runs                   # List all runs
POST   /api/runs                   # Submit new run
POST   /api/runs/:id/start         # Start a run
POST   /api/runs/:id/stop          # Stop a run
GET    /api/scheduler/queue        # Get scheduler queue
POST   /api/health/check           # Run health check
GET    /api/cost/burn-rate         # Get cost burn rate
GET    /api/analytics/efficiency   # Get efficiency metrics
```

See [API Documentation](docs/API.md) for complete reference.

## Contributing

We welcome contributions! Please see [DEVELOPMENT.md](docs/DEVELOPMENT.md) for guidelines.

## License

This project is licensed under the MIT License.

## Support

- Documentation: [docs/](docs/)
- Issues: GitHub Issues
- Email: support@example.com

---

**Built for the ML/AI community**
