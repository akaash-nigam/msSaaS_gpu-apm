# GPU Cluster Manager

A production-ready, multi-node GPU cluster management platform for frontier AI labs and ML teams.

## Features

- **Real-time Cluster Monitoring** - Live dashboard with cluster statistics and GPU utilization
- **Multi-Provider Support** - Manage GPUs across PrimeIntellect, Modal, AWS, GCP, Azure, and on-premise
- **Cost Analytics** - Real-time burn rate tracking, provider comparison, and idle waste detection
- **Resource Management** - GPU allocation, availability tracking, and optimization recommendations
- **Training Run Management** - Track training jobs with metrics, costs, and timeline
- **Node Management** - Detailed view of each node with GPU-level metrics

## Tech Stack

### Frontend
- **Next.js 15** - React framework with App Router
- **TypeScript** - Type-safe development
- **TailwindCSS** - Utility-first CSS framework
- **TanStack Query** - Data fetching and caching
- **Chart.js** - Real-time metrics visualization

### Backend
- **FastAPI** - High-performance Python async API
- **Python 3.9+** - Modern Python features
- **Pydantic** - Data validation

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Python 3.9+
- pip and virtualenv

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create and activate virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Start the FastAPI server:
```bash
python main.py
```

The API will be available at http://localhost:5001

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd gpu-cluster-manager
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.local.example .env.local
```

4. Start the development server:
```bash
npm run dev
```

The application will be available at http://localhost:3000

### Demo Data

To populate the cluster with demo data, make a POST request:
```bash
curl -X POST http://localhost:5001/api/demo/setup
```

## Project Structure

```
gpu-cluster-manager/
├── app/                      # Next.js pages
│   ├── page.tsx             # Dashboard (Overview)
│   ├── nodes/               # Nodes management
│   ├── runs/                # Training runs
│   ├── cost/                # Cost analytics
│   ├── resources/           # Resource management
│   ├── layout.tsx           # Root layout
│   └── globals.css          # Global styles
├── components/              # React components
│   └── Navigation.tsx       # Main navigation
├── lib/                     # Utilities and helpers
│   └── api.ts              # API client
├── types/                   # TypeScript types
│   └── index.ts            # Type definitions
└── public/                  # Static assets

backend/
├── main.py                  # FastAPI application
├── models/                  # Data models
│   ├── node.py
│   ├── gpu.py
│   └── run.py
├── services/                # Business logic
│   ├── cluster_manager.py
│   └── cost_analytics.py
├── config/                  # Configuration
│   └── pricing.py          # Provider pricing
└── api/                     # API schemas
    └── schemas.py
```

## API Endpoints

### Cluster
- `GET /api/cluster/stats` - Get cluster statistics
- `GET /api/health` - Health check

### Nodes
- `GET /api/nodes` - List all nodes
- `GET /api/nodes/{node_id}` - Get node details
- `POST /api/nodes` - Register new node
- `DELETE /api/nodes/{node_id}` - Remove node
- `POST /api/nodes/{node_id}/heartbeat` - Update heartbeat
- `POST /api/nodes/{node_id}/metrics` - Update metrics

### Runs
- `GET /api/runs` - List all runs (filterable)
- `GET /api/runs/{run_id}` - Get run details
- `POST /api/runs` - Create new run
- `DELETE /api/runs/{run_id}` - Delete run
- `POST /api/runs/{run_id}/start` - Start run
- `POST /api/runs/{run_id}/stop` - Stop run
- `POST /api/runs/{run_id}/complete` - Complete run
- `POST /api/runs/{run_id}/metrics` - Update metrics

### Resources
- `POST /api/allocate` - Allocate resources
- `POST /api/allocate/find` - Find available resources
- `POST /api/deallocate/{run_id}` - Deallocate resources

### Cost Analytics
- `GET /api/cost/summary` - Cost summary
- `GET /api/cost/burn-rate` - Current burn rate
- `GET /api/cost/idle-waste` - Idle GPU detection
- `GET /api/cost/provider-comparison` - Provider pricing
- `GET /api/cost/recommendations` - Optimization tips

## Development

### Frontend
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
```

### Backend
```bash
python main.py       # Start FastAPI server
# API docs available at http://localhost:5001/docs
```

## Features in Detail

### Cost Analytics
- **Burn Rate Monitoring** - Real-time hourly, daily, and monthly cost tracking
- **Provider Comparison** - Compare GPU pricing across all providers
- **Idle Waste Detection** - Identify underutilized GPUs (<20% utilization)
- **Optimization Recommendations** - Actionable cost-saving suggestions

### Node Management
- **Multi-Provider Support** - Track GPUs from any cloud provider
- **Real-time Metrics** - GPU utilization, memory, temperature, power
- **System Monitoring** - CPU, memory, disk usage
- **Heartbeat Tracking** - Automatic node health monitoring

### Training Runs
- **Resource Allocation** - Multi-node GPU allocation
- **Training Metrics** - Loss, accuracy, learning rate tracking
- **Cost Tracking** - Per-run cost and GPU-hour calculations
- **Timeline Tracking** - Created, started, completed timestamps

## Production Deployment

### Docker (Coming Soon)
Docker configurations will be added for easy deployment.

### Environment Variables

Frontend (.env.local):
```
NEXT_PUBLIC_API_URL=http://localhost:5001/api
```

Backend:
```
PORT=5001
HOST=0.0.0.0
```

## Contributing

This project is designed for frontier AI labs and ML teams managing multi-node GPU clusters.

## License

ISC
