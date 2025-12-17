# Route Migration Plan: Current App → Multi-Dashboard Architecture

## Current Routes Analysis

Your current app has these routes:
- a) `nodes/`
- b) `runs/` (likely jobs)
- c) `scheduler/`
- d) `templates/`
- e) `analytics/`
- f) `admin/`

## Where They Should Go

### Route Mapping Overview

| Current Route | New Location | Primary Dashboard | Also Visible In |
|---------------|--------------|-------------------|-----------------|
| `nodes/` | `/monitoring/nodes` | 📊 GPU-APM Dashboard | Admin Center (management) |
| `runs/` | `/training/jobs` | 🏋️ Training Portal | - |
| `scheduler/` | `/training/queue` | 🏋️ Training Portal | - |
| `templates/` | `/training/templates` | 🏋️ Training Portal | - |
| `analytics/` | **SPLIT** into multiple dashboards | All dashboards | - |
| `admin/` | `/admin` | ⚙️ Admin Center | - |

---

## Detailed Migration Plan

### 1. `nodes/` → Monitoring Dashboard + Admin Center

**Current:** `/nodes` - View GPU nodes and their status

**New Structure:**

#### A) `/monitoring/nodes` (Read-only monitoring)
**Purpose:** Real-time GPU monitoring and health
**Users:** Everyone (data scientists, engineers, admins)

```typescript
// app/monitoring/nodes/page.tsx
export default function MonitoringNodesPage() {
  return (
    <DashboardLayout currentDashboard="monitoring">
      <h1>GPU Nodes - Live Monitoring</h1>

      {/* Real-time view */}
      <section className="node-grid">
        <NodeCard node="gpu-node-1" mode="monitoring">
          - GPU 0-7: Utilization, temp, power
          - Status: Running
          - Current jobs: 2
          - [View Details]
        </NodeCard>
      </section>

      {/* Cluster-wide heatmap */}
      <section className="cluster-heatmap">
        <GPUUtilizationHeatmap />
      </section>
    </DashboardLayout>
  );
}
```

#### B) `/admin/nodes` (Management interface)
**Purpose:** Add, configure, remove nodes
**Users:** Admins only

```typescript
// app/admin/nodes/page.tsx
export default function AdminNodesPage() {
  return (
    <DashboardLayout currentDashboard="admin">
      <h1>GPU Nodes - Management</h1>

      <div className="actions">
        <button>+ Add Node</button>
        <button>Configure Node Pool</button>
      </div>

      {/* Management view */}
      <section className="node-management">
        <NodeCard node="gpu-node-1" mode="admin">
          - GPU 0-7: Configuration
          - Status: Running
          - [Edit Config] [Remove] [Restart]
        </NodeCard>
      </section>
    </DashboardLayout>
  );
}
```

**Migration Strategy:**
```typescript
// Redirect old route
// app/nodes/page.tsx
export default function NodesRedirect() {
  const { user } = useAuth();

  // Admins go to admin view, others to monitoring
  useEffect(() => {
    if (user?.can_access_admin) {
      router.push('/admin/nodes');
    } else {
      router.push('/monitoring/nodes');
    }
  }, [user]);

  return <div>Redirecting...</div>;
}
```

---

### 2. `runs/` → Training Portal

**Current:** `/runs` - View and manage training runs/jobs

**New Structure:** `/training/jobs`

```typescript
// app/training/jobs/page.tsx
export default function TrainingJobsPage() {
  return (
    <DashboardLayout currentDashboard="training">
      <h1>Training Jobs</h1>

      <div className="actions">
        <button>+ Submit New Job</button>
        <button>View Queue</button>
      </div>

      {/* Active jobs */}
      <section className="active-jobs">
        <JobCard job="resnet-training">
          - Status: Running
          - Epoch 45/100 (45%)
          - Loss: 0.234
          - GPUs: 8x A100
          - [View Logs] [Stop] [Checkpoint]
        </JobCard>
      </section>

      {/* Completed jobs */}
      <section className="job-history">
        <h2>Recent Jobs</h2>
        <JobTable />
      </section>
    </DashboardLayout>
  );
}
```

**Migration:**
```typescript
// Redirect old route
// app/runs/page.tsx
export default function RunsRedirect() {
  useEffect(() => {
    router.push('/training/jobs');
  }, []);

  return <div>Redirecting to Training Portal...</div>;
}
```

**URL Compatibility:**
```
Old: /runs/job-12345
New: /training/jobs/job-12345
```

---

### 3. `scheduler/` → Training Portal

**Current:** `/scheduler` - View job queue and scheduling status

**New Structure:** `/training/queue`

```typescript
// app/training/queue/page.tsx
export default function TrainingQueuePage() {
  return (
    <DashboardLayout currentDashboard="training">
      <h1>Job Queue & Scheduler</h1>

      {/* Queue visualization */}
      <section className="queue-status">
        <QueueVisualization>
          <QueueItem position={1} job="bert-finetuning" gpus={4} eta="Starting now" />
          <QueueItem position={2} job="vit-training" gpus={8} eta="~15 minutes" />
          <QueueItem position={3} job="resnet-101" gpus={4} eta="~45 minutes" />
        </QueueVisualization>
      </section>

      {/* Scheduler stats */}
      <section className="scheduler-stats">
        <StatCard title="Queue Length" value={12} />
        <StatCard title="Avg Wait Time" value="8.5 min" />
        <StatCard title="Throughput" value="45 jobs/day" />
      </section>

      {/* Running jobs */}
      <section className="running-jobs">
        <h2>Currently Running</h2>
        <RunningJobsList />
      </section>
    </DashboardLayout>
  );
}
```

**Migration:**
```typescript
// Redirect old route
// app/scheduler/page.tsx
export default function SchedulerRedirect() {
  useEffect(() => {
    router.push('/training/queue');
  }, []);

  return <div>Redirecting to Training Queue...</div>;
}
```

---

### 4. `templates/` → Training Portal

**Current:** `/templates` - Browse and use job templates

**New Structure:** `/training/templates`

```typescript
// app/training/templates/page.tsx
export default function TrainingTemplatesPage() {
  return (
    <DashboardLayout currentDashboard="training">
      <h1>Job Templates</h1>

      <div className="actions">
        <button>+ Create Template</button>
        <input placeholder="Search templates..." />
      </div>

      {/* Template categories */}
      <section className="template-categories">
        <TabGroup>
          <Tab name="All" />
          <Tab name="Training" />
          <Tab name="Fine-tuning" />
          <Tab name="Custom" />
        </TabGroup>
      </section>

      {/* Template grid */}
      <section className="template-grid">
        <TemplateCard template="pytorch-distributed">
          <h3>PyTorch Distributed Training</h3>
          <p>Multi-GPU distributed training template</p>
          <div className="meta">
            <span>4-8 GPUs</span>
            <span>Used 145 times</span>
            <span>97% success rate</span>
          </div>
          <button>Use Template</button>
        </TemplateCard>
      </section>
    </DashboardLayout>
  );
}
```

**Migration:**
```typescript
// Redirect old route
// app/templates/page.tsx
export default function TemplatesRedirect() {
  useEffect(() => {
    router.push('/training/templates');
  }, []);

  return <div>Redirecting to Training Templates...</div>;
}
```

---

### 5. `analytics/` → SPLIT Across All Dashboards

**Current:** `/analytics` - One page with all analytics

**Problem:** Different users need different analytics!

**Solution:** Split by dashboard with specialized views

#### A) `/monitoring/analytics` (GPU & Node Analytics)
**Focus:** Hardware performance, utilization, health

```typescript
// app/monitoring/analytics/page.tsx
export default function MonitoringAnalyticsPage() {
  return (
    <DashboardLayout currentDashboard="monitoring">
      <h1>GPU & Node Analytics</h1>

      {/* Cluster-wide metrics */}
      <section className="cluster-metrics">
        <MetricCard title="Avg GPU Utilization" value="78.5%" trend="+5%" />
        <MetricCard title="Total GPU Hours" value="12,450" />
        <MetricCard title="Idle GPU Time" value="8.2%" trend="-2%" />
        <MetricCard title="Power Consumption" value="145 kW" />
      </section>

      {/* Utilization over time */}
      <section className="utilization-trends">
        <h2>GPU Utilization - Last 30 Days</h2>
        <LineChart data={utilizationData} />
      </section>

      {/* Node performance */}
      <section className="node-performance">
        <h2>Node Performance Comparison</h2>
        <BarChart data={nodePerformanceData} />
      </section>
    </DashboardLayout>
  );
}
```

#### B) `/training/analytics` (Training Job Analytics)
**Focus:** Job success rates, training efficiency, experiment results

```typescript
// app/training/analytics/page.tsx
export default function TrainingAnalyticsPage() {
  return (
    <DashboardLayout currentDashboard="training">
      <h1>Training Analytics</h1>

      {/* Job metrics */}
      <section className="job-metrics">
        <MetricCard title="Jobs This Week" value="245" />
        <MetricCard title="Success Rate" value="97.2%" />
        <MetricCard title="Avg Queue Time" value="4.2 min" />
        <MetricCard title="Avg Job Duration" value="3.5 hrs" />
      </section>

      {/* Experiment comparison */}
      <section className="experiment-comparison">
        <h2>Top Experiments</h2>
        <ExperimentTable>
          <Row model="ResNet-101" accuracy="94.2%" gpus={8} duration="12.3h" />
          <Row model="ViT-Large" accuracy="93.8%" gpus={16} duration="8.7h" />
        </ExperimentTable>
      </section>

      {/* User activity */}
      <section className="user-activity">
        <h2>Most Active Users</h2>
        <UserActivityChart />
      </section>
    </DashboardLayout>
  );
}
```

#### C) `/inference/analytics` (Inference Service Analytics)
**Focus:** Latency, throughput, error rates, autoscaling events

```typescript
// app/inference/analytics/page.tsx
export default function InferenceAnalyticsPage() {
  return (
    <DashboardLayout currentDashboard="inference">
      <h1>Inference Analytics</h1>

      {/* Service metrics */}
      <section className="service-metrics">
        <MetricCard title="Total Requests" value="1.2M" />
        <MetricCard title="Avg P99 Latency" value="87ms" />
        <MetricCard title="Error Rate" value="0.02%" />
        <MetricCard title="Cost per 1K Requests" value="$0.12" />
      </section>

      {/* Latency distribution */}
      <section className="latency-analysis">
        <h2>Latency Distribution</h2>
        <HistogramChart data={latencyData} />
      </section>

      {/* Autoscaling events */}
      <section className="autoscaling-events">
        <h2>Autoscaling Activity</h2>
        <TimelineChart data={scalingEvents} />
      </section>
    </DashboardLayout>
  );
}
```

#### D) `/admin/analytics` (Platform-Wide Analytics)
**Focus:** Cost breakdown, user quotas, resource allocation

```typescript
// app/admin/analytics/page.tsx
export default function AdminAnalyticsPage() {
  return (
    <DashboardLayout currentDashboard="admin">
      <h1>Platform Analytics</h1>

      {/* Cost breakdown */}
      <section className="cost-analytics">
        <h2>Cost Breakdown</h2>
        <MetricCard title="Total Cost (MTD)" value="$13,680" />
        <MetricCard title="Cost per GPU-hour" value="$2.85" />

        <PieChart title="Cost by Workload">
          <Slice label="Training" value="$8,200" percent="60%" />
          <Slice label="Inference" value="$4,100" percent="30%" />
          <Slice label="RLHF" value="$1,380" percent="10%" />
        </PieChart>
      </section>

      {/* User/Team analytics */}
      <section className="user-analytics">
        <h2>Resource Usage by Team</h2>
        <BarChart data={teamUsageData} />
      </section>

      {/* Quota utilization */}
      <section className="quota-utilization">
        <h2>Quota Utilization</h2>
        <QuotaTable />
      </section>
    </DashboardLayout>
  );
}
```

**Migration Strategy:**
```typescript
// Redirect old route based on user role
// app/analytics/page.tsx
export default function AnalyticsRedirect() {
  const { user } = useAuth();

  useEffect(() => {
    if (user?.can_access_admin) {
      router.push('/admin/analytics');  // Admins see platform-wide
    } else if (user?.can_access_inference) {
      router.push('/inference/analytics');  // ML engineers see inference
    } else {
      router.push('/training/analytics');  // Default to training
    }
  }, [user]);

  return <div>Redirecting to analytics...</div>;
}
```

---

### 6. `admin/` → Admin Center (Keep as is)

**Current:** `/admin` - Admin dashboard

**New Structure:** `/admin` (same, but enhanced)

```typescript
// app/admin/page.tsx
export default function AdminCenterPage() {
  return (
    <DashboardLayout currentDashboard="admin">
      <h1>Admin Center</h1>

      {/* Quick stats */}
      <section className="admin-overview">
        <StatCard title="Total Users" value={142} />
        <StatCard title="Active Nodes" value={12} />
        <StatCard title="Total GPUs" value={96} />
        <StatCard title="MTD Cost" value="$13,680" />
      </section>

      {/* Quick actions */}
      <section className="quick-actions">
        <ActionCard title="User Management" href="/admin/users" />
        <ActionCard title="Node Management" href="/admin/nodes" />
        <ActionCard title="Quotas & Budgets" href="/admin/quotas" />
        <ActionCard title="Cost Analytics" href="/admin/analytics" />
        <ActionCard title="System Logs" href="/admin/logs" />
      </section>

      {/* Recent activity */}
      <section className="recent-activity">
        <h2>Recent Admin Activity</h2>
        <ActivityLog />
      </section>
    </DashboardLayout>
  );
}
```

**Sub-routes stay the same:**
- `/admin/users` → User management
- `/admin/teams` → Team management
- `/admin/quotas` → Quota management
- `/admin/nodes` → Node management (NEW)
- `/admin/analytics` → Platform analytics (NEW)

---

## Complete New Route Structure

```
GPU Cluster Platform
│
├── /login                          # Login page (shared)
├── /                               # Landing page / Portal selector
│
├── /monitoring                     # 📊 GPU-APM Dashboard
│   ├── /nodes                      # Real-time node monitoring
│   ├── /metrics                    # GPU metrics & heatmaps
│   ├── /alerts                     # Alert management
│   └── /analytics                  # GPU utilization analytics
│
├── /training                       # 🏋️ Training Portal
│   ├── /jobs                       # Job list & submission (was /runs)
│   ├── /jobs/[id]                  # Job detail page
│   ├── /queue                      # Queue & scheduler (was /scheduler)
│   ├── /templates                  # Job templates (was /templates)
│   ├── /experiments                # Experiment comparison
│   └── /analytics                  # Training job analytics
│
├── /inference                      # 🚀 Inference Portal (NEW)
│   ├── /services                   # Service list
│   ├── /services/[id]              # Service detail
│   ├── /deploy                     # Model deployment
│   ├── /monitoring                 # Latency monitoring
│   └── /analytics                  # Inference analytics
│
├── /rlhf                           # 🧪 RLHF Studio (NEW)
│   ├── /runs                       # RLHF runs
│   ├── /runs/[id]                  # Run detail
│   ├── /configure                  # Configure new RLHF run
│   ├── /responses                  # Response inspector
│   └── /checkpoints                # Checkpoint browser
│
└── /admin                          # ⚙️ Admin Center (enhanced)
    ├── /users                      # User management
    ├── /teams                      # Team management
    ├── /quotas                     # Quota management
    ├── /nodes                      # Node management (NEW)
    ├── /analytics                  # Platform analytics (moved)
    └── /logs                       # System logs
```

---

## Migration Checklist

### Phase 1: Add Redirects (Week 1)

```typescript
// Keep old routes working with redirects

// app/nodes/page.tsx
export default function NodesRedirect() {
  router.push('/monitoring/nodes');
}

// app/runs/page.tsx
export default function RunsRedirect() {
  router.push('/training/jobs');
}

// app/scheduler/page.tsx
export default function SchedulerRedirect() {
  router.push('/training/queue');
}

// app/templates/page.tsx
export default function TemplatesRedirect() {
  router.push('/training/templates');
}

// app/analytics/page.tsx
export default function AnalyticsRedirect() {
  const { user } = useAuth();
  if (user?.can_access_admin) {
    router.push('/admin/analytics');
  } else {
    router.push('/training/analytics');
  }
}
```

### Phase 2: Create New Routes (Week 2-3)

- [ ] Create `/monitoring` routes
- [ ] Move `/nodes` → `/monitoring/nodes`
- [ ] Move `/runs` → `/training/jobs`
- [ ] Move `/scheduler` → `/training/queue`
- [ ] Move `/templates` → `/training/templates`
- [ ] Split `/analytics` into 4 dashboard-specific versions

### Phase 3: Update Navigation (Week 3)

- [ ] Update all internal links
- [ ] Update navbar to new dashboard structure
- [ ] Add dashboard switcher component
- [ ] Test all redirects

### Phase 4: Update Backend API (Week 3-4)

```python
# Update API routes to match new structure

# Old: /api/runs
# New: /api/training/jobs
@app.get("/training/jobs")
def get_training_jobs(current_user = Depends(require_training_access)):
    return get_jobs_for_user(current_user.id)

# Old: /api/nodes
# New: /api/monitoring/nodes (read) + /api/admin/nodes (write)
@app.get("/monitoring/nodes")
def get_nodes_monitoring(current_user = Depends(require_monitoring_access)):
    return get_nodes_status()

@app.post("/admin/nodes")
def manage_nodes(node_data, current_user = Depends(require_admin_access)):
    return create_node(node_data)
```

### Phase 5: Deprecate Old Routes (Week 5)

- [ ] Add deprecation warnings to old routes
- [ ] Update documentation
- [ ] Notify users of new URLs
- [ ] Plan to remove old routes in 30 days

---

## Backward Compatibility

### URL Rewrite Rules (nginx/CDN)

```nginx
# Redirect old URLs to new structure
location /nodes {
    return 301 /monitoring/nodes;
}

location /runs {
    return 301 /training/jobs;
}

location /scheduler {
    return 301 /training/queue;
}

location /templates {
    return 301 /training/templates;
}

location /analytics {
    # Conditional redirect based on user role
    # (handled by frontend redirect)
    return 301 /training/analytics;
}
```

---

## Summary: Route Migration

| Old Route | New Primary Location | New Secondary Location |
|-----------|---------------------|------------------------|
| `/nodes` | `/monitoring/nodes` | `/admin/nodes` |
| `/runs` | `/training/jobs` | - |
| `/scheduler` | `/training/queue` | - |
| `/templates` | `/training/templates` | - |
| `/analytics` | Split into 4 dashboard-specific versions | - |
| `/admin` | `/admin` (enhanced) | - |

**Key Principles:**
1. **Monitoring** = Read-only observability
2. **Training Portal** = All training-related features
3. **Admin Center** = Management and configuration
4. **Analytics** = Specialized per dashboard

**User Impact:**
- Minimal - old URLs redirect automatically
- Better organization - features grouped logically
- Role-based views - users see what's relevant to them

---

*Document Version: 1.0*
*Last Updated: 2025-10-16*
*Author: GPU Cluster Manager Team*
