# GPU Cluster Manager - Extension Roadmap

## Executive Summary

Based on the ML Workload Architecture Analysis, this document outlines what we need to extend in the GPU Cluster Manager to support diverse ML workloads (Training, Post-Training, and Inference).

**Current State:** Basic job scheduling system with FIFO queue, single workload type support
**Target State:** Multi-workload platform supporting training, RLHF, inference with workload-aware scheduling

---

## Table of Contents

1. [Current Capabilities](#current-capabilities)
2. [Gap Analysis](#gap-analysis)
3. [Required Extensions](#required-extensions)
4. [Implementation Priority](#implementation-priority)
5. [Detailed Feature Specifications](#detailed-feature-specifications)
6. [Architecture Changes](#architecture-changes)
7. [Database Schema Extensions](#database-schema-extensions)
8. [API Extensions](#api-extensions)

---

## Current Capabilities

### What We Have ✅

**1. Basic Job Management**
- Job submission (name, GPU count, docker image, command, priority)
- Job status tracking (queued, running, completed, failed)
- Simple FIFO scheduling
- User GPU quota management

**2. User & Authentication**
- JWT-based authentication
- Role-based access (admin, user, viewer)
- User and team management
- GPU quota per user

**3. GPU Monitoring**
- GPU node tracking
- Basic metrics (utilization, memory, temperature, power)
- Node status (idle, running, offline)

**4. Templates**
- Template library
- Basic template metadata (name, category, framework)

**5. Analytics**
- Basic job statistics
- Cost tracking
- Usage metrics

### What We're Missing ❌

**1. Workload-Specific Features**
- No workload type classification (training vs inference vs RLHF)
- No workload-aware scheduling
- No multi-model job support (RLHF needs 4 models)
- No inference-specific features (batching, autoscaling)

**2. Advanced Scheduling**
- No gang scheduling (multi-GPU allocation atomicity)
- No preemption support
- No fair-share algorithm
- No SLA/latency awareness
- No backfill scheduling

**3. Resource Management**
- No GPU topology awareness (NVLINK, NVSwitch)
- No multi-node job support
- No fractional GPU allocation (MIG, MPS)
- No memory-based scheduling

**4. Job Orchestration**
- No DAG/pipeline support
- No job dependencies
- No multi-stage workflows (RLHF, distillation)
- No checkpoint/restart

**5. Inference-Specific**
- No model serving framework integration
- No request batching
- No autoscaling based on load
- No model caching/preloading

**6. Monitoring & Observability**
- No per-job resource tracking
- No real-time job logs streaming
- No distributed tracing
- No alerting system

---

## Gap Analysis

### Training Workloads Gap

| Feature | Current | Required | Priority |
|---------|---------|----------|----------|
| Gang scheduling | ❌ None | ✅ All GPUs or none | P0 |
| Multi-node jobs | ❌ Single node only | ✅ Distributed training | P1 |
| Checkpoint integration | ❌ No support | ✅ Automatic save/restore | P1 |
| GPU topology aware | ❌ Random allocation | ✅ NVLINK optimization | P2 |
| Fair-share scheduling | ❌ FIFO only | ✅ Equitable distribution | P0 |
| Job preemption | ❌ No preemption | ✅ Priority-based | P2 |

**Impact:** Cannot efficiently run large-scale distributed training jobs

### Post-Training Workloads Gap

| Feature | Current | Required | Priority |
|---------|---------|----------|----------|
| Multi-model jobs | ❌ Single model | ✅ 4 models for RLHF | P0 |
| Pipeline orchestration | ❌ No DAG support | ✅ Complex workflows | P0 |
| Model versioning | ❌ No tracking | ✅ Track intermediate models | P1 |
| Resource flexibility | ❌ Fixed allocation | ✅ Dynamic per stage | P1 |
| Iterative workflows | ❌ Single execution | ✅ Pruning iterations | P2 |

**Impact:** Cannot run RLHF, DPO, distillation workloads effectively

### Inference Workloads Gap

| Feature | Current | Required | Priority |
|---------|---------|----------|----------|
| Request-based serving | ❌ Batch jobs only | ✅ Real-time requests | P0 |
| Autoscaling | ❌ Static allocation | ✅ Load-based scaling | P0 |
| Request batching | ❌ No batching | ✅ Dynamic batching | P0 |
| Model caching | ❌ No cache | ✅ Fast model loading | P1 |
| Load balancing | ❌ No LB | ✅ Request distribution | P0 |
| SLA monitoring | ❌ No latency tracking | ✅ P99 latency metrics | P1 |

**Impact:** Cannot serve production inference workloads

---

## Required Extensions

### 1. Workload Type System

**Add workload classification:**

```python
# New field in Job model
workload_type = Column(String)  # 'training', 'post-training', 'inference', 'batch-inference'
workload_subtype = Column(String)  # 'rlhf', 'dpo', 'distillation', 'quantization'
```

**Workload-specific configurations:**

```python
class TrainingJobConfig(BaseModel):
    distributed: bool = False
    nodes: int = 1
    gpus_per_node: int = 1
    framework: str  # 'pytorch', 'tensorflow', 'jax'
    checkpoint_interval: int = 3600  # seconds
    gang_scheduling: bool = True

class RLHFJobConfig(BaseModel):
    policy_model: str
    reference_model: str
    reward_model: str
    value_model: str
    policy_gpus: int = 4
    reward_gpus: int = 2
    batch_size: int = 32

class InferenceJobConfig(BaseModel):
    model_path: str
    serving_framework: str  # 'vllm', 'triton', 'ray-serve'
    min_replicas: int = 1
    max_replicas: int = 10
    target_latency_ms: int = 100
    autoscaling_metric: str = 'queue_depth'
```

### 2. Advanced Scheduler

**Multi-algorithm scheduler:**

```python
class Scheduler:
    def __init__(self):
        self.algorithms = {
            'fifo': FIFOScheduler(),
            'fair-share': FairShareScheduler(),
            'priority': PriorityScheduler(),
            'sla-aware': SLAScheduler()
        }

    def schedule(self, workload_type: str):
        if workload_type == 'training':
            return self.algorithms['fair-share']
        elif workload_type == 'inference':
            return self.algorithms['sla-aware']
        else:
            return self.algorithms['priority']
```

**Key algorithms to implement:**

1. **Gang Scheduling**
   - Allocate all GPUs atomically or none
   - Prevent partial allocation deadlocks
   - Essential for distributed training

2. **Fair-Share Scheduling**
   - Track historical usage per user/team
   - Adjust priorities dynamically
   - Prevent resource starvation

3. **SLA-Aware Scheduling**
   - Track latency requirements
   - Priority for latency-sensitive inference
   - Preempt batch jobs if needed

4. **Backfill Scheduling**
   - Run small jobs while waiting for large job resources
   - Improve cluster utilization
   - Don't delay high-priority jobs

### 3. Multi-Model Job Support

**Job composition system:**

```python
class CompositeJob(Base):
    __tablename__ = "composite_jobs"

    id = Column(Integer, primary_key=True)
    job_id = Column(String, unique=True)
    name = Column(String, nullable=False)
    workload_type = Column(String)  # 'rlhf', 'distillation'
    status = Column(String, default="pending")

    # RLHF-specific
    policy_job_id = Column(String, ForeignKey("jobs.job_id"))
    reference_job_id = Column(String, ForeignKey("jobs.job_id"))
    reward_job_id = Column(String, ForeignKey("jobs.job_id"))
    value_job_id = Column(String, ForeignKey("jobs.job_id"))

    # Relationships
    policy_job = relationship("Job", foreign_keys=[policy_job_id])
    reference_job = relationship("Job", foreign_keys=[reference_job_id])
    reward_job = relationship("Job", foreign_keys=[reward_job_id])
    value_job = relationship("Job", foreign_keys=[value_job_id])
```

**RLHF workflow orchestration:**

```python
class RLHFOrchestrator:
    async def submit_rlhf_job(self, config: RLHFJobConfig):
        # 1. Allocate resources for all 4 models
        resources = await self.allocate_resources(
            policy_gpus=config.policy_gpus,
            reference_gpus=config.reward_gpus,
            reward_gpus=config.reward_gpus,
            value_gpus=config.reward_gpus
        )

        # 2. Start all models
        policy_job = await self.start_model(config.policy_model, resources.policy)
        reference_job = await self.start_model(config.reference_model, resources.reference)
        reward_job = await self.start_model(config.reward_model, resources.reward)
        value_job = await self.start_model(config.value_model, resources.value)

        # 3. Run training loop
        for iteration in range(config.iterations):
            # Generate responses
            responses = await policy_job.generate(prompts)

            # Score responses
            scores = await reward_job.score(responses)

            # Compute advantages
            advantages = await value_job.compute_advantages(scores)

            # Update policy
            await policy_job.update(responses, advantages)
```

### 4. Inference Serving Layer

**Add inference job type:**

```python
class InferenceService(Base):
    __tablename__ = "inference_services"

    id = Column(Integer, primary_key=True)
    service_id = Column(String, unique=True)
    name = Column(String, nullable=False)
    model_path = Column(String, nullable=False)
    serving_framework = Column(String)  # 'vllm', 'triton', 'ray-serve'
    status = Column(String)  # 'starting', 'running', 'stopped'

    # Autoscaling config
    min_replicas = Column(Integer, default=1)
    max_replicas = Column(Integer, default=10)
    target_latency_ms = Column(Integer, default=100)
    current_replicas = Column(Integer, default=0)

    # Metrics
    requests_per_second = Column(Float, default=0)
    avg_latency_ms = Column(Float, default=0)
    p99_latency_ms = Column(Float, default=0)
    queue_depth = Column(Integer, default=0)
```

**Autoscaling controller:**

```python
class AutoscalingController:
    async def scale_decision(self, service: InferenceService):
        # Get current metrics
        metrics = await self.get_metrics(service.service_id)

        # Scale up conditions
        if (metrics.p99_latency_ms > service.target_latency_ms * 1.5 or
            metrics.queue_depth > 10):
            if service.current_replicas < service.max_replicas:
                await self.scale_up(service)

        # Scale down conditions
        elif (metrics.p99_latency_ms < service.target_latency_ms * 0.5 and
              metrics.queue_depth == 0):
            if service.current_replicas > service.min_replicas:
                await self.scale_down(service)
```

### 5. GPU Topology Awareness

**Add GPU topology information:**

```python
class GPUTopology(Base):
    __tablename__ = "gpu_topology"

    id = Column(Integer, primary_key=True)
    node_id = Column(String, ForeignKey("gpu_nodes.node_id"))
    gpu_index = Column(Integer)

    # Topology information
    nvlink_peers = Column(JSON)  # [0, 1, 2, 3] - GPUs connected via NVLINK
    numa_node = Column(Integer)
    pcie_bus_id = Column(String)

    # Bandwidth matrix
    p2p_bandwidth_matrix = Column(JSON)  # GB/s between GPUs
```

**Topology-aware allocation:**

```python
class TopologyAwareAllocator:
    def allocate_gpus(self, job: Job, required_gpus: int):
        if required_gpus <= 1:
            return self.allocate_any_gpu()

        # For multi-GPU jobs, prefer NVLINK-connected GPUs
        node_topologies = self.get_node_topologies()

        for node, topology in node_topologies:
            # Find GPUs with maximum interconnect bandwidth
            gpu_group = self.find_best_connected_group(
                topology,
                count=required_gpus
            )

            if gpu_group:
                return self.allocate_specific_gpus(node, gpu_group)

        # Fallback: allocate any available GPUs
        return self.allocate_any_gpus(required_gpus)
```

### 6. Checkpoint & Restart System

**Add checkpoint tracking:**

```python
class JobCheckpoint(Base):
    __tablename__ = "job_checkpoints"

    id = Column(Integer, primary_key=True)
    job_id = Column(String, ForeignKey("jobs.job_id"))
    checkpoint_number = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Checkpoint metadata
    epoch = Column(Integer)
    step = Column(Integer)
    loss = Column(Float)

    # Storage
    checkpoint_path = Column(String)  # S3/NFS path
    size_bytes = Column(BigInteger)

    # Restore info
    restore_command = Column(String)
```

**Automatic checkpoint on failure:**

```python
class CheckpointManager:
    async def on_job_failure(self, job: Job):
        # Find latest checkpoint
        latest_checkpoint = (
            db.query(JobCheckpoint)
            .filter(JobCheckpoint.job_id == job.job_id)
            .order_by(JobCheckpoint.checkpoint_number.desc())
            .first()
        )

        if latest_checkpoint:
            # Create restart job
            restart_job = Job(
                name=f"{job.name} (restarted)",
                user_id=job.user_id,
                gpu_count=job.gpu_count,
                docker_image=job.docker_image,
                command=latest_checkpoint.restore_command,
                status="queued",
                parent_job_id=job.job_id
            )
            db.add(restart_job)
            db.commit()
```

### 7. Pipeline Orchestration (DAG Support)

**Add job dependency system:**

```python
class JobDependency(Base):
    __tablename__ = "job_dependencies"

    id = Column(Integer, primary_key=True)
    parent_job_id = Column(String, ForeignKey("jobs.job_id"))
    child_job_id = Column(String, ForeignKey("jobs.job_id"))
    dependency_type = Column(String)  # 'success', 'completion', 'always'

class Pipeline(Base):
    __tablename__ = "pipelines"

    id = Column(Integer, primary_key=True)
    pipeline_id = Column(String, unique=True)
    name = Column(String, nullable=False)
    dag = Column(JSON)  # DAG structure
    status = Column(String)  # 'pending', 'running', 'completed', 'failed'
```

**DAG executor:**

```python
class DAGExecutor:
    async def execute_pipeline(self, pipeline: Pipeline):
        dag = self.parse_dag(pipeline.dag)

        # Execute stages in topological order
        while not dag.is_complete():
            # Find ready nodes (all dependencies completed)
            ready_nodes = dag.get_ready_nodes()

            # Submit jobs for ready nodes
            for node in ready_nodes:
                job = await self.submit_job(node.config)
                node.job_id = job.job_id

            # Wait for any job to complete
            completed_job = await self.wait_for_completion(ready_nodes)

            # Mark node as complete
            dag.mark_complete(completed_job)

            # Handle failures
            if completed_job.status == 'failed':
                if node.on_failure == 'stop':
                    return self.stop_pipeline(pipeline)
                elif node.on_failure == 'retry':
                    await self.retry_job(completed_job)
```

### 8. Resource Quotas & Limits

**Enhanced quota system:**

```python
class ResourceQuota(Base):
    __tablename__ = "resource_quotas"

    id = Column(Integer, primary_key=True)
    entity_type = Column(String)  # 'user', 'team', 'project'
    entity_id = Column(Integer)

    # GPU quotas
    max_gpus_total = Column(Integer)
    max_gpus_per_job = Column(Integer)
    max_concurrent_jobs = Column(Integer)

    # Workload-specific quotas
    max_training_gpus = Column(Integer)
    max_inference_gpus = Column(Integer)

    # Time-based quotas
    max_gpu_hours_per_day = Column(Integer)
    max_gpu_hours_per_month = Column(Integer)

    # Priority quotas
    high_priority_quota = Column(Integer)  # Max high-priority jobs
```

### 9. Enhanced Monitoring

**Per-job resource tracking:**

```python
class JobMetrics(Base):
    __tablename__ = "job_metrics"

    id = Column(Integer, primary_key=True)
    job_id = Column(String, ForeignKey("jobs.job_id"))
    timestamp = Column(DateTime, default=datetime.utcnow)

    # GPU metrics
    gpu_utilization_avg = Column(Float)
    gpu_memory_used_avg = Column(Float)
    gpu_power_draw_avg = Column(Float)

    # Training metrics (if available)
    training_loss = Column(Float)
    training_accuracy = Column(Float)
    samples_per_second = Column(Float)

    # System metrics
    cpu_percent = Column(Float)
    memory_percent = Column(Float)
    network_io_bytes = Column(BigInteger)
```

**Real-time log streaming:**

```python
@app.websocket("/jobs/{job_id}/logs")
async def stream_logs(websocket: WebSocket, job_id: str):
    await websocket.accept()

    # Open log file
    log_file = f"/var/log/jobs/{job_id}.log"

    with open(log_file, 'r') as f:
        # Seek to end
        f.seek(0, 2)

        while True:
            line = f.readline()
            if line:
                await websocket.send_text(line)
            else:
                await asyncio.sleep(0.1)

                # Check if job completed
                job = db.query(Job).filter(Job.job_id == job_id).first()
                if job.status in ['completed', 'failed']:
                    break
```

### 10. Integration Framework

**Scheduler backend abstraction:**

```python
class SchedulerBackend(ABC):
    @abstractmethod
    async def submit_job(self, job: Job) -> str:
        pass

    @abstractmethod
    async def cancel_job(self, job_id: str):
        pass

    @abstractmethod
    async def get_job_status(self, job_id: str) -> str:
        pass

class SlurmBackend(SchedulerBackend):
    async def submit_job(self, job: Job) -> str:
        # Generate SBATCH script
        script = self.generate_sbatch(job)

        # Submit to Slurm
        result = subprocess.run(['sbatch', script], capture_output=True)

        # Parse job ID
        job_id = self.parse_slurm_id(result.stdout)
        return job_id

class KubernetesBackend(SchedulerBackend):
    async def submit_job(self, job: Job) -> str:
        # Generate K8s Job manifest
        manifest = self.generate_k8s_manifest(job)

        # Submit to K8s
        result = await k8s_client.create_namespaced_job(
            namespace='gpu-cluster',
            body=manifest
        )

        return result.metadata.name

class NativeBackend(SchedulerBackend):
    # Current implementation
    pass
```

---

## Implementation Priority

### Phase 1: Core Workload Support (4-6 weeks)

**Priority 0 (Must Have):**

1. **Workload Type System** (Week 1)
   - Add `workload_type` and `workload_subtype` to Job model
   - Create workload-specific config models
   - Update job submission API

2. **Gang Scheduling** (Week 2)
   - Implement atomic GPU allocation
   - Add gang scheduling to scheduler
   - Test with multi-GPU jobs

3. **Fair-Share Scheduling** (Week 2-3)
   - Track historical usage
   - Implement fair-share algorithm
   - Add priority adjustment logic

4. **Multi-Model Jobs (RLHF)** (Week 3-4)
   - Create CompositeJob model
   - Implement RLHF orchestrator
   - Add multi-model job submission API

5. **Basic Inference Support** (Week 4-5)
   - Add InferenceService model
   - Integrate vLLM as serving backend
   - Implement basic autoscaling

6. **Checkpoint System** (Week 5-6)
   - Add JobCheckpoint model
   - Implement automatic checkpoint on failure
   - Add restart from checkpoint

### Phase 2: Advanced Features (6-8 weeks)

**Priority 1 (Should Have):**

1. **GPU Topology Awareness** (Week 7-8)
   - Add GPU topology detection
   - Implement topology-aware allocation
   - Test NVLINK performance improvements

2. **Pipeline Orchestration** (Week 8-10)
   - Add DAG support
   - Implement job dependencies
   - Create DAG executor

3. **Enhanced Quotas** (Week 10-11)
   - Implement workload-specific quotas
   - Add time-based quotas
   - Create quota enforcement

4. **Per-Job Monitoring** (Week 11-12)
   - Add JobMetrics model
   - Implement metrics collection
   - Create metrics visualization

5. **Multi-Node Jobs** (Week 12-14)
   - Add distributed training support
   - Implement multi-node allocation
   - Test with PyTorch DDP

### Phase 3: Enterprise Features (8-10 weeks)

**Priority 2 (Nice to Have):**

1. **Scheduler Backend Abstraction** (Week 15-16)
   - Define SchedulerBackend interface
   - Implement Slurm backend
   - Implement Kubernetes backend

2. **Preemption Support** (Week 17-18)
   - Add preemption logic
   - Implement checkpoint before preempt
   - Test priority-based preemption

3. **Advanced Autoscaling** (Week 19-20)
   - Implement predictive autoscaling
   - Add custom metrics support
   - Optimize scale-up/down timing

4. **Real-time Log Streaming** (Week 21-22)
   - Implement WebSocket log streaming
   - Add log aggregation
   - Create log search

5. **SLA-Aware Scheduling** (Week 23-24)
   - Implement latency tracking
   - Add SLA-aware scheduler
   - Test inference latency improvements

---

## Detailed Feature Specifications

### Feature 1: Gang Scheduling

**Problem:** Multi-GPU jobs can deadlock if partial allocation occurs

**Solution:** Atomic "all-or-nothing" GPU allocation

**Implementation:**

```python
class GangScheduler:
    def allocate_resources(self, job: Job) -> Optional[List[GPU]]:
        required_gpus = job.gpu_count

        # Check if enough GPUs available
        available = self.get_available_gpus()
        if len(available) < required_gpus:
            return None  # Wait, don't allocate partial

        # Reserve all GPUs atomically
        with transaction():
            reserved = []
            for i in range(required_gpus):
                gpu = available[i]
                gpu.status = 'reserved'
                gpu.job_id = job.job_id
                reserved.append(gpu)

            db.commit()

        return reserved
```

**Testing:**
- Submit job requiring 8 GPUs when only 7 available
- Verify job waits instead of taking 7
- Verify job starts when 8th GPU becomes available

**Success Metrics:**
- Zero deadlocks
- No partial allocations
- Improved multi-GPU job throughput

### Feature 2: RLHF Multi-Model Orchestration

**Problem:** RLHF requires coordinating 4 models simultaneously

**Solution:** Composite job with inter-model communication

**Implementation:**

```python
# API endpoint
@app.post("/jobs/rlhf")
async def submit_rlhf_job(
    config: RLHFJobConfig,
    current_user: User = Depends(get_current_user)
):
    # Create composite job
    composite_job = CompositeJob(
        job_id=f"rlhf-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}",
        name=config.name,
        user_id=current_user.id,
        workload_type="rlhf",
        status="pending"
    )

    # Allocate resources for all 4 models
    total_gpus = (
        config.policy_gpus +
        config.reference_gpus +
        config.reward_gpus +
        config.value_gpus
    )

    # Check quota
    if current_user.gpu_used + total_gpus > current_user.gpu_quota:
        raise HTTPException(400, "GPU quota exceeded")

    # Gang schedule (all 4 models or none)
    gpus = await gang_allocate(total_gpus)
    if not gpus:
        composite_job.status = "queued"
        return {"message": "Job queued", "job_id": composite_job.job_id}

    # Start each model
    policy_job = await start_model(
        model=config.policy_model,
        gpus=gpus[:config.policy_gpus],
        type="policy"
    )

    reference_job = await start_model(
        model=config.reference_model,
        gpus=gpus[config.policy_gpus:config.policy_gpus+config.reference_gpus],
        type="reference"
    )

    # ... start reward and value models

    # Link jobs
    composite_job.policy_job_id = policy_job.job_id
    composite_job.reference_job_id = reference_job.job_id
    # ...

    composite_job.status = "running"
    db.commit()

    return {"message": "RLHF job started", "job_id": composite_job.job_id}
```

**Frontend:**

```typescript
// New RLHF job submission page
export default function RLHFJobPage() {
  const [config, setConfig] = useState({
    name: '',
    policy_model: '',
    reference_model: '',
    reward_model: '',
    value_model: '',
    policy_gpus: 4,
    reward_gpus: 2,
    batch_size: 32,
    iterations: 100
  });

  const handleSubmit = async () => {
    const response = await fetch('/api/jobs/rlhf', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(config)
    });
    // ...
  };

  return (
    <form onSubmit={handleSubmit}>
      <h1>Submit RLHF Job</h1>

      <section>
        <h2>Policy Model</h2>
        <input name="policy_model" value={config.policy_model} />
        <input type="number" name="policy_gpus" value={config.policy_gpus} />
      </section>

      <section>
        <h2>Reference Model</h2>
        <input name="reference_model" value={config.reference_model} />
        <span>GPUs: {config.reward_gpus} (frozen model, fewer GPUs)</span>
      </section>

      {/* Similar for reward and value models */}

      <button type="submit">Submit RLHF Job</button>
    </form>
  );
}
```

### Feature 3: Inference Autoscaling

**Problem:** Inference workloads have variable load, need dynamic scaling

**Solution:** Metrics-based autoscaling controller

**Implementation:**

```python
# Background task running every 10 seconds
async def autoscaling_loop():
    while True:
        services = db.query(InferenceService).filter(
            InferenceService.status == 'running'
        ).all()

        for service in services:
            await autoscale_service(service)

        await asyncio.sleep(10)

async def autoscale_service(service: InferenceService):
    # Get current metrics
    metrics = await get_service_metrics(service.service_id)

    # Decision logic
    if should_scale_up(service, metrics):
        await scale_up(service)
    elif should_scale_down(service, metrics):
        await scale_down(service)

def should_scale_up(service, metrics):
    return (
        metrics.p99_latency_ms > service.target_latency_ms * 1.5 or
        metrics.queue_depth > 10 or
        metrics.requests_per_second > service.current_replicas * 100
    ) and service.current_replicas < service.max_replicas

def should_scale_down(service, metrics):
    return (
        metrics.p99_latency_ms < service.target_latency_ms * 0.5 and
        metrics.queue_depth == 0 and
        metrics.requests_per_second < service.current_replicas * 50
    ) and service.current_replicas > service.min_replicas

async def scale_up(service: InferenceService):
    # Allocate GPU for new replica
    gpu = await allocate_gpu()
    if not gpu:
        return  # No GPUs available

    # Start new replica
    replica = await start_vllm_server(
        model=service.model_path,
        gpu=gpu,
        service_id=service.service_id,
        replica_id=service.current_replicas + 1
    )

    # Update service
    service.current_replicas += 1
    db.commit()

    # Add to load balancer
    await lb.add_backend(replica.endpoint)

async def scale_down(service: InferenceService):
    # Remove oldest replica from LB
    replica = await get_oldest_replica(service.service_id)
    await lb.remove_backend(replica.endpoint)

    # Graceful shutdown (drain requests)
    await replica.drain()
    await replica.stop()

    # Release GPU
    await release_gpu(replica.gpu_id)

    # Update service
    service.current_replicas -= 1
    db.commit()
```

**Monitoring Dashboard:**

```typescript
// Inference service monitoring page
export default function InferenceMonitoringPage() {
  const [services, setServices] = useState([]);

  useEffect(() => {
    const interval = setInterval(async () => {
      const response = await fetch('/api/inference/services');
      const data = await response.json();
      setServices(data);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div>
      <h1>Inference Services</h1>
      {services.map(service => (
        <Card key={service.service_id}>
          <h2>{service.name}</h2>

          <div className="metrics">
            <Metric label="Replicas" value={service.current_replicas} />
            <Metric label="RPS" value={service.requests_per_second} />
            <Metric label="P99 Latency" value={`${service.p99_latency_ms}ms`} />
            <Metric label="Queue Depth" value={service.queue_depth} />
          </div>

          <Chart
            data={service.latency_history}
            threshold={service.target_latency_ms}
          />

          <div className="actions">
            <button onClick={() => scaleUp(service.service_id)}>
              Scale Up
            </button>
            <button onClick={() => scaleDown(service.service_id)}>
              Scale Down
            </button>
          </div>
        </Card>
      ))}
    </div>
  );
}
```

---

## Architecture Changes

### Current Architecture

```
┌──────────────┐
│   Frontend   │
└──────┬───────┘
       │ REST API
┌──────▼───────┐
│   Backend    │
│   (FastAPI)  │
└──────┬───────┘
       │
┌──────▼───────┐
│   SQLite DB  │
└──────────────┘
```

### Target Architecture

```
┌────────────────────────────────────────────────────────────┐
│                        Frontend Layer                       │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Next.js + React                                     │  │
│  │  - Training Jobs UI                                  │  │
│  │  - RLHF Jobs UI (NEW)                               │  │
│  │  - Inference Services UI (NEW)                      │  │
│  │  - Real-time Metrics Dashboard                      │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────┘
                           │
                           │ REST + WebSocket
                           ▼
┌────────────────────────────────────────────────────────────┐
│                      API Gateway Layer                      │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Load Balancer + Rate Limiter                       │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────────┐
│                     Backend Services                        │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  FastAPI Application                                 │  │
│  │  ┌────────────┬─────────────┬──────────────────┐   │  │
│  │  │  Job       │  Scheduler  │   Orchestrator   │   │  │
│  │  │  Service   │  Service    │   Service (NEW)  │   │  │
│  │  └────────────┴─────────────┴──────────────────┘   │  │
│  │  ┌────────────┬─────────────┬──────────────────┐   │  │
│  │  │ Inference  │  Checkpoint │   Monitoring     │   │  │
│  │  │ Service    │  Manager    │   Service        │   │  │
│  │  │ (NEW)      │  (NEW)      │                  │   │  │
│  │  └────────────┴─────────────┴──────────────────┘   │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────┘
                           │
          ┌────────────────┼────────────────┐
          │                │                │
          ▼                ▼                ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  PostgreSQL  │  │    Redis     │  │   Message    │
│   Database   │  │    Cache     │  │    Queue     │
│              │  │              │  │  (RabbitMQ)  │
│  (NEW)       │  │  (NEW)       │  │  (NEW)       │
└──────────────┘  └──────────────┘  └──────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────────┐
│                    Scheduler Backends                       │
│  ┌──────────────┬─────────────┬──────────────────────┐    │
│  │   Native     │    Slurm    │     Kubernetes       │    │
│  │  Scheduler   │   Backend   │      Backend         │    │
│  │              │   (NEW)     │      (NEW)           │    │
│  └──────────────┴─────────────┴──────────────────────┘    │
└────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────────┐
│                   GPU Cluster Nodes                         │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Training Nodes  │  Inference Nodes  │  Mixed Nodes  │  │
│  │  (8x A100 each)  │  (4x A100 each)   │  (flexible)   │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────┘
```

### Key New Components

1. **Orchestrator Service:** Manages multi-model jobs (RLHF, distillation)
2. **Inference Service:** Handles model serving and autoscaling
3. **Checkpoint Manager:** Automatic checkpoint/restart
4. **Message Queue:** Async job processing and scaling events
5. **Redis Cache:** Session state, metrics cache, rate limiting
6. **PostgreSQL:** Production database with better concurrency
7. **Scheduler Backends:** Pluggable scheduler interface

---

## Database Schema Extensions

### New Tables

```sql
-- Workload-specific job configs
CREATE TABLE job_configs (
    id SERIAL PRIMARY KEY,
    job_id VARCHAR(255) REFERENCES jobs(job_id),
    workload_type VARCHAR(50) NOT NULL,
    config_json JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Composite jobs (RLHF, Distillation)
CREATE TABLE composite_jobs (
    id SERIAL PRIMARY KEY,
    composite_job_id VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    user_id INTEGER REFERENCES users(id),
    workload_type VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT NOW(),
    started_at TIMESTAMP,
    completed_at TIMESTAMP
);

-- Child jobs of composite jobs
CREATE TABLE composite_job_members (
    id SERIAL PRIMARY KEY,
    composite_job_id VARCHAR(255) REFERENCES composite_jobs(composite_job_id),
    job_id VARCHAR(255) REFERENCES jobs(job_id),
    role VARCHAR(50) NOT NULL,  -- 'policy', 'reward', 'reference', 'value'
    sequence INTEGER DEFAULT 0
);

-- Inference services
CREATE TABLE inference_services (
    id SERIAL PRIMARY KEY,
    service_id VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    user_id INTEGER REFERENCES users(id),
    model_path VARCHAR(500) NOT NULL,
    serving_framework VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'stopped',

    -- Autoscaling config
    min_replicas INTEGER DEFAULT 1,
    max_replicas INTEGER DEFAULT 10,
    target_latency_ms INTEGER DEFAULT 100,
    current_replicas INTEGER DEFAULT 0,

    -- Metrics (updated every 10s)
    requests_per_second DECIMAL(10,2) DEFAULT 0,
    avg_latency_ms DECIMAL(10,2) DEFAULT 0,
    p99_latency_ms DECIMAL(10,2) DEFAULT 0,
    queue_depth INTEGER DEFAULT 0,

    created_at TIMESTAMP DEFAULT NOW()
);

-- Inference service replicas
CREATE TABLE service_replicas (
    id SERIAL PRIMARY KEY,
    service_id VARCHAR(255) REFERENCES inference_services(service_id),
    replica_id VARCHAR(255) UNIQUE NOT NULL,
    gpu_id VARCHAR(255),
    endpoint VARCHAR(500),
    status VARCHAR(50) DEFAULT 'starting',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Job dependencies for DAG
CREATE TABLE job_dependencies (
    id SERIAL PRIMARY KEY,
    parent_job_id VARCHAR(255) REFERENCES jobs(job_id),
    child_job_id VARCHAR(255) REFERENCES jobs(job_id),
    dependency_type VARCHAR(50) DEFAULT 'success',
    UNIQUE(parent_job_id, child_job_id)
);

-- Pipelines
CREATE TABLE pipelines (
    id SERIAL PRIMARY KEY,
    pipeline_id VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    user_id INTEGER REFERENCES users(id),
    dag_json JSONB NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Job checkpoints
CREATE TABLE job_checkpoints (
    id SERIAL PRIMARY KEY,
    job_id VARCHAR(255) REFERENCES jobs(job_id),
    checkpoint_number INTEGER NOT NULL,
    epoch INTEGER,
    step INTEGER,
    loss DECIMAL(10,5),
    checkpoint_path VARCHAR(500) NOT NULL,
    size_bytes BIGINT,
    restore_command TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(job_id, checkpoint_number)
);

-- Job metrics (time-series)
CREATE TABLE job_metrics (
    id SERIAL PRIMARY KEY,
    job_id VARCHAR(255) REFERENCES jobs(job_id),
    timestamp TIMESTAMP DEFAULT NOW(),

    -- GPU metrics
    gpu_utilization_avg DECIMAL(5,2),
    gpu_memory_used_avg DECIMAL(10,2),
    gpu_power_draw_avg DECIMAL(10,2),

    -- Training metrics
    training_loss DECIMAL(10,5),
    training_accuracy DECIMAL(5,2),
    samples_per_second DECIMAL(10,2),

    -- System metrics
    cpu_percent DECIMAL(5,2),
    memory_percent DECIMAL(5,2),
    network_io_bytes BIGINT
);

CREATE INDEX idx_job_metrics_job_timestamp ON job_metrics(job_id, timestamp DESC);

-- GPU topology
CREATE TABLE gpu_topology (
    id SERIAL PRIMARY KEY,
    node_id VARCHAR(255) REFERENCES gpu_nodes(node_id),
    gpu_index INTEGER NOT NULL,
    nvlink_peers INTEGER[] DEFAULT '{}',
    numa_node INTEGER,
    pcie_bus_id VARCHAR(50),
    p2p_bandwidth_matrix JSONB,
    UNIQUE(node_id, gpu_index)
);

-- Resource quotas
CREATE TABLE resource_quotas (
    id SERIAL PRIMARY KEY,
    entity_type VARCHAR(50) NOT NULL,  -- 'user', 'team', 'project'
    entity_id INTEGER NOT NULL,

    -- GPU quotas
    max_gpus_total INTEGER DEFAULT 8,
    max_gpus_per_job INTEGER DEFAULT 8,
    max_concurrent_jobs INTEGER DEFAULT 5,

    -- Workload-specific
    max_training_gpus INTEGER,
    max_inference_gpus INTEGER,

    -- Time-based
    max_gpu_hours_per_day INTEGER,
    max_gpu_hours_per_month INTEGER,

    -- Priority
    high_priority_quota INTEGER DEFAULT 0,

    UNIQUE(entity_type, entity_id)
);

-- Scheduler backends configuration
CREATE TABLE scheduler_backends (
    id SERIAL PRIMARY KEY,
    backend_type VARCHAR(50) UNIQUE NOT NULL,  -- 'native', 'slurm', 'kubernetes'
    enabled BOOLEAN DEFAULT false,
    config_json JSONB,
    priority INTEGER DEFAULT 0
);
```

### Modified Tables

```sql
-- Add new fields to jobs table
ALTER TABLE jobs ADD COLUMN workload_type VARCHAR(50) DEFAULT 'training';
ALTER TABLE jobs ADD COLUMN workload_subtype VARCHAR(50);
ALTER TABLE jobs ADD COLUMN parent_job_id VARCHAR(255);
ALTER TABLE jobs ADD COLUMN external_job_id VARCHAR(255);  -- Slurm/K8s job ID
ALTER TABLE jobs ADD COLUMN scheduler_backend VARCHAR(50) DEFAULT 'native';
ALTER TABLE jobs ADD COLUMN checkpoint_enabled BOOLEAN DEFAULT false;
ALTER TABLE jobs ADD COLUMN checkpoint_interval INTEGER DEFAULT 3600;

-- Add indexes for better query performance
CREATE INDEX idx_jobs_workload_type ON jobs(workload_type);
CREATE INDEX idx_jobs_status_priority ON jobs(status, priority DESC);
CREATE INDEX idx_jobs_user_status ON jobs(user_id, status);
```

---

## API Extensions

### New Endpoints

```python
# RLHF Jobs
POST   /jobs/rlhf              # Submit RLHF job
GET    /jobs/rlhf/{id}         # Get RLHF job status
DELETE /jobs/rlhf/{id}         # Cancel RLHF job

# Inference Services
POST   /inference/services     # Create inference service
GET    /inference/services     # List services
GET    /inference/services/{id} # Get service details
PUT    /inference/services/{id} # Update service config
DELETE /inference/services/{id} # Delete service
POST   /inference/services/{id}/scale  # Manual scale
GET    /inference/services/{id}/metrics # Get service metrics

# Pipelines (DAG)
POST   /pipelines              # Create pipeline
GET    /pipelines              # List pipelines
GET    /pipelines/{id}         # Get pipeline status
DELETE /pipelines/{id}         # Cancel pipeline
POST   /pipelines/{id}/retry   # Retry failed stage

# Checkpoints
GET    /jobs/{id}/checkpoints  # List checkpoints for job
POST   /jobs/{id}/checkpoint   # Trigger manual checkpoint
POST   /jobs/{id}/restore      # Restore from checkpoint

# Monitoring
GET    /jobs/{id}/metrics      # Get job metrics history
WS     /jobs/{id}/logs         # Stream job logs (WebSocket)
GET    /jobs/{id}/gpu-usage    # Real-time GPU usage

# Scheduler Configuration
GET    /scheduler/config       # Get current scheduler config
PUT    /scheduler/config       # Update scheduler config
GET    /scheduler/backends     # List available backends
POST   /scheduler/backends/{type}/enable  # Enable backend

# Resource Quotas
GET    /quotas/{entity_type}/{entity_id}  # Get quotas
PUT    /quotas/{entity_type}/{entity_id}  # Update quotas
GET    /quotas/{entity_type}/{entity_id}/usage  # Get current usage
```

### Updated Endpoints

```python
# Enhanced job submission
POST   /jobs
Request:
{
  "name": "Training Job",
  "workload_type": "training",  # NEW
  "workload_subtype": "distributed",  # NEW
  "gpu_count": 8,
  "docker_image": "pytorch/pytorch:2.1",
  "command": "torchrun train.py",
  "priority": 5,
  "checkpoint_enabled": true,  # NEW
  "checkpoint_interval": 3600,  # NEW
  "config": {  # NEW: workload-specific config
    "distributed": true,
    "nodes": 2,
    "gpus_per_node": 4,
    "framework": "pytorch"
  }
}

# Enhanced job listing with filters
GET    /jobs?workload_type=training&status=running&user_id=1

# Job metrics
GET    /jobs/{id}
Response:
{
  "id": 1,
  "job_id": "job-001",
  "name": "Training Job",
  "workload_type": "training",  # NEW
  "status": "running",
  "gpu_count": 8,
  "current_metrics": {  # NEW
    "gpu_utilization_avg": 95.5,
    "samples_per_second": 1250,
    "training_loss": 0.342
  },
  "checkpoints": 3,  # NEW
  "last_checkpoint": "2025-10-16T10:30:00Z"  # NEW
}
```

---

## Summary

### Critical Extensions Needed

1. **Workload Type System** - Classify and configure jobs based on workload
2. **Gang Scheduling** - Atomic multi-GPU allocation for distributed training
3. **Fair-Share Scheduler** - Equitable resource distribution
4. **Multi-Model Jobs** - Support RLHF with 4-model orchestration
5. **Inference Services** - Model serving with autoscaling
6. **Checkpoint System** - Automatic failure recovery
7. **Pipeline Orchestration** - DAG-based workflows
8. **Enhanced Monitoring** - Per-job metrics and real-time logs
9. **GPU Topology Awareness** - NVLINK-optimized allocation
10. **Scheduler Backends** - Pluggable Slurm/Kubernetes support

### Expected Impact

**Before Extensions:**
- Support: Basic training jobs only
- Scheduling: Simple FIFO
- Utilization: 40-50% (poor efficiency)
- Workloads: Single-model training

**After Extensions:**
- Support: Training, RLHF, DPO, inference, batch
- Scheduling: Fair-share, gang, SLA-aware
- Utilization: 75-85% (excellent efficiency)
- Workloads: All ML lifecycle stages

### Development Effort

- **Phase 1 (Core):** 4-6 weeks, 2 engineers
- **Phase 2 (Advanced):** 6-8 weeks, 3 engineers
- **Phase 3 (Enterprise):** 8-10 weeks, 3 engineers
- **Total:** 18-24 weeks, 2-3 engineers

**Total LOC Estimate:** +10,000 lines
- Backend: +6,000 lines (Python)
- Frontend: +3,000 lines (TypeScript)
- Config/Scripts: +1,000 lines

---

*Document Version: 1.0*
*Last Updated: 2025-10-16*
*Author: GPU Cluster Manager Team*
