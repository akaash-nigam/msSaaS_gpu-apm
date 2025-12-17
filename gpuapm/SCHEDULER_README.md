# Advanced Scheduling & Queue Management

## Overview
The GPU Cluster Manager now includes a sophisticated scheduler with job queuing, auto-allocation, priority-based scheduling, preemption support, and estimated wait times.

## Features Implemented

### 1. Job Queue System
- **Endpoint**: `POST /api/scheduler/queue/add`
- Pending runs can be added to a queue with GPU requirements
- Queue is automatically sorted by priority and wait time
- Get queue status: `GET /api/scheduler/queue`

### 2. Auto-Allocation
- **Endpoint**: `POST /api/scheduler/auto-allocate`
- Automatically assigns GPUs to queued runs when resources become available
- Tries to allocate from same node first (if preferred)
- Respects GPU type requirements

### 3. Priority-Based Scheduling
- Runs have priority levels 1-10 (10 = highest priority)
- Queue is sorted by priority, then by queued time
- Higher priority jobs are scheduled first
- Get next job to schedule: part of `/api/scheduler/status`

### 4. Preemption Support
- **Endpoint**: `POST /api/scheduler/preempt/{run_id}`
- High-priority jobs (priority >= 8) can preempt lower-priority running jobs
- Preempted jobs are saved and can be resumed later
- Resume preempted job: `POST /api/scheduler/resume/{run_id}`
- List preempted jobs: `GET /api/scheduler/preempted`

### 5. Estimated Wait Time
- **Endpoint**: `GET /api/scheduler/wait-time/{run_id}`
- Calculates estimated wait time for queued runs
- Based on:
  - Position in queue
  - Available GPUs
  - Estimated completion time of running jobs
  - Queue ahead

### 6. Smart Scheduler
- **Endpoint**: `POST /api/scheduler/schedule`
- Combines auto-allocation + preemption
- First tries auto-allocation for all queued runs
- Then considers preemption for high-priority jobs that can't be allocated

## API Endpoints

### Queue Management
```bash
# Add run to queue
POST /api/scheduler/queue/add?run_id=run-3&gpu_count=4&gpu_type=A100-80GB&prefer_same_node=true&preemptible=true

# Get queue status
GET /api/scheduler/queue

# Remove from queue
POST /api/scheduler/queue/remove/run-3

# Get scheduler status (includes queue, preempted runs, cluster stats)
GET /api/scheduler/status
```

### Scheduling
```bash
# Trigger auto-allocation
POST /api/scheduler/auto-allocate

# Trigger smart scheduler (auto-allocate + preemption)
POST /api/scheduler/schedule

# Get estimated wait time
GET /api/scheduler/wait-time/run-3
```

### Preemption
```bash
# Manually preempt a run
POST /api/scheduler/preempt/run-2?reason=Need%20resources%20urgently

# Resume preempted run
POST /api/scheduler/resume/run-2

# List all preempted runs
GET /api/scheduler/preempted
```

## Usage Example

### 1. Create runs
```bash
# Create a low-priority run
POST /api/runs
{
  "run_id": "low-priority-run",
  "name": "Background Training",
  "owner": "team-1",
  "workload_type": "training",
  "priority": 3
}

# Create a high-priority run
POST /api/runs
{
  "run_id": "urgent-run",
  "name": "Critical Experiment",
  "owner": "team-2",
  "workload_type": "training",
  "priority": 9
}
```

### 2. Add to queue
```bash
# Add low-priority run to queue
POST /api/scheduler/queue/add?run_id=low-priority-run&gpu_count=2&preemptible=true

# Add high-priority run to queue
POST /api/scheduler/queue/add?run_id=urgent-run&gpu_count=2&preemptible=false
```

### 3. Trigger scheduler
```bash
# Run smart scheduler (will preempt if needed)
POST /api/scheduler/schedule

# Response:
{
  "allocated": ["urgent-run"],
  "preempted": ["low-priority-run"],
  "still_queued": []
}
```

### 4. Check status
```bash
# Get scheduler status
GET /api/scheduler/status

# Response:
{
  "queue_length": 0,
  "queue": [],
  "preempted_runs": ["low-priority-run"],
  "cluster_stats": {...}
}
```

### 5. Resume preempted run
```bash
# When resources are available, resume
POST /api/scheduler/resume/low-priority-run
```

## Implementation Details

### QueuedRun Class
Represents a run in the queue with:
- GPU requirements (count, type, preferences)
- Queued timestamp
- Estimated wait time
- Preemptibility flag

### Scheduler Class
Main scheduler with methods:
- `add_to_queue()`: Add run to queue
- `try_auto_allocate()`: Auto-allocate resources
- `schedule_with_preemption()`: Smart scheduling
- `preempt_run()`: Preempt a running job
- `resume_preempted_run()`: Resume preempted job
- `_update_wait_time_estimates()`: Calculate wait times

### Priority Levels
- **1-3**: Low priority (background jobs, can be preempted)
- **4-7**: Normal priority (regular workloads)
- **8-10**: High priority (urgent jobs, can preempt others)

### Preemption Rules
1. Only high-priority jobs (>= 8) can trigger preemption
2. Only lower-priority runs can be preempted
3. Preempted runs are saved with their allocations
4. Runs can be marked as non-preemptible

## Testing

### Start the backend
```bash
cd /Users/aakashnigam/Desktop/GPUAPM/backend
source venv/bin/activate
python main.py
```

### Test with demo data
```bash
# Setup demo cluster
POST http://localhost:5001/api/demo/setup

# Create a pending run
POST http://localhost:5001/api/runs
{
  "run_id": "test-run",
  "name": "Test Job",
  "owner": "test-user",
  "priority": 5
}

# Add to queue
POST http://localhost:5001/api/scheduler/queue/add?run_id=test-run&gpu_count=2

# Trigger auto-allocate
POST http://localhost:5001/api/scheduler/auto-allocate

# Check scheduler status
GET http://localhost:5001/api/scheduler/status
```

## Integration with Frontend

The scheduler can be integrated into the existing HTML dashboard by:

1. **Queue View**: Show queued runs with position and estimated wait time
2. **Auto-Allocate Button**: Trigger manual auto-allocation
3. **Preemption Alerts**: Notify users when their runs are preempted
4. **Resume Button**: Allow resuming preempted runs
5. **Priority Indicator**: Visual priority badges on runs

## Next Steps

Potential enhancements:
1. **Historical Data**: Track job completion times for better wait estimates
2. **Resource Profiles**: Save common GPU requirement patterns
3. **Batch Scheduling**: Schedule multiple runs together
4. **Fairness Policies**: Prevent starvation of low-priority jobs
5. **Cost-Based Scheduling**: Factor in cost when choosing resources
6. **Automatic Checkpointing**: Auto-checkpoint before preemption
