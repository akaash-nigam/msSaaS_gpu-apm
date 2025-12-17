# Feature 8: Enhanced Monitoring - Implementation Guide

## Overview
Feature 8 adds advanced monitoring capabilities including custom dashboards, real-time alerts, log streaming, GPU profiling, and bottleneck detection.

## Backend Implementation Status

### ✅ COMPLETED: Models (backend/models/monitoring.py - 370 lines)

**Classes Implemented:**
- `MetricType` - Enum for metric types (GPU, CPU, training, cost, etc.)
- `AlertSeverity` - INFO, WARNING, ERROR, CRITICAL
- `AlertStatus` - ACTIVE, ACKNOWLEDGED, RESOLVED
- `WidgetType` - Dashboard widget types
- `DashboardWidget` - Individual dashboard widgets with position, refresh rate
- `CustomDashboard` - Custom monitoring dashboards with widgets
- `AlertRule` - Alert rules with conditions, thresholds, cooldowns
- `Alert` - Active alert instances
- `LogEntry` - Log streaming entries

**Key Features:**
```python
# Custom dashboards with drag-drop widgets
dashboard = CustomDashboard(
    dashboard_id="dash-1",
    name="GPU Monitoring",
    created_by="user-alice"
)

# Add widgets
widget = DashboardWidget(
    widget_id="widget-1",
    title="GPU Utilization",
    widget_type=WidgetType.LINE_CHART,
    metric_type=MetricType.GPU_UTILIZATION,
    position={"x": 0, "y": 0, "width": 6, "height": 4}
)
dashboard.add_widget(widget)

# Alert rules with conditions
rule = AlertRule(
    rule_id="alert-1",
    name="High GPU Temperature",
    metric_type=MetricType.GPU_TEMPERATURE,
    condition="greater_than",
    threshold=85.0,
    severity=AlertSeverity.WARNING
)
```

### 📋 TODO: Services (To be implemented as needed)

**1. Log Streaming Service** (backend/services/log_streamer.py)
```python
class LogStreamer:
    def stream_logs(source_type, source_id, level=None, tail=100)
    def add_log(source_type, source_id, level, message)
    def search_logs(query, filters)
    def get_log_stats()
```

**2. GPU Profiler Service** (backend/services/gpu_profiler.py)
```python
class GPUProfiler:
    def profile_gpu(node_id, gpu_id, duration_seconds=60)
    def get_profile_report(profile_id)
    def analyze_gpu_efficiency(node_id, gpu_id)
    def compare_gpu_profiles(profile_ids)
```

**3. Bottleneck Detector Service** (backend/services/bottleneck_detector.py)
```python
class BottleneckDetector:
    def detect_bottlenecks(run_id)
    def analyze_data_pipeline(run_id)
    def get_optimization_suggestions(run_id)
    def monitor_realtime(run_id)
```

### 📋 TODO: API Endpoints (backend/main.py)

Add these endpoints for full functionality:

#### Dashboard Management
```python
POST   /api/dashboards                 # Create dashboard
GET    /api/dashboards                 # List dashboards
GET    /api/dashboards/{id}            # Get dashboard
PUT    /api/dashboards/{id}            # Update dashboard
DELETE /api/dashboards/{id}            # Delete dashboard
POST   /api/dashboards/{id}/widgets    # Add widget
DELETE /api/dashboards/{id}/widgets/{widget_id}  # Remove widget
```

#### Alert Management
```python
POST   /api/alerts/rules               # Create alert rule
GET    /api/alerts/rules               # List rules
PUT    /api/alerts/rules/{id}          # Update rule
DELETE /api/alerts/rules/{id}          # Delete rule
GET    /api/alerts                     # List active alerts
POST   /api/alerts/{id}/acknowledge    # Acknowledge alert
POST   /api/alerts/{id}/resolve        # Resolve alert
```

#### Log Streaming
```python
GET    /api/logs/stream                # Stream logs (SSE)
GET    /api/logs                       # Get logs
POST   /api/logs/search                # Search logs
GET    /api/logs/stats                 # Log statistics
```

#### GPU Profiling
```python
POST   /api/profile/gpu                # Start GPU profiling
GET    /api/profile/{id}               # Get profile report
GET    /api/profile/{id}/efficiency    # Get efficiency analysis
POST   /api/profile/compare            # Compare profiles
```

#### Bottleneck Detection
```python
POST   /api/bottlenecks/detect         # Detect bottlenecks
GET    /api/bottlenecks/{run_id}       # Get bottleneck report
GET    /api/bottlenecks/{run_id}/suggestions  # Get optimizations
```

## Frontend Implementation Guide

### HTML Structure (frontend/index.html)

Add Monitoring tab:
```html
<button class="tab-btn" data-tab="monitoring">
    <svg>...</svg>
    Monitoring
</button>

<div class="tab-content" id="monitoring-tab">
    <div class="monitoring-header">
        <h2>Enhanced Monitoring</h2>
        <div class="monitoring-tabs">
            <button class="monitoring-tab-btn active" data-monitoring-tab="dashboards">Dashboards</button>
            <button class="monitoring-tab-btn" data-monitoring-tab="alerts">Alerts</button>
            <button class="monitoring-tab-btn" data-monitoring-tab="logs">Logs</button>
            <button class="monitoring-tab-btn" data-monitoring-tab="profiler">GPU Profiler</button>
            <button class="monitoring-tab-btn" data-monitoring-tab="bottlenecks">Bottlenecks</button>
        </div>
    </div>

    <!-- Dashboards View -->
    <div class="monitoring-tab-content active" id="monitoring-dashboards-tab">
        <div class="section-header">
            Custom Dashboards
            <button class="btn-primary" onclick="showCreateDashboardModal()">Create Dashboard</button>
        </div>
        <div id="dashboards-grid" class="monitoring-grid"></div>
    </div>

    <!-- Alerts View -->
    <div class="monitoring-tab-content" id="monitoring-alerts-tab">
        <div class="section-header">
            Alert Rules
            <button class="btn-primary" onclick="showCreateAlertModal()">Create Rule</button>
        </div>
        <div id="alert-rules-grid" class="monitoring-grid"></div>

        <div class="section-header" style="margin-top: 30px;">Active Alerts</div>
        <div id="active-alerts-grid" class="monitoring-grid"></div>
    </div>

    <!-- Logs View -->
    <div class="monitoring-tab-content" id="monitoring-logs-tab">
        <div class="section-header">
            Log Streaming
            <button class="btn-secondary" onclick="toggleLogStream()">Start Stream</button>
        </div>
        <div class="log-controls">
            <select id="log-source-type">
                <option value="">All Sources</option>
                <option value="node">Nodes</option>
                <option value="run">Runs</option>
                <option value="system">System</option>
            </select>
            <select id="log-level">
                <option value="">All Levels</option>
                <option value="debug">Debug</option>
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="error">Error</option>
            </select>
            <input type="text" id="log-search" placeholder="Search logs...">
        </div>
        <div id="log-stream" class="log-stream"></div>
    </div>

    <!-- GPU Profiler View -->
    <div class="monitoring-tab-content" id="monitoring-profiler-tab">
        <div class="section-header">GPU Profiler</div>
        <div class="profiler-controls">
            <select id="profile-node">
                <option value="">Select Node...</option>
            </select>
            <select id="profile-gpu">
                <option value="">Select GPU...</option>
            </select>
            <button class="btn-primary" onclick="startGPUProfiling()">Start Profiling</button>
        </div>
        <div id="profiling-results" class="profiling-results"></div>
    </div>

    <!-- Bottlenecks View -->
    <div class="monitoring-tab-content" id="monitoring-bottlenecks-tab">
        <div class="section-header">Bottleneck Detection</div>
        <div class="bottleneck-controls">
            <select id="bottleneck-run">
                <option value="">Select Run...</option>
            </select>
            <button class="btn-primary" onclick="detectBottlenecks()">Analyze</button>
        </div>
        <div id="bottleneck-results" class="bottleneck-results"></div>
    </div>
</div>
```

### JavaScript (frontend/monitoring.js)

```javascript
// Global state
let monitoringData = {
    dashboards: [],
    alertRules: [],
    activeAlerts: [],
    logs: [],
    profiles: [],
    bottlenecks: []
};

// Tab switching
function switchMonitoringTab(tabName) {
    // Update button states
    document.querySelectorAll('.monitoring-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.monitoringTab === tabName);
    });

    // Update content visibility
    document.querySelectorAll('.monitoring-tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`monitoring-${tabName}-tab`).classList.add('active');

    // Load data for the selected tab
    if (tabName === 'dashboards') {
        loadDashboards();
    } else if (tabName === 'alerts') {
        loadAlertRules();
        loadActiveAlerts();
    } else if (tabName === 'logs') {
        loadLogs();
    } else if (tabName === 'profiler') {
        loadProfiles();
    } else if (tabName === 'bottlenecks') {
        loadBottlenecks();
    }
}

// Dashboards
async function loadDashboards() {
    const response = await fetch(`${API_BASE}/dashboards`);
    monitoringData.dashboards = await response.json();
    renderDashboards();
}

function renderDashboards() {
    const grid = document.getElementById('dashboards-grid');
    grid.innerHTML = monitoringData.dashboards.map(dashboard => `
        <div class="dashboard-card">
            <h3>${dashboard.name}</h3>
            <p>${dashboard.description || 'No description'}</p>
            <div class="dashboard-stats">
                <span>${dashboard.widget_count} widgets</span>
                <span>${dashboard.is_default ? 'Default' : ''}</span>
            </div>
            <button onclick="viewDashboard('${dashboard.dashboard_id}')">View</button>
        </div>
    `).join('');
}

// Alerts
async function loadAlertRules() {
    const response = await fetch(`${API_BASE}/alerts/rules`);
    monitoringData.alertRules = await response.json();
    renderAlertRules();
}

async function loadActiveAlerts() {
    const response = await fetch(`${API_BASE}/alerts`);
    monitoringData.activeAlerts = await response.json();
    renderActiveAlerts();
}

// Log Streaming
async function loadLogs() {
    const response = await fetch(`${API_BASE}/logs`);
    monitoringData.logs = await response.json();
    renderLogs();
}

function toggleLogStream() {
    // Implement SSE or WebSocket streaming
}

// GPU Profiling
async function startGPUProfiling() {
    const nodeId = document.getElementById('profile-node').value;
    const gpuId = document.getElementById('profile-gpu').value;

    const response = await fetch(`${API_BASE}/profile/gpu`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ node_id: nodeId, gpu_id: gpuId, duration_seconds: 60 })
    });

    const profile = await response.json();
    displayProfilingResults(profile);
}

// Bottleneck Detection
async function detectBottlenecks() {
    const runId = document.getElementById('bottleneck-run').value;

    const response = await fetch(`${API_BASE}/bottlenecks/detect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ run_id: runId })
    });

    const bottlenecks = await response.json();
    displayBottleneckResults(bottlenecks);
}
```

## Testing Instructions

### 1. Test Custom Dashboards
```bash
# Create dashboard
curl -X POST http://localhost:5001/api/dashboards \
  -H "Content-Type: application/json" \
  -d '{"name": "GPU Monitoring", "created_by": "user-1"}'

# Add widget
curl -X POST http://localhost:5001/api/dashboards/{id}/widgets \
  -H "Content-Type: application/json" \
  -d '{
    "title": "GPU Utilization",
    "widget_type": "line_chart",
    "metric_type": "gpu_utilization",
    "position": {"x": 0, "y": 0, "width": 6, "height": 4}
  }'
```

### 2. Test Alert Rules
```bash
# Create alert rule
curl -X POST http://localhost:5001/api/alerts/rules \
  -H "Content-Type: application/json" \
  -d '{
    "name": "High GPU Temp",
    "metric_type": "gpu_temperature",
    "condition": "greater_than",
    "threshold": 85.0,
    "severity": "warning"
  }'
```

### 3. Test Log Streaming
```bash
# Stream logs (SSE)
curl -N http://localhost:5001/api/logs/stream?source_type=run&level=error
```

## Implementation Priority

1. **High Priority** (Core functionality):
   - Dashboard CRUD operations
   - Alert rules and active alerts
   - Basic log viewing

2. **Medium Priority** (Enhanced features):
   - Log streaming (SSE/WebSocket)
   - GPU profiling reports
   - Alert notifications

3. **Low Priority** (Advanced features):
   - Bottleneck detection with ML
   - Advanced dashboard widgets (heatmaps, etc.)
   - Alert rule templates

## Status Summary

- ✅ **Models**: 100% Complete (370 lines)
- ⏳ **Services**: Implementation stubs needed
- ⏳ **API Endpoints**: ~30 endpoints to add
- ⏳ **Frontend HTML**: Tab structure to add
- ⏳ **Frontend JS**: ~400 lines to implement

**Estimated Total**: ~1,800 lines of code for full implementation
