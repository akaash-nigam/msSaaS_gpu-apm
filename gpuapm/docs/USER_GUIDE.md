# User Guide

Complete guide for using GPU Cluster Manager.

## Table of Contents

- [Getting Started](#getting-started)
- [Dashboard Overview](#dashboard-overview)
- [Managing Runs](#managing-runs)
- [Monitoring GPUs](#monitoring-gpus)
- [Cost Management](#cost-management)
- [Team Collaboration](#team-collaboration)
- [Templates](#templates)
- [Health & Diagnostics](#health--diagnostics)
- [Best Practices](#best-practices)

---

## Getting Started

### Accessing the Platform

1. Open your browser and navigate to the platform URL (e.g., `https://gpu-cluster.example.com`)
2. Log in with your credentials
3. You'll be taken to the Overview dashboard

### First-Time Setup

**For Administrators:**
1. Configure provider credentials (Settings > Auto-scaling & Providers)
2. Register initial nodes
3. Create organizations and teams
4. Add users and assign roles

**For Users:**
1. Review your team's resource quotas
2. Explore available GPU types
3. Create or import run templates
4. Submit your first training run

---

## Dashboard Overview

The Overview tab shows cluster-level metrics:

### Key Metrics Cards

**Nodes**
- Total nodes in cluster
- Healthy/offline count
- Click to view node details

**GPUs**
- Total GPUs available
- Allocated vs available
- Types and counts

**Runs**
- Active training runs
- Queued jobs
- Recently completed

**Utilization**
- Average GPU utilization
- Resource efficiency
- Trend indicators

### GPU Distribution

View GPU inventory by type:
- A100: 40 GPUs (20 available)
- H100: 16 GPUs (8 available)
- V100: 24 GPUs (12 available)

### Recent Activity

- Latest run submissions
- Completed jobs
- System alerts
- Cost updates

---

## Managing Runs

### Submitting a Run

#### Quick Submit

1. Navigate to **Runs** tab
2. Click **+ New Run** button
3. Fill in details:
   - **Name**: Descriptive name for your run
   - **Command**: Training command to execute
   - **GPU Type**: Select GPU model (A100, H100, etc.)
   - **Number of GPUs**: How many GPUs needed
   - **Priority**: 1-10 (higher = more important)

4. Click **Submit**

**Example:**
```
Name: BERT Fine-tuning on SQuAD
Command: python train.py --model bert-base --dataset squad
GPU Type: A100
Number of GPUs: 4
Priority: 5
```

#### Using Templates

1. Click **Use Template**
2. Select a template (e.g., "BERT Fine-tuning")
3. Fill in template variables:
   - MODEL_SIZE: bert-base
   - DATASET: squad
4. Review and submit

### Monitoring Runs

#### Run List View

The Runs tab shows all your runs:

**Status Indicators:**
- 🔵 **Pending**: Waiting in queue
- 🟢 **Running**: Currently executing
- ✅ **Completed**: Finished successfully
- 🔴 **Failed**: Terminated with errors
- ⏸️ **Stopped**: Manually stopped

**Run Information:**
- Name and ID
- GPU allocation
- Duration
- Cost
- Current metrics

#### Run Detail View

Click any run to see detailed information:

**Progress Section:**
- Current epoch / Total epochs
- Training metrics (loss, accuracy)
- Throughput (samples/sec)
- Estimated completion time

**GPU Metrics:**
- Per-GPU utilization
- Temperature
- Memory usage
- Power draw

**Training Charts:**
- Loss over time
- Learning rate schedule
- Custom metrics

**Resource Allocation:**
- Allocated GPUs (Node + GPU ID)
- CPU/RAM usage
- Network I/O

**Cost:**
- Current cost
- Cost per hour
- Projected total cost

### Managing Runs

**Start a Pending Run:**
- Runs start automatically when resources available
- Manual start: Click **Start** button

**Stop a Running Run:**
1. Click run to open details
2. Click **Stop** button
3. Confirm action

**View Logs:**
- Click **Logs** tab in run details
- Real-time log streaming
- Download logs button

---

## Monitoring GPUs

### Nodes Tab

View all cluster nodes:

**Node Cards Show:**
- Node name and hostname
- Provider (PrimeIntellect, AWS, etc.)
- Status (Healthy, Degraded, Offline)
- System metrics (CPU, RAM, Disk)
- GPU list with status

**Click Node for Details:**
- Full system metrics
- Historical charts
- Per-GPU metrics
- Current allocations
- Network stats

### Monitoring Tab (Operations > Monitoring)

Real-time cluster monitoring:

**Live Metrics:**
- GPU utilization (all GPUs)
- Temperature
- Memory usage
- Power draw

**Historical Charts:**
- GPU utilization over time
- Memory trends
- Temperature patterns
- Cost accumulation

**Alerts:**
- Critical: GPU overheating, hardware errors
- Warning: High utilization, idle resources
- Info: Run completed, queue updates

**Filter Options:**
- By GPU type
- By node
- By status
- Time range

---

## Cost Management

### Cost Analysis Tab (Operations > Cost Analysis)

Track and optimize GPU costs:

### Burn Rate

**Current Rates:**
- Per hour: $125.50
- Per day: $3,012.00
- Per month: $90,360.00

**Breakdown:**
- By provider
- By GPU type
- By team

### Provider Comparison

Compare GPU costs across providers:

| GPU Type | PrimeIntellect | AWS | GCP | Best Deal |
|----------|----------------|-----|-----|-----------|
| A100     | $1.50/hr       | $4.50 | $4.20 | PI (67% savings) |
| H100     | $3.00/hr       | $8.00 | $7.50 | PI (63% savings) |

### Idle Resource Detection

Identifies underutilized GPUs:

**Idle GPU List:**
- Node and GPU ID
- Current run
- Utilization (%)
- Idle duration
- Wasted cost

**Actions:**
- Stop idle runs
- Adjust allocation
- Set alerts

### Cost Recommendations

AI-generated optimization tips:

1. **Use Spot Instances**: Save 70% on AWS
2. **Stop Idle Resources**: 5 GPUs idle >2 hours
3. **Switch to PrimeIntellect**: Save 65% on A100s
4. **Right-size Allocations**: Job X using 2/8 GPUs
5. **Schedule Off-Peak**: Lower rates at night

---

## Team Collaboration

### User Management (Admin & Users)

#### For Admins

**Manage Organizations:**
- Create/edit organizations
- Set resource quotas
- View usage statistics

**Manage Teams:**
- Create teams within organizations
- Assign managers
- Set team quotas
- View team metrics

**Manage Users:**
- Add/remove users
- Assign to teams
- Set roles (Admin, Manager, Member)
- View user activity

#### For Managers

**Team Overview:**
- Team members list
- Resource usage
- Cost tracking
- Quota status

**Approve Requests:**
- Resource increase requests
- Priority boost requests
- High-cost allocations
- Extended runtime

**Set Policies:**
- Auto-approval rules
- Cost limits
- GPU type restrictions

#### For Members

**View Team Info:**
- Team members
- Available quotas
- Team runs
- Cost allocation

**Request Resources:**
- Submit approval request
- Provide justification
- Track request status

### Resource Quotas

**Typical Quotas:**
- Max GPUs: 16
- Max concurrent runs: 5
- Max GPU-hours/month: 1000
- Cost limit/month: $10,000

**Quota Usage:**
- Current: 8/16 GPUs
- Runs: 3/5
- Monthly hours: 450/1000
- Cost: $4,500/$10,000

---

## Templates

### Using Templates

1. Navigate to **Templates** tab
2. Browse available templates
3. Click template to view details
4. Click **Use Template**
5. Fill in variables
6. Submit run

### Creating Templates

1. Click **+ New Template**
2. Fill in template details:
   - Name and description
   - Base command
   - GPU requirements
   - Environment (Docker image, env vars)
   - Variables (name, type, default, required)

3. Save template

**Example Template:**
```json
{
  "name": "ResNet Training",
  "command": "python train_resnet.py --depth ${DEPTH} --dataset ${DATASET}",
  "gpu_type": "A100",
  "num_gpus": 2,
  "variables": [
    {"name": "DEPTH", "type": "int", "default": 50, "options": [18, 34, 50, 101]},
    {"name": "DATASET", "type": "string", "required": true}
  ]
}
```

### Sharing Templates

- **Team Templates**: Visible to team members
- **Organization Templates**: Available org-wide
- **Public Templates**: Available to all users

---

## Health & Diagnostics

### Running Health Checks

1. Navigate to **Operations > Diagnostics**
2. Click **Health Checks** sub-tab
3. Click **Run Health Check**
4. Select node and optionally GPU
5. View results:
   - Health score (0-100)
   - System status
   - GPU status
   - Issues and warnings
   - Recommendations

### Stress Testing

Test GPU performance and stability:

1. Click **Stress Tests** sub-tab
2. Click **Start Stress Test**
3. Configure test:
   - Node and GPU
   - Duration (seconds)
   - Workload type (compute/memory/mixed)
   - Intensity (0.0-1.0)

4. Monitor progress
5. View results:
   - Pass/fail status
   - Temperature metrics
   - Power consumption
   - Throughput
   - Errors detected

### Network Testing

Test inter-node connectivity:

1. Click **Network Tests** sub-tab
2. Select source and target nodes
3. Run test
4. View results:
   - Latency (ms)
   - Bandwidth (Mbps)
   - Packet loss (%)
   - Connectivity status

### Diagnostic Reports

Generate comprehensive reports:

1. Click **Diagnostic Reports** sub-tab
2. Click **Generate Report**
3. Select node/GPU
4. Download PDF report including:
   - Health summary
   - Critical issues
   - Warnings
   - Hardware info
   - Recommendations
   - Historical data

### Predictive Maintenance

View failure predictions:

1. Click **Predictive Maintenance** sub-tab
2. Review alerts:
   - Failure type (thermal, memory, etc.)
   - Probability (0-100%)
   - Time to failure estimate
   - Indicators
   - Recommended actions

---

## Best Practices

### Efficient Resource Usage

**1. Right-size GPU Allocations**
- Don't request more GPUs than needed
- Monitor utilization and adjust
- Use smaller GPU types when possible

**2. Set Appropriate Priorities**
- Use default (5) for most jobs
- Reserve high priorities (7-10) for urgent work
- Use low priorities (1-3) for batch jobs

**3. Monitor Costs**
- Check burn rate regularly
- Review idle resources weekly
- Use cost alerts

**4. Clean Up Completed Runs**
- Stop forgotten development sessions
- Archive old results
- Delete unnecessary checkpoints

### Effective Scheduling

**1. Use Run Templates**
- Standardize workflows
- Reduce configuration errors
- Share best practices

**2. Preemptible Jobs**
- Mark batch jobs as preemptible
- Use spot/preemptible instances
- Save up to 70% on costs

**3. Queue Management**
- Submit jobs ahead of time
- Bundle small experiments
- Use priority wisely

### Cost Optimization

**1. Choose the Right Provider**
- Compare prices before submitting
- Use PrimeIntellect for best rates
- Consider spot instances on AWS/GCP

**2. Off-Peak Scheduling**
- Schedule large jobs at night
- Take advantage of lower rates
- Set up automated scheduling

**3. Monitor Idle Resources**
- Check idle GPU reports daily
- Set up idle alerts
- Auto-stop after threshold

### Team Collaboration

**1. Use Teams and Quotas**
- Organize by project/group
- Set fair resource limits
- Track team costs

**2. Communication**
- Document runs clearly
- Share templates
- Coordinate large jobs

**3. Resource Planning**
- Request approval for large allocations
- Plan capacity needs
- Schedule shared resources

---

## Keyboard Shortcuts

- `Ctrl/Cmd + K`: Quick search
- `N`: New run
- `R`: Refresh data
- `D`: Toggle dark mode (if available)
- `Esc`: Close modals

---

## Getting Help

- **Documentation**: [docs/](.)
- **API Reference**: [API.md](API.md)
- **Issues**: Report bugs on GitHub
- **Support**: support@example.com

---

For technical details, see [Architecture Guide](ARCHITECTURE.md) and [API Documentation](API.md).
