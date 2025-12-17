# Architecture Guide

## System Overview

GPU Cluster Manager is designed as a modern, scalable platform for managing distributed GPU resources. The system follows a clean separation of concerns with a RESTful API backend and a lightweight frontend.

## High-Level Architecture

```
┌────────────────────────────────────────────────────────────────┐
│                        Presentation Layer                       │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │              Frontend (Single Page App)                   │ │
│  │  ┌─────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │ │
│  │  │Overview │  │  Nodes   │  │   Runs   │  │Scheduler │ │ │
│  │  │Dashboard│  │Management│  │Management│  │   UI     │ │ │
│  │  └─────────┘  └──────────┘  └──────────┘  └──────────┘ │ │
│  │  ┌─────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │ │
│  │  │Analytics│  │Monitoring│  │   Cost   │  │ Health   │ │ │
│  │  │   UI    │  │    UI    │  │Analysis  │  │Diagnostics│││ │
│  │  └─────────┘  └──────────┘  └──────────┘  └──────────┘ │ │
│  └──────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP/REST API
                              │ (JSON)
                              ▼
┌────────────────────────────────────────────────────────────────┐
│                         API Layer                               │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │                   Flask Routes                            │ │
│  │  ┌────────┐ ┌─────────┐ ┌────────┐ ┌─────────────────┐ │ │
│  │  │Cluster │ │  Runs   │ │Schedule│ │ Health/Diagnostics││ │
│  │  │Routes  │ │ Routes  │ │ Routes │ │     Routes      │ │ │
│  │  └────────┘ └─────────┘ └────────┘ └─────────────────┘ │ │
│  │  ┌────────┐ ┌─────────┐ ┌────────┐ ┌─────────────────┐ │ │
│  │  │  Cost  │ │Analytics│ │ Users  │ │   Auto-scale    │ │ │
│  │  │ Routes │ │ Routes  │ │ Routes │ │     Routes      │ │ │
│  │  └────────┘ └─────────┘ └────────┘ └─────────────────┘ │ │
│  └──────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌────────────────────────────────────────────────────────────────┐
│                      Business Logic Layer                       │
│                                                                 │
│  ┌────────────────┐  ┌────────────────┐  ┌─────────────────┐ │
│  │Cluster Manager │  │   Scheduler    │  │   Monitoring    │ │
│  │  - Node mgmt   │  │  - Queue mgmt  │  │  - Metrics      │ │
│  │  - GPU alloc   │  │  - Priority    │  │  - Alerts       │ │
│  │  - Provider    │  │  - Preemption  │  │  - History      │ │
│  └────────────────┘  └────────────────┘  └─────────────────┘ │
│  ┌────────────────┐  ┌────────────────┐  ┌─────────────────┐ │
│  │ Cost Analyzer  │  │ Health Checker │  │   Autoscaler    │ │
│  │  - Tracking    │  │  - Health chks │  │  - Scale up/dn  │ │
│  │  - Forecasting │  │  - Stress test │  │  - Policies     │ │
│  │  - Optimization│  │  - Diagnostics │  │  - Triggers     │ │
│  └────────────────┘  └────────────────┘  └─────────────────┘ │
│  ┌────────────────┐  ┌────────────────┐                       │
│  │ User Manager   │  │Analytics Engine│                       │
│  │  - Auth/RBAC   │  │  - Efficiency  │                       │
│  │  - Teams/Orgs  │  │  - Reports     │                       │
│  │  - Quotas      │  │  - Insights    │                       │
│  └────────────────┘  └────────────────┘                       │
└────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌────────────────────────────────────────────────────────────────┐
│                        Data Model Layer                         │
│                                                                 │
│  ┌─────────┐ ┌─────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │ Cluster │ │  Runs   │ │Scheduler │ │    Diagnostics   │   │
│  │ Models  │ │ Models  │ │  Models  │ │      Models      │   │
│  └─────────┘ └─────────┘ └──────────┘ └──────────────────┘   │
│  ┌─────────┐ ┌─────────┐ ┌──────────┐                         │
│  │  Users  │ │Templates│ │Analytics │                         │
│  │ Models  │ │ Models  │ │  Models  │                         │
│  └─────────┘ └─────────┘ └──────────┘                         │
└────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌────────────────────────────────────────────────────────────────┐
│                    Infrastructure Layer                         │
│                                                                 │
│  ┌────────────────┐  ┌────────────────┐  ┌─────────────────┐ │
│  │ PrimeIntellect │  │     Modal      │  │ Cloud Providers │ │
│  │    Cluster     │  │   Serverless   │  │   (AWS/GCP/     │ │
│  │                │  │     GPUs       │  │     Azure)      │ │
│  └────────────────┘  └────────────────┘  └─────────────────┘ │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │              On-Premise GPU Clusters                      │ │
│  └──────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────┘
```

## Component Details

### 1. Frontend Layer

#### Technology Stack
- **Vanilla JavaScript** - No framework dependencies for maximum compatibility
- **Chart.js 3.9.1** - Real-time data visualization
- **CSS Grid & Flexbox** - Modern responsive layouts
- **Single Page Application** - Client-side routing and state management

#### Key Components

**app.js** - Core application logic
- Tab management and navigation
- API communication
- Global state management
- Dashboard updates

**monitoring.js** - Real-time monitoring
- GPU metrics visualization
- System resource tracking
- Historical charts
- Alert management

**diagnostics.js** - Health and diagnostics
- Health check UI
- Stress testing interface
- Network diagnostics
- Predictive maintenance alerts

**collaboration.js** - Team collaboration
- User management
- Organization/team views
- Approval workflows
- Activity logs

**analytics.js** - Analytics and reporting
- Efficiency metrics
- Cost analysis
- Performance trends
- Custom reports

#### State Management
```javascript
let clusterData = {
    stats: null,
    nodes: [],
    runs: [],
    currentRunId: null,
    currentNodeId: null
};
```

### 2. API Layer

#### Flask Routes

All routes follow RESTful conventions:

**cluster.py** - Cluster management
```python
GET  /api/cluster/stats      # Aggregate statistics
GET  /api/nodes              # List nodes
GET  /api/nodes/:id          # Node details
POST /api/nodes              # Register node
```

**runs.py** - Training run management
```python
GET    /api/runs             # List runs
POST   /api/runs             # Submit run
GET    /api/runs/:id         # Run details
POST   /api/runs/:id/start   # Start run
POST   /api/runs/:id/stop    # Stop run
POST   /api/runs/:id/metrics # Update metrics
```

**scheduler.py** - Scheduler operations
```python
GET    /api/scheduler/queue      # Queue status
POST   /api/scheduler/add        # Add to queue
POST   /api/scheduler/prioritize # Change priority
GET    /api/scheduler/preempted  # Preempted runs
```

**health.py** - Health and diagnostics
```python
POST /api/health/check         # Run health check
POST /api/stress/start         # Start stress test
GET  /api/stress/:id           # Stress test status
POST /api/network/test         # Network test
GET  /api/diagnostic/report    # Generate report
```

**cost.py** - Cost management
```python
GET /api/cost/burn-rate        # Current burn rate
GET /api/cost/comparison       # Provider comparison
GET /api/cost/waste            # Idle resource detection
GET /api/cost/recommendations  # Optimization tips
```

### 3. Business Logic Layer

#### Cluster Manager
**Purpose**: Central orchestration of GPU resources

**Key Responsibilities**:
- Node registration and health tracking
- GPU allocation and deallocation
- Provider abstraction
- Resource inventory management

**Core Methods**:
```python
def register_node(node_id, hostname, provider, gpus)
def allocate_gpus(run_id, gpu_type, num_gpus)
def deallocate_gpus(run_id)
def get_available_gpus(gpu_type=None)
```

#### Scheduler
**Purpose**: Intelligent job scheduling and resource allocation

**Algorithm**: Priority-based with fair-share and preemption

**Key Features**:
- Queue management (FIFO with priority)
- Preemption for high-priority jobs
- Backfill scheduling for efficiency
- GPU affinity and constraints

**Core Methods**:
```python
def add_to_queue(run)
def schedule_next()
def preempt_if_needed(high_priority_run)
def backfill_schedule()
```

**Scheduling Flow**:
```
1. Run submitted → Add to queue
2. Check for available resources
3. If resources available:
   - Allocate GPUs
   - Start run
4. If no resources and high priority:
   - Find preemptable runs
   - Preempt lower priority run
   - Allocate to new run
5. Otherwise: Wait in queue
```

#### Monitoring Service
**Purpose**: Real-time metrics collection and alerting

**Metrics Collected**:
- GPU: utilization, memory, temperature, power, clock speed
- System: CPU, RAM, disk, network
- Training: loss, accuracy, throughput, epoch progress

**Alert Rules**:
```python
- GPU temperature > 85°C → Critical alert
- GPU utilization < 20% for 30min → Idle warning
- Memory errors detected → Hardware alert
- Run stalled (no progress) → Stall alert
```

#### Cost Analyzer
**Purpose**: Cost tracking and optimization

**Features**:
- Real-time cost accumulation
- Provider rate lookup
- Burn rate calculation
- Idle resource detection
- Cost optimization recommendations

**Cost Calculation**:
```python
cost = sum(gpu_hours * gpu_rate_per_hour for each allocation)
burn_rate = cost_last_hour (hourly)
burn_rate = cost_last_24h / 24 (daily)
burn_rate = cost_last_30d / 30 (monthly)
```

#### Health Checker
**Purpose**: Automated health monitoring and diagnostics

**Health Checks**:
- System resource checks (CPU, memory, disk, network)
- GPU health (temperature, power, errors)
- Driver/firmware version validation
- Connectivity tests

**Stress Testing**:
```python
def run_stress_test(node_id, gpu_id, duration, intensity):
    # Generate compute/memory workload
    # Monitor temperature, throttling, errors
    # Calculate throughput and bandwidth
    # Return pass/fail with metrics
```

**Predictive Maintenance**:
- Analyze metric trends
- Detect anomalies
- Predict failures
- Generate maintenance alerts

#### Autoscaler
**Purpose**: Automatic cluster scaling

**Scaling Triggers**:
- Queue depth > threshold
- Average wait time > threshold
- Idle resources > threshold
- Scheduled scaling events

**Scaling Policies**:
```python
scale_up_policy = {
    "trigger": "queue_depth > 10",
    "action": "add_nodes",
    "count": 5,
    "gpu_type": "A100"
}

scale_down_policy = {
    "trigger": "idle_gpus > 20 for 1h",
    "action": "remove_nodes",
    "count": 2
}
```

### 4. Data Model Layer

#### Core Models

**Node**
```python
class Node:
    node_id: str
    hostname: str
    provider: str  # primeintellect, modal, aws, etc.
    ip_address: str
    status: str    # healthy, degraded, offline
    gpus: List[GPU]
    system_metrics: SystemMetrics
```

**GPU**
```python
class GPU:
    gpu_id: int
    type: str      # A100, H100, V100, etc.
    memory_gb: int
    status: str    # available, allocated, maintenance
    allocated_to: Optional[str]  # run_id
    metrics: GPUMetrics
```

**Run**
```python
class Run:
    run_id: str
    name: str
    command: str
    status: str    # pending, running, completed, failed
    priority: int  # 1-10
    gpu_requirements: GPURequirements
    allocated_gpus: List[GPUAllocation]
    metrics: TrainingMetrics
    cost: float
```

**HealthCheck**
```python
class HealthCheck:
    check_id: str
    node_id: str
    status: HealthStatus  # healthy, degraded, critical
    health_score: float   # 0-100
    issues: List[str]
    warnings: List[str]
```

### 5. Infrastructure Layer

#### Provider Abstraction

Each provider implements a common interface:

```python
class GPUProvider:
    def list_nodes(self) -> List[Node]:
        pass

    def provision_node(self, gpu_type, count) -> Node:
        pass

    def terminate_node(self, node_id):
        pass

    def get_pricing(self, gpu_type) -> float:
        pass
```

**Supported Providers**:
- PrimeIntellect: Decentralized GPU marketplace
- Modal: Serverless GPU compute
- AWS: EC2 GPU instances (P4, P5)
- GCP: Compute Engine GPU instances
- Azure: Virtual Machines with GPUs
- On-Premise: Generic cluster support

## Data Flow

### 1. Submit Training Run

```
User → Frontend → POST /api/runs
                    ↓
                  Runs Route
                    ↓
              Cluster Manager
                    ↓
              Add to Scheduler Queue
                    ↓
              Scheduler.schedule_next()
                    ↓
          Check available resources
                    ↓
        Allocate GPUs + Start Run
                    ↓
          Update Run Status
                    ↓
     Response → Frontend → Display
```

### 2. Real-Time Monitoring

```
Training Process
       ↓
POST /api/runs/:id/metrics
       ↓
Update Run.metrics
       ↓
Check Alert Rules
       ↓
Generate Alerts (if needed)
       ↓
Frontend Polls GET /api/runs/:id
       ↓
Display Updated Metrics
```

### 3. Health Check

```
User → Frontend → POST /api/health/check
                      ↓
                Health Checker Service
                      ↓
          Run System Checks
          Run GPU Checks
          Calculate Health Score
                      ↓
              Generate Report
                      ↓
    Response → Frontend → Display Results
```

## Scalability Considerations

### Current Design
- In-memory data storage
- Single Flask instance
- Polling-based updates (2s interval)

### Production Scaling

**Database Layer**:
```
In-Memory → PostgreSQL/MySQL
- Persistent storage
- Complex queries
- Historical data
```

**Caching Layer**:
```
Add Redis
- Frequently accessed data
- Real-time metrics
- Session management
```

**Message Queue**:
```
Add RabbitMQ/Kafka
- Async job processing
- Event-driven architecture
- Decoupled services
```

**Load Balancing**:
```
Multiple Flask Instances
- Horizontal scaling
- High availability
- Session affinity
```

**WebSockets**:
```
Replace Polling → WebSockets
- Real-time updates
- Reduced latency
- Lower bandwidth
```

## Security

### Current Implementation
- Basic authentication
- In-memory session management
- Role-based access control (RBAC)

### Production Security

1. **Authentication**
   - OAuth 2.0 / OIDC
   - LDAP/Active Directory
   - Multi-factor authentication

2. **Authorization**
   - Fine-grained RBAC
   - Resource-level permissions
   - Team/organization isolation

3. **API Security**
   - JWT tokens
   - Rate limiting
   - Input validation
   - HTTPS/TLS

4. **Audit Logging**
   - All API calls
   - User actions
   - Resource changes
   - Security events

## Monitoring & Observability

### Metrics
- Application metrics (Prometheus)
- Request latency and throughput
- Error rates
- Resource usage

### Logging
- Structured logging (JSON)
- Log aggregation (ELK, Splunk)
- Error tracking (Sentry)

### Tracing
- Distributed tracing (Jaeger, Zipkin)
- Request flow visualization
- Performance bottleneck identification

## Technology Choices

### Why Flask?
- Lightweight and fast
- Excellent for REST APIs
- Rich ecosystem
- Easy to deploy

### Why Vanilla JS?
- No build step required
- Fast load times
- Maximum compatibility
- Reduced complexity

### Why Chart.js?
- Excellent performance
- Beautiful visualizations
- Active development
- Good documentation

## Future Architecture

### Microservices Migration

```
Monolith → Microservices
- Scheduler Service
- Monitoring Service
- Cost Service
- Health Service
- API Gateway
```

### Kubernetes Deployment

```
- Container orchestration
- Auto-scaling
- Service discovery
- Health checks
- Rolling updates
```

### Event-Driven Architecture

```
- Event bus (Kafka/NATS)
- Event sourcing
- CQRS pattern
- Async processing
```

---

This architecture provides a solid foundation for a production GPU cluster management platform while maintaining simplicity and extensibility.
