# API Documentation

Complete REST API reference for GPU Cluster Manager.

**Base URL**: `http://localhost:5001/api`

**Content-Type**: `application/json`

## Table of Contents

- [Cluster Management](#cluster-management)
- [Node Management](#node-management)
- [Run Management](#run-management)
- [Scheduler](#scheduler)
- [Health & Diagnostics](#health--diagnostics)
- [Cost Management](#cost-management)
- [Analytics](#analytics)
- [User Management](#user-management)
- [Auto-Scaling](#auto-scaling)
- [Templates](#templates)

---

## Cluster Management

### Get Cluster Statistics

Get aggregate statistics for the entire cluster.

**Endpoint**: `GET /cluster/stats`

**Response**:
```json
{
  "total_nodes": 10,
  "healthy_nodes": 9,
  "offline_nodes": 1,
  "total_gpus": 80,
  "available_gpus": 45,
  "allocated_gpus": 35,
  "avg_gpu_utilization": 67.5,
  "total_runs": 15,
  "running_runs": 8,
  "pending_runs": 3,
  "completed_runs": 4
}
```

---

## Node Management

### List All Nodes

Get a list of all registered nodes.

**Endpoint**: `GET /nodes`

**Response**:
```json
[
  {
    "node_id": "node_1",
    "hostname": "gpu-node-01.example.com",
    "provider": "primeintellect",
    "ip_address": "192.168.1.10",
    "status": "healthy",
    "gpus": [
      {
        "gpu_id": 0,
        "type": "A100",
        "memory_gb": 80,
        "status": "allocated",
        "allocated_to": "run_abc123",
        "utilization": 95.5,
        "temperature": 72.0,
        "power_draw": 320.5,
        "memory_used": 65.2
      }
    ],
    "system_metrics": {
      "cpu_utilization": 45.2,
      "ram_used_percent": 62.5,
      "disk_used_percent": 78.3,
      "network_rx_mbps": 125.5,
      "network_tx_mbps": 98.3
    }
  }
]
```

### Get Node Details

Get detailed information about a specific node.

**Endpoint**: `GET /nodes/:node_id`

**Parameters**:
- `node_id` (path): Node identifier

**Response**:
```json
{
  "node_id": "node_1",
  "hostname": "gpu-node-01.example.com",
  "provider": "primeintellect",
  "ip_address": "192.168.1.10",
  "status": "healthy",
  "location": "us-west-2",
  "instance_type": "p4d.24xlarge",
  "gpus": [...],
  "system_metrics": {...},
  "uptime_seconds": 3600,
  "last_heartbeat": "2024-01-15T10:30:00Z"
}
```

### Register Node

Register a new node with the cluster.

**Endpoint**: `POST /nodes`

**Request Body**:
```json
{
  "node_id": "node_5",
  "hostname": "gpu-node-05.example.com",
  "provider": "aws",
  "ip_address": "192.168.1.50",
  "gpus": [
    {
      "gpu_id": 0,
      "type": "A100",
      "memory_gb": 80
    }
  ]
}
```

**Response**:
```json
{
  "node_id": "node_5",
  "status": "registered",
  "message": "Node successfully registered"
}
```

---

## Run Management

### List All Runs

Get a list of all training runs.

**Endpoint**: `GET /runs`

**Query Parameters**:
- `status` (optional): Filter by status (pending, running, completed, failed)
- `user_id` (optional): Filter by user
- `team_id` (optional): Filter by team

**Response**:
```json
[
  {
    "run_id": "run_abc123",
    "name": "BERT Fine-tuning",
    "command": "python train.py --model bert-base",
    "status": "running",
    "priority": 5,
    "user_id": "user_456",
    "team_id": "team_789",
    "gpu_requirements": {
      "gpu_type": "A100",
      "num_gpus": 4,
      "min_memory_gb": 40
    },
    "allocated_gpus": [
      {
        "node_id": "node_1",
        "gpu_id": 0
      },
      {
        "node_id": "node_1",
        "gpu_id": 1
      }
    ],
    "metrics": {
      "current_epoch": 5,
      "total_epochs": 10,
      "loss": 0.234,
      "learning_rate": 0.0001,
      "throughput_samples_per_sec": 1250.5
    },
    "cost": 12.50,
    "created_at": "2024-01-15T10:00:00Z",
    "started_at": "2024-01-15T10:05:00Z",
    "completed_at": null
  }
]
```

### Get Run Details

Get detailed information about a specific run.

**Endpoint**: `GET /runs/:run_id`

**Parameters**:
- `run_id` (path): Run identifier

**Response**:
```json
{
  "run_id": "run_abc123",
  "name": "BERT Fine-tuning",
  "command": "python train.py --model bert-base",
  "status": "running",
  "priority": 5,
  "user_id": "user_456",
  "team_id": "team_789",
  "gpu_requirements": {...},
  "allocated_gpus": [...],
  "metrics": {...},
  "metrics_history": [
    {
      "timestamp": "2024-01-15T10:10:00Z",
      "epoch": 1,
      "loss": 0.845,
      "accuracy": 0.723
    }
  ],
  "cost": 12.50,
  "estimated_completion": "2024-01-15T12:00:00Z"
}
```

### Submit Run

Submit a new training run.

**Endpoint**: `POST /runs`

**Request Body**:
```json
{
  "name": "GPT-3 Training",
  "command": "python train_gpt.py --size 175B",
  "gpu_type": "H100",
  "num_gpus": 8,
  "priority": 7,
  "user_id": "user_456",
  "team_id": "team_789",
  "environment": {
    "image": "pytorch/pytorch:2.0",
    "env_vars": {
      "WANDB_API_KEY": "xxx"
    }
  },
  "preemptible": false
}
```

**Response**:
```json
{
  "run_id": "run_xyz789",
  "status": "pending",
  "position_in_queue": 3,
  "estimated_start_time": "2024-01-15T11:00:00Z"
}
```

### Start Run

Start a pending run manually.

**Endpoint**: `POST /runs/:run_id/start`

**Response**:
```json
{
  "run_id": "run_xyz789",
  "status": "running",
  "allocated_gpus": [...]
}
```

### Stop Run

Stop a running run.

**Endpoint**: `POST /runs/:run_id/stop`

**Request Body** (optional):
```json
{
  "reason": "User requested stop"
}
```

**Response**:
```json
{
  "run_id": "run_xyz789",
  "status": "stopped",
  "duration_seconds": 3600,
  "cost": 15.75
}
```

### Update Run Metrics

Update training metrics for a running job.

**Endpoint**: `POST /runs/:run_id/metrics`

**Request Body**:
```json
{
  "epoch": 10,
  "loss": 0.123,
  "accuracy": 0.945,
  "learning_rate": 0.00001,
  "throughput_samples_per_sec": 1500.0,
  "custom_metrics": {
    "perplexity": 12.5,
    "bleu_score": 0.75
  }
}
```

**Response**:
```json
{
  "success": true,
  "message": "Metrics updated"
}
```

---

## Scheduler

### Get Queue Status

Get the current scheduler queue.

**Endpoint**: `GET /scheduler/queue`

**Response**:
```json
{
  "queue": [
    {
      "position": 1,
      "run_id": "run_def456",
      "name": "ResNet Training",
      "priority": 8,
      "gpu_requirements": {
        "gpu_type": "A100",
        "num_gpus": 4
      },
      "wait_time_seconds": 300,
      "estimated_start_time": "2024-01-15T11:15:00Z"
    }
  ],
  "total_queued": 5
}
```

### Add to Queue

Add a run to the scheduler queue.

**Endpoint**: `POST /scheduler/add`

**Request Body**:
```json
{
  "run_id": "run_ghi789",
  "priority": 6
}
```

**Response**:
```json
{
  "success": true,
  "position": 4,
  "estimated_wait_time_seconds": 1200
}
```

### Change Priority

Change the priority of a queued run.

**Endpoint**: `POST /scheduler/prioritize`

**Request Body**:
```json
{
  "run_id": "run_def456",
  "new_priority": 9,
  "reason": "Deadline approaching"
}
```

**Response**:
```json
{
  "success": true,
  "old_priority": 8,
  "new_priority": 9,
  "new_position": 1
}
```

### Get Preempted Runs

Get list of preempted runs.

**Endpoint**: `GET /scheduler/preempted`

**Response**:
```json
[
  {
    "run_id": "run_jkl012",
    "name": "Training Job",
    "preempted_at": "2024-01-15T10:45:00Z",
    "preempted_by": "run_mno345",
    "reason": "Higher priority job",
    "can_resume": true
  }
]
```

---

## Health & Diagnostics

### Run Health Check

Execute a health check on a node or GPU.

**Endpoint**: `POST /health/check`

**Request Body**:
```json
{
  "node_id": "node_1",
  "gpu_id": 0
}
```

**Response**:
```json
{
  "check_id": "health_abc123",
  "node_id": "node_1",
  "gpu_id": 0,
  "status": "healthy",
  "health_score": 95.5,
  "cpu_status": "healthy",
  "memory_status": "healthy",
  "disk_status": "healthy",
  "network_status": "healthy",
  "gpu_status": "healthy",
  "gpu_temperature": 68.5,
  "gpu_utilization": 85.0,
  "issues": [],
  "warnings": [
    "GPU temperature slightly elevated"
  ],
  "timestamp": "2024-01-15T11:00:00Z"
}
```

### Start Stress Test

Start a GPU stress test.

**Endpoint**: `POST /stress/start`

**Request Body**:
```json
{
  "node_id": "node_1",
  "gpu_id": 0,
  "duration_seconds": 300,
  "workload_type": "compute",
  "intensity": 1.0
}
```

**Response**:
```json
{
  "test_id": "stress_xyz789",
  "status": "running",
  "progress": 0.0,
  "estimated_completion": "2024-01-15T11:05:00Z"
}
```

### Get Stress Test Status

Get the status of a running stress test.

**Endpoint**: `GET /stress/:test_id`

**Response**:
```json
{
  "test_id": "stress_xyz789",
  "status": "completed",
  "passed": true,
  "max_temperature": 82.5,
  "avg_temperature": 75.3,
  "max_power_draw": 350.0,
  "avg_power_draw": 320.5,
  "compute_throughput_gflops": 19500.0,
  "memory_bandwidth_gbps": 1555.0,
  "memory_errors": 0,
  "throttling_events": 0,
  "issues": []
}
```

### Run Network Test

Test network connectivity between nodes.

**Endpoint**: `POST /network/test`

**Request Body**:
```json
{
  "source_node_id": "node_1",
  "target_node_id": "node_2"
}
```

**Response**:
```json
{
  "test_id": "net_test_123",
  "source_node_id": "node_1",
  "target_node_id": "node_2",
  "reachable": true,
  "latency_ms": 0.5,
  "packet_loss_percent": 0.0,
  "bandwidth_mbps": 9850.0
}
```

### Generate Diagnostic Report

Generate a comprehensive diagnostic report.

**Endpoint**: `POST /diagnostic/report`

**Request Body**:
```json
{
  "node_id": "node_1",
  "gpu_id": 0
}
```

**Response**:
```json
{
  "report_id": "report_abc123",
  "node_id": "node_1",
  "gpu_id": 0,
  "overall_status": "healthy",
  "health_score": 92.0,
  "critical_issues": [],
  "warnings": [
    {
      "category": "thermal",
      "description": "GPU running warm under load"
    }
  ],
  "recommendations": [
    "Consider improving cooling"
  ],
  "hardware_info": {
    "gpu_model": "NVIDIA A100-SXM4-80GB",
    "driver_version": "525.105.17",
    "cuda_version": "12.0"
  },
  "created_at": "2024-01-15T11:00:00Z"
}
```

### Get Predictive Maintenance Alerts

Get predictive maintenance alerts.

**Endpoint**: `GET /health/maintenance-alerts`

**Response**:
```json
[
  {
    "alert_id": "maint_alert_456",
    "node_id": "node_3",
    "gpu_id": 1,
    "failure_type": "thermal",
    "failure_probability": 0.75,
    "estimated_time_to_failure_hours": 48.0,
    "indicators": [
      {
        "metric": "temperature",
        "current_value": 85.0,
        "threshold": 80.0,
        "trend": "increasing"
      }
    ],
    "recommended_actions": [
      "Schedule maintenance window",
      "Check cooling system"
    ],
    "urgency": "high"
  }
]
```

---

## Cost Management

### Get Burn Rate

Get current cost burn rate.

**Endpoint**: `GET /cost/burn-rate`

**Response**:
```json
{
  "hourly_rate": 125.50,
  "daily_rate": 3012.00,
  "monthly_rate": 90360.00,
  "total_cost_today": 2450.75,
  "total_cost_this_month": 45678.90,
  "by_provider": {
    "primeintellect": {
      "hourly": 45.00,
      "daily": 1080.00
    },
    "aws": {
      "hourly": 80.50,
      "daily": 1932.00
    }
  }
}
```

### Get Provider Comparison

Compare costs across providers.

**Endpoint**: `GET /cost/comparison`

**Response**:
```json
{
  "gpu_types": [
    {
      "gpu_type": "A100",
      "providers": [
        {
          "provider": "primeintellect",
          "price_per_hour": 1.50,
          "availability": "high"
        },
        {
          "provider": "aws",
          "price_per_hour": 4.50,
          "availability": "medium"
        },
        {
          "provider": "gcp",
          "price_per_hour": 4.20,
          "availability": "high"
        }
      ],
      "best_price": {
        "provider": "primeintellect",
        "price": 1.50,
        "savings_percent": 66.7
      }
    }
  ]
}
```

### Detect Idle Resources

Find idle/underutilized GPUs.

**Endpoint**: `GET /cost/waste`

**Response**:
```json
{
  "total_waste_per_hour": 45.00,
  "total_waste_per_day": 1080.00,
  "idle_gpus": [
    {
      "node_id": "node_4",
      "gpu_id": 2,
      "gpu_type": "A100",
      "allocated_to": "run_stu901",
      "utilization": 5.0,
      "idle_duration_minutes": 120,
      "cost_per_hour": 2.50,
      "wasted_cost": 5.00
    }
  ]
}
```

### Get Cost Recommendations

Get cost optimization recommendations.

**Endpoint**: `GET /cost/recommendations`

**Response**:
```json
[
  {
    "type": "spot_instances",
    "title": "Use Spot Instances",
    "description": "Save 70% by using spot instances for preemptible workloads",
    "potential_savings_per_month": 25000.00,
    "impact": "high",
    "action": "Enable spot instance usage in auto-scaling policy"
  },
  {
    "type": "idle_cleanup",
    "title": "Stop Idle Resources",
    "description": "5 GPUs have been idle for >2 hours",
    "potential_savings_per_month": 3600.00,
    "impact": "medium",
    "action": "Review and stop runs: run_abc, run_def"
  }
]
```

---

## Analytics

### Get Efficiency Metrics

Get cluster efficiency metrics.

**Endpoint**: `GET /analytics/efficiency`

**Query Parameters**:
- `start_date` (optional): Start date (ISO 8601)
- `end_date` (optional): End date (ISO 8601)

**Response**:
```json
{
  "overall_efficiency": 78.5,
  "gpu_utilization_avg": 67.3,
  "gpu_idle_time_percent": 15.2,
  "queue_wait_time_avg_minutes": 25.5,
  "successful_run_rate": 0.92,
  "cost_per_gpu_hour": 2.35,
  "by_gpu_type": {
    "A100": {
      "utilization": 85.0,
      "efficiency_score": 88.5
    },
    "V100": {
      "utilization": 55.0,
      "efficiency_score": 62.0
    }
  },
  "period": {
    "start": "2024-01-01T00:00:00Z",
    "end": "2024-01-15T00:00:00Z"
  }
}
```

### Get Utilization Trends

Get GPU utilization trends over time.

**Endpoint**: `GET /analytics/utilization-trends`

**Query Parameters**:
- `gpu_type` (optional): Filter by GPU type
- `period` (optional): hourly, daily, weekly (default: daily)

**Response**:
```json
{
  "period": "daily",
  "data_points": [
    {
      "timestamp": "2024-01-14T00:00:00Z",
      "avg_utilization": 72.5,
      "peak_utilization": 95.0,
      "idle_time_percent": 12.5
    },
    {
      "timestamp": "2024-01-15T00:00:00Z",
      "avg_utilization": 78.3,
      "peak_utilization": 98.0,
      "idle_time_percent": 8.2
    }
  ]
}
```

---

## User Management

### Login

Authenticate a user.

**Endpoint**: `POST /users/login`

**Request Body**:
```json
{
  "username": "john.doe",
  "password": "secure_password"
}
```

**Response**:
```json
{
  "user_id": "user_456",
  "username": "john.doe",
  "role": "manager",
  "team_id": "team_789",
  "organization_id": "org_123",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### Get Current User

Get current authenticated user information.

**Endpoint**: `GET /users/me`

**Headers**:
- `Authorization: Bearer <token>`

**Response**:
```json
{
  "user_id": "user_456",
  "username": "john.doe",
  "email": "john@example.com",
  "role": "manager",
  "team": {
    "team_id": "team_789",
    "name": "ML Team"
  },
  "organization": {
    "organization_id": "org_123",
    "name": "Acme Corp"
  },
  "quotas": {
    "max_gpus": 16,
    "max_concurrent_runs": 5
  }
}
```

---

## Auto-Scaling

### Get Scaling Status

Get current auto-scaling status.

**Endpoint**: `GET /autoscale/status`

**Response**:
```json
{
  "enabled": true,
  "current_capacity": 80,
  "target_capacity": 80,
  "min_capacity": 40,
  "max_capacity": 200,
  "scaling_status": "stable",
  "last_scale_event": {
    "timestamp": "2024-01-15T09:00:00Z",
    "action": "scale_up",
    "added_nodes": 5,
    "reason": "queue_depth_threshold"
  }
}
```

### Trigger Manual Scaling

Manually trigger cluster scaling.

**Endpoint**: `POST /autoscale/scale`

**Request Body**:
```json
{
  "action": "scale_up",
  "count": 10,
  "gpu_type": "A100",
  "provider": "primeintellect"
}
```

**Response**:
```json
{
  "success": true,
  "scaling_job_id": "scale_job_789",
  "estimated_completion": "2024-01-15T11:10:00Z"
}
```

---

## Templates

### List Templates

Get all run templates.

**Endpoint**: `GET /templates`

**Response**:
```json
[
  {
    "template_id": "template_abc123",
    "name": "Standard BERT Training",
    "description": "Fine-tune BERT models",
    "command": "python train.py --model ${MODEL_SIZE}",
    "gpu_requirements": {
      "gpu_type": "A100",
      "num_gpus": 4
    },
    "environment": {
      "image": "pytorch/pytorch:2.0"
    },
    "variables": [
      {
        "name": "MODEL_SIZE",
        "type": "string",
        "default": "bert-base"
      }
    ]
  }
]
```

### Create Template

Create a new run template.

**Endpoint**: `POST /templates`

**Request Body**:
```json
{
  "name": "GPT Training",
  "description": "Train GPT models",
  "command": "python train_gpt.py --size ${SIZE}",
  "gpu_requirements": {
    "gpu_type": "H100",
    "num_gpus": 8
  },
  "variables": [
    {
      "name": "SIZE",
      "type": "string",
      "required": true
    }
  ]
}
```

**Response**:
```json
{
  "template_id": "template_xyz789",
  "name": "GPT Training",
  "created_at": "2024-01-15T11:00:00Z"
}
```

---

## Error Responses

All endpoints may return the following error responses:

### 400 Bad Request
```json
{
  "error": "Bad Request",
  "message": "Invalid request parameters",
  "details": {
    "field": "gpu_type",
    "issue": "Unknown GPU type"
  }
}
```

### 401 Unauthorized
```json
{
  "error": "Unauthorized",
  "message": "Authentication required"
}
```

### 403 Forbidden
```json
{
  "error": "Forbidden",
  "message": "Insufficient permissions"
}
```

### 404 Not Found
```json
{
  "error": "Not Found",
  "message": "Resource not found",
  "resource_type": "run",
  "resource_id": "run_invalid"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal Server Error",
  "message": "An unexpected error occurred",
  "request_id": "req_abc123"
}
```

---

## Rate Limiting

API endpoints are rate limited:

- **Default**: 100 requests per minute per IP
- **Authenticated**: 1000 requests per minute per user
- **Monitoring endpoints**: 300 requests per minute (higher due to polling)

Rate limit headers:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 950
X-RateLimit-Reset: 1642248000
```

---

## Pagination

List endpoints support pagination:

**Query Parameters**:
- `page` (default: 1): Page number
- `per_page` (default: 50, max: 100): Items per page

**Response Headers**:
```
X-Total-Count: 250
X-Page: 1
X-Per-Page: 50
Link: </api/runs?page=2>; rel="next"
```

---

## Webhooks

Configure webhooks for event notifications:

**Endpoint**: `POST /webhooks`

**Request Body**:
```json
{
  "url": "https://your-app.com/webhook",
  "events": ["run.started", "run.completed", "run.failed", "alert.created"]
}
```

**Webhook Payload Example**:
```json
{
  "event": "run.completed",
  "timestamp": "2024-01-15T11:00:00Z",
  "data": {
    "run_id": "run_abc123",
    "status": "completed",
    "duration_seconds": 3600,
    "cost": 15.00
  }
}
```

---

For more information, see the [Architecture Guide](ARCHITECTURE.md) and [User Guide](USER_GUIDE.md).
