/**
 * Monitoring JavaScript
 * Handles custom dashboards, alerts, logs, GPU profiling, and bottleneck detection
 */

// Global monitoring state
let monitoringData = {
    dashboards: [],
    alertRules: [],
    activeAlerts: [],
    logs: [],
    profiles: [],
    bottlenecks: [],
    logStreamActive: false,
    logEventSource: null
};

// Initialize monitoring tab
function initMonitoring() {
    // Set up monitoring tab switching
    document.querySelectorAll('.monitoring-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.monitoringTab;
            switchMonitoringTab(tabName);
        });
    });

    // Load initial data when monitoring tab is opened
    const monitoringTabBtn = document.querySelector('[data-tab="monitoring"]');
    if (monitoringTabBtn) {
        monitoringTabBtn.addEventListener('click', () => {
            loadDashboards();
        });
    }
}

// Switch monitoring sub-tabs
function switchMonitoringTab(tabName) {
    // Update button states
    document.querySelectorAll('.monitoring-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.monitoringTab === tabName);
    });

    // Update content visibility
    document.querySelectorAll('.monitoring-tab-content').forEach(content => {
        content.classList.remove('active');
    });
    const targetTab = document.getElementById(`monitoring-${tabName}-tab`);
    if (targetTab) {
        targetTab.classList.add('active');
    }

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
        populateProfilerNodes();
    } else if (tabName === 'bottlenecks') {
        loadBottlenecks();
        populateBottleneckRuns();
    }
}

// ============================================
// DASHBOARDS
// ============================================

async function loadDashboards() {
    try {
        const response = await fetch(`${API_BASE}/dashboards`);
        if (!response.ok) {
            // If endpoint doesn't exist yet, show empty state
            monitoringData.dashboards = [];
            renderDashboards();
            return;
        }
        monitoringData.dashboards = await response.json();
        renderDashboards();
    } catch (error) {
        console.error('Error loading dashboards:', error);
        monitoringData.dashboards = [];
        renderDashboards();
    }
}

function renderDashboards() {
    const grid = document.getElementById('dashboards-grid');
    if (!grid) return;

    if (monitoringData.dashboards.length === 0) {
        grid.innerHTML = '<div class="empty-state">No custom dashboards yet. Create one to get started!</div>';
        return;
    }

    grid.innerHTML = monitoringData.dashboards.map(dashboard => `
        <div class="dashboard-card">
            <h3>${dashboard.name}</h3>
            <p>${dashboard.description || 'No description'}</p>
            <div class="dashboard-stats">
                <span>${dashboard.widget_count} widgets</span>
                ${dashboard.is_default ? '<span class="badge">Default</span>' : ''}
            </div>
            <div class="dashboard-actions">
                <button class="btn-secondary" onclick="viewDashboard('${dashboard.dashboard_id}')">View</button>
                <button class="btn-secondary" onclick="editDashboard('${dashboard.dashboard_id}')">Edit</button>
                <button class="btn-danger" onclick="deleteDashboard('${dashboard.dashboard_id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

function showCreateDashboardModal() {
    alert('Create Dashboard modal - To be implemented when backend endpoints are ready');
    // TODO: Implement modal for creating custom dashboards
}

function viewDashboard(dashboardId) {
    alert(`View dashboard ${dashboardId} - To be implemented when backend endpoints are ready`);
    // TODO: Implement dashboard viewer with widgets
}

function editDashboard(dashboardId) {
    alert(`Edit dashboard ${dashboardId} - To be implemented when backend endpoints are ready`);
    // TODO: Implement dashboard editor
}

async function deleteDashboard(dashboardId) {
    if (!confirm('Are you sure you want to delete this dashboard?')) return;

    try {
        const response = await fetch(`${API_BASE}/dashboards/${dashboardId}`, {
            method: 'DELETE'
        });
        if (response.ok) {
            await loadDashboards();
        }
    } catch (error) {
        console.error('Error deleting dashboard:', error);
    }
}

// ============================================
// ALERTS
// ============================================

async function loadAlertRules() {
    try {
        const response = await fetch(`${API_BASE}/alerts/rules`);
        if (!response.ok) {
            monitoringData.alertRules = [];
            renderAlertRules();
            return;
        }
        monitoringData.alertRules = await response.json();
        renderAlertRules();
    } catch (error) {
        console.error('Error loading alert rules:', error);
        monitoringData.alertRules = [];
        renderAlertRules();
    }
}

function renderAlertRules() {
    const grid = document.getElementById('alert-rules-grid');
    if (!grid) return;

    if (monitoringData.alertRules.length === 0) {
        grid.innerHTML = '<div class="empty-state">No alert rules configured. Create one to start monitoring.</div>';
        return;
    }

    grid.innerHTML = monitoringData.alertRules.map(rule => `
        <div class="alert-rule-card ${rule.enabled ? '' : 'disabled'}">
            <div class="alert-rule-header">
                <h3>${rule.name}</h3>
                <span class="severity-badge ${rule.severity}">${rule.severity.toUpperCase()}</span>
            </div>
            <div class="alert-rule-details">
                <p><strong>Metric:</strong> ${rule.metric_type}</p>
                <p><strong>Condition:</strong> ${rule.condition} ${rule.threshold}</p>
                <p><strong>Status:</strong> ${rule.enabled ? 'Enabled' : 'Disabled'}</p>
            </div>
            <div class="alert-rule-actions">
                <button class="btn-secondary" onclick="toggleAlertRule('${rule.rule_id}', ${!rule.enabled})">
                    ${rule.enabled ? 'Disable' : 'Enable'}
                </button>
                <button class="btn-danger" onclick="deleteAlertRule('${rule.rule_id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

async function loadActiveAlerts() {
    try {
        const response = await fetch(`${API_BASE}/alerts?status=active`);
        if (!response.ok) {
            monitoringData.activeAlerts = [];
            renderActiveAlerts();
            return;
        }
        monitoringData.activeAlerts = await response.json();
        renderActiveAlerts();
    } catch (error) {
        console.error('Error loading active alerts:', error);
        monitoringData.activeAlerts = [];
        renderActiveAlerts();
    }
}

function renderActiveAlerts() {
    const grid = document.getElementById('active-alerts-grid');
    if (!grid) return;

    if (monitoringData.activeAlerts.length === 0) {
        grid.innerHTML = '<div class="empty-state">No active alerts</div>';
        return;
    }

    grid.innerHTML = monitoringData.activeAlerts.map(alert => `
        <div class="alert-card ${alert.severity}">
            <div class="alert-header">
                <span class="severity-badge ${alert.severity}">${alert.severity.toUpperCase()}</span>
                <h3>${alert.rule_name}</h3>
            </div>
            <p class="alert-message">${alert.message}</p>
            <div class="alert-meta">
                <span>Created: ${new Date(alert.created_at).toLocaleString()}</span>
                ${alert.node_id ? `<span>Node: ${alert.node_id}</span>` : ''}
                ${alert.run_id ? `<span>Run: ${alert.run_id}</span>` : ''}
            </div>
            <div class="alert-actions">
                ${alert.status === 'active' ? `
                    <button class="btn-secondary" onclick="acknowledgeAlert('${alert.alert_id}')">Acknowledge</button>
                ` : ''}
                <button class="btn-primary" onclick="resolveAlert('${alert.alert_id}')">Resolve</button>
            </div>
        </div>
    `).join('');
}

function showCreateAlertModal() {
    alert('Create Alert Rule modal - To be implemented when backend endpoints are ready');
    // TODO: Implement modal for creating alert rules
}

async function toggleAlertRule(ruleId, enable) {
    try {
        const response = await fetch(`${API_BASE}/alerts/rules/${ruleId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ enabled: enable })
        });
        if (response.ok) {
            await loadAlertRules();
        }
    } catch (error) {
        console.error('Error toggling alert rule:', error);
    }
}

async function deleteAlertRule(ruleId) {
    if (!confirm('Are you sure you want to delete this alert rule?')) return;

    try {
        const response = await fetch(`${API_BASE}/alerts/rules/${ruleId}`, {
            method: 'DELETE'
        });
        if (response.ok) {
            await loadAlertRules();
        }
    } catch (error) {
        console.error('Error deleting alert rule:', error);
    }
}

async function acknowledgeAlert(alertId) {
    try {
        const response = await fetch(`${API_BASE}/alerts/${alertId}/acknowledge`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: currentUser?.user_id || 'system' })
        });
        if (response.ok) {
            await loadActiveAlerts();
        }
    } catch (error) {
        console.error('Error acknowledging alert:', error);
    }
}

async function resolveAlert(alertId) {
    const notes = prompt('Resolution notes (optional):');

    try {
        const response = await fetch(`${API_BASE}/alerts/${alertId}/resolve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ notes })
        });
        if (response.ok) {
            await loadActiveAlerts();
        }
    } catch (error) {
        console.error('Error resolving alert:', error);
    }
}

// ============================================
// LOGS
// ============================================

async function loadLogs() {
    try {
        const sourceType = document.getElementById('log-source-type')?.value || '';
        const level = document.getElementById('log-level')?.value || '';

        let url = `${API_BASE}/logs?limit=100`;
        if (sourceType) url += `&source_type=${sourceType}`;
        if (level) url += `&level=${level}`;

        const response = await fetch(url);
        if (!response.ok) {
            monitoringData.logs = [];
            renderLogs();
            return;
        }
        monitoringData.logs = await response.json();
        renderLogs();
    } catch (error) {
        console.error('Error loading logs:', error);
        monitoringData.logs = [];
        renderLogs();
    }
}

function renderLogs() {
    const stream = document.getElementById('log-stream');
    if (!stream) return;

    if (monitoringData.logs.length === 0) {
        stream.innerHTML = '<div class="empty-state">No logs available</div>';
        return;
    }

    stream.innerHTML = monitoringData.logs.map(log => `
        <div class="log-entry ${log.level}">
            <span class="log-timestamp">${new Date(log.timestamp).toLocaleTimeString()}</span>
            <span class="log-level">[${log.level.toUpperCase()}]</span>
            <span class="log-source">${log.source_type}:${log.source_id}</span>
            <span class="log-message">${log.message}</span>
        </div>
    `).join('');

    // Auto-scroll to bottom
    stream.scrollTop = stream.scrollHeight;
}

function filterLogs() {
    const searchTerm = document.getElementById('log-search')?.value.toLowerCase();
    if (!searchTerm) {
        renderLogs();
        return;
    }

    const filtered = monitoringData.logs.filter(log =>
        log.message.toLowerCase().includes(searchTerm) ||
        log.source_id.toLowerCase().includes(searchTerm)
    );

    const stream = document.getElementById('log-stream');
    if (!stream) return;

    stream.innerHTML = filtered.map(log => `
        <div class="log-entry ${log.level}">
            <span class="log-timestamp">${new Date(log.timestamp).toLocaleTimeString()}</span>
            <span class="log-level">[${log.level.toUpperCase()}]</span>
            <span class="log-source">${log.source_type}:${log.source_id}</span>
            <span class="log-message">${log.message}</span>
        </div>
    `).join('');
}

function toggleLogStream() {
    const button = document.getElementById('log-stream-toggle');

    if (monitoringData.logStreamActive) {
        // Stop streaming
        if (monitoringData.logEventSource) {
            monitoringData.logEventSource.close();
            monitoringData.logEventSource = null;
        }
        monitoringData.logStreamActive = false;
        button.textContent = 'Start Stream';
        button.classList.remove('btn-danger');
        button.classList.add('btn-secondary');
    } else {
        // Start streaming
        startLogStream();
        monitoringData.logStreamActive = true;
        button.textContent = 'Stop Stream';
        button.classList.remove('btn-secondary');
        button.classList.add('btn-danger');
    }
}

function startLogStream() {
    const sourceType = document.getElementById('log-source-type')?.value || '';
    const level = document.getElementById('log-level')?.value || '';

    let url = `${API_BASE}/logs/stream`;
    const params = [];
    if (sourceType) params.push(`source_type=${sourceType}`);
    if (level) params.push(`level=${level}`);
    if (params.length > 0) url += '?' + params.join('&');

    // Using EventSource for Server-Sent Events
    try {
        monitoringData.logEventSource = new EventSource(url);

        monitoringData.logEventSource.onmessage = (event) => {
            const log = JSON.parse(event.data);
            monitoringData.logs.push(log);

            // Keep only last 1000 logs in memory
            if (monitoringData.logs.length > 1000) {
                monitoringData.logs.shift();
            }

            renderLogs();
        };

        monitoringData.logEventSource.onerror = (error) => {
            console.error('Log stream error:', error);
            toggleLogStream(); // Stop on error
        };
    } catch (error) {
        console.error('Error starting log stream:', error);
        alert('Log streaming not available yet. Backend endpoint needs to be implemented.');
        monitoringData.logStreamActive = false;
        const button = document.getElementById('log-stream-toggle');
        if (button) {
            button.textContent = 'Start Stream';
            button.classList.remove('btn-danger');
            button.classList.add('btn-secondary');
        }
    }
}

// ============================================
// GPU PROFILER
// ============================================

async function loadProfiles() {
    try {
        const response = await fetch(`${API_BASE}/profile`);
        if (!response.ok) {
            monitoringData.profiles = [];
            return;
        }
        monitoringData.profiles = await response.json();
    } catch (error) {
        console.error('Error loading profiles:', error);
        monitoringData.profiles = [];
    }
}

function populateProfilerNodes() {
    const nodeSelect = document.getElementById('profile-node');
    if (!nodeSelect || !window.clusterState) return;

    nodeSelect.innerHTML = '<option value="">Select Node...</option>' +
        Object.values(window.clusterState.nodes).map(node =>
            `<option value="${node.node_id}">${node.name}</option>`
        ).join('');

    // Set up GPU population when node is selected
    nodeSelect.addEventListener('change', populateProfilerGPUs);
}

function populateProfilerGPUs() {
    const nodeSelect = document.getElementById('profile-node');
    const gpuSelect = document.getElementById('profile-gpu');
    if (!nodeSelect || !gpuSelect || !window.clusterState) return;

    const nodeId = nodeSelect.value;
    if (!nodeId) {
        gpuSelect.innerHTML = '<option value="">Select GPU...</option>';
        return;
    }

    const node = window.clusterState.nodes[nodeId];
    if (!node) return;

    gpuSelect.innerHTML = '<option value="">Select GPU...</option>' +
        node.gpus.map((gpu, idx) =>
            `<option value="${idx}">${gpu.model} (GPU ${idx})</option>`
        ).join('');
}

async function startGPUProfiling() {
    const nodeId = document.getElementById('profile-node')?.value;
    const gpuId = document.getElementById('profile-gpu')?.value;
    const duration = document.getElementById('profile-duration')?.value || 60;

    if (!nodeId || !gpuId) {
        alert('Please select both a node and GPU');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/profile/gpu`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                node_id: nodeId,
                gpu_id: parseInt(gpuId),
                duration_seconds: parseInt(duration)
            })
        });

        if (!response.ok) {
            throw new Error('Profiling endpoint not available');
        }

        const profile = await response.json();
        displayProfilingResults(profile);
    } catch (error) {
        console.error('Error starting GPU profiling:', error);
        alert('GPU Profiling not available yet. Backend endpoint needs to be implemented.');
    }
}

function displayProfilingResults(profile) {
    const results = document.getElementById('profiling-results');
    if (!results) return;

    results.innerHTML = `
        <div class="profile-result">
            <h3>GPU Profile: ${profile.node_id} - GPU ${profile.gpu_id}</h3>
            <div class="profile-metrics">
                <div class="metric">
                    <label>Average Utilization:</label>
                    <span>${profile.avg_utilization}%</span>
                </div>
                <div class="metric">
                    <label>Average Memory:</label>
                    <span>${profile.avg_memory_used}%</span>
                </div>
                <div class="metric">
                    <label>Peak Temperature:</label>
                    <span>${profile.peak_temperature}°C</span>
                </div>
                <div class="metric">
                    <label>Efficiency Score:</label>
                    <span>${profile.efficiency_score}/100</span>
                </div>
            </div>
            ${profile.recommendations ? `
                <div class="profile-recommendations">
                    <h4>Recommendations:</h4>
                    <ul>
                        ${profile.recommendations.map(rec => `<li>${rec}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}
        </div>
    `;
}

// ============================================
// BOTTLENECK DETECTION
// ============================================

async function loadBottlenecks() {
    try {
        const response = await fetch(`${API_BASE}/bottlenecks`);
        if (!response.ok) {
            monitoringData.bottlenecks = [];
            return;
        }
        monitoringData.bottlenecks = await response.json();
    } catch (error) {
        console.error('Error loading bottlenecks:', error);
        monitoringData.bottlenecks = [];
    }
}

function populateBottleneckRuns() {
    const runSelect = document.getElementById('bottleneck-run');
    if (!runSelect || !window.clusterState) return;

    const runningRuns = Object.values(window.clusterState.runs).filter(run => run.status === 'running');

    runSelect.innerHTML = '<option value="">Select Run...</option>' +
        runningRuns.map(run =>
            `<option value="${run.run_id}">${run.name}</option>`
        ).join('');
}

async function detectBottlenecks() {
    const runId = document.getElementById('bottleneck-run')?.value;

    if (!runId) {
        alert('Please select a run');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/bottlenecks/detect`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ run_id: runId })
        });

        if (!response.ok) {
            throw new Error('Bottleneck detection endpoint not available');
        }

        const bottlenecks = await response.json();
        displayBottleneckResults(bottlenecks);
    } catch (error) {
        console.error('Error detecting bottlenecks:', error);
        alert('Bottleneck Detection not available yet. Backend endpoint needs to be implemented.');
    }
}

function displayBottleneckResults(bottlenecks) {
    const results = document.getElementById('bottleneck-results');
    if (!results) return;

    results.innerHTML = `
        <div class="bottleneck-result">
            <h3>Bottleneck Analysis: ${bottlenecks.run_id}</h3>

            ${bottlenecks.gpu_bottleneck ? `
                <div class="bottleneck-section gpu">
                    <h4>GPU Bottleneck Detected</h4>
                    <p>${bottlenecks.gpu_bottleneck.description}</p>
                    <p><strong>Severity:</strong> ${bottlenecks.gpu_bottleneck.severity}</p>
                </div>
            ` : ''}

            ${bottlenecks.data_bottleneck ? `
                <div class="bottleneck-section data">
                    <h4>Data Pipeline Bottleneck Detected</h4>
                    <p>${bottlenecks.data_bottleneck.description}</p>
                    <p><strong>Severity:</strong> ${bottlenecks.data_bottleneck.severity}</p>
                </div>
            ` : ''}

            ${bottlenecks.memory_bottleneck ? `
                <div class="bottleneck-section memory">
                    <h4>Memory Bottleneck Detected</h4>
                    <p>${bottlenecks.memory_bottleneck.description}</p>
                    <p><strong>Severity:</strong> ${bottlenecks.memory_bottleneck.severity}</p>
                </div>
            ` : ''}

            ${bottlenecks.suggestions && bottlenecks.suggestions.length > 0 ? `
                <div class="bottleneck-suggestions">
                    <h4>Optimization Suggestions:</h4>
                    <ul>
                        ${bottlenecks.suggestions.map(suggestion => `<li>${suggestion}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}
        </div>
    `;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', initMonitoring);
