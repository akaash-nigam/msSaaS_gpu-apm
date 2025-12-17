/**
 * Diagnostics JavaScript
 * Handles health checks, stress tests, network tests, diagnostics reports, and predictive maintenance
 */

// Global diagnostics state
let diagnosticsData = {
    healthChecks: [],
    stressTests: [],
    networkTests: [],
    diagnosticReports: [],
    maintenanceAlerts: [],
    healthStats: null
};

// Initialize diagnostics
function initDiagnostics() {
    // Set up diagnostics tab switching
    document.querySelectorAll('.diagnostics-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.diagnosticsTab;
            switchDiagnosticsTab(tabName);
        });
    });

    // Load initial data when diagnostics tab is opened
    const diagnosticsTabBtn = document.querySelector('[data-tab="diagnostics"]');
    if (diagnosticsTabBtn) {
        diagnosticsTabBtn.addEventListener('click', () => {
            loadHealthChecks();
            loadHealthStats();
        });
    }
}

// Switch diagnostics sub-tabs
function switchDiagnosticsTab(tabName) {
    // Update button states
    document.querySelectorAll('.diagnostics-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.diagnosticsTab === tabName);
    });

    // Update content visibility
    document.querySelectorAll('.diagnostics-tab-content').forEach(content => {
        content.classList.remove('active');
    });
    const targetTab = document.getElementById(`diagnostics-${tabName}-tab`);
    if (targetTab) {
        targetTab.classList.add('active');
    }

    // Load data for the selected tab
    if (tabName === 'health') {
        loadHealthChecks();
        loadHealthStats();
    } else if (tabName === 'stress') {
        loadStressTests();
    } else if (tabName === 'network') {
        loadNetworkTests();
    } else if (tabName === 'reports') {
        loadDiagnosticReports();
    } else if (tabName === 'maintenance') {
        loadMaintenanceAlerts();
    }
}

// ============================================
// HEALTH CHECKS
// ============================================

async function loadHealthChecks() {
    try {
        const response = await fetch(`${API_BASE}/health/checks`);
        if (!response.ok) {
            diagnosticsData.healthChecks = [];
            renderHealthChecks();
            return;
        }
        diagnosticsData.healthChecks = await response.json();
        renderHealthChecks();
    } catch (error) {
        console.error('Error loading health checks:', error);
        diagnosticsData.healthChecks = [];
        renderHealthChecks();
    }
}

async function loadHealthStats() {
    try {
        const response = await fetch(`${API_BASE}/health/statistics`);
        if (!response.ok) {
            return;
        }
        diagnosticsData.healthStats = await response.json();
        renderHealthStats();
    } catch (error) {
        console.error('Error loading health stats:', error);
    }
}

function renderHealthStats() {
    if (!diagnosticsData.healthStats) return;

    const stats = diagnosticsData.healthStats;

    const totalEl = document.getElementById('health-total-checks');
    const avgEl = document.getElementById('health-avg-score');
    const healthyEl = document.getElementById('health-healthy-count');
    const criticalEl = document.getElementById('health-critical-count');

    if (totalEl) totalEl.textContent = stats.total_checks || 0;
    if (avgEl) avgEl.textContent = stats.avg_health_score || 0;
    if (healthyEl) healthyEl.textContent = stats.healthy_nodes || 0;
    if (criticalEl) criticalEl.textContent = stats.critical_nodes || 0;
}

function renderHealthChecks() {
    const grid = document.getElementById('health-checks-grid');
    if (!grid) return;

    if (diagnosticsData.healthChecks.length === 0) {
        grid.innerHTML = '<div class="empty-state">No health checks performed yet. Run a health check to get started.</div>';
        return;
    }

    grid.innerHTML = diagnosticsData.healthChecks.map(check => `
        <div class="health-check-card ${check.status}">
            <div class="health-check-header">
                <h3>Node: ${check.node_id}${check.gpu_id !== null ? ` GPU ${check.gpu_id}` : ''}</h3>
                <span class="status-badge ${check.status}">${check.status.toUpperCase()}</span>
            </div>
            <div class="health-score">
                <div class="score-label">Health Score</div>
                <div class="score-value ${getScoreClass(check.health_score)}">${check.health_score.toFixed(1)}</div>
            </div>
            <div class="health-metrics">
                <div class="metric">
                    <label>CPU:</label>
                    <span class="${check.cpu_status}">${check.cpu_status}</span>
                </div>
                <div class="metric">
                    <label>Memory:</label>
                    <span class="${check.memory_status}">${check.memory_status}</span>
                </div>
                <div class="metric">
                    <label>Disk:</label>
                    <span class="${check.disk_status}">${check.disk_status}</span>
                </div>
                <div class="metric">
                    <label>Network:</label>
                    <span class="${check.network_status}">${check.network_status}</span>
                </div>
                ${check.gpu_status ? `
                    <div class="metric">
                        <label>GPU:</label>
                        <span class="${check.gpu_status}">${check.gpu_status}</span>
                    </div>
                ` : ''}
            </div>
            ${check.gpu_temperature ? `
                <div class="gpu-details">
                    <div><strong>Temperature:</strong> ${check.gpu_temperature}°C</div>
                    <div><strong>Utilization:</strong> ${check.gpu_utilization}%</div>
                    <div><strong>Memory:</strong> ${check.gpu_memory_used.toFixed(1)}%</div>
                </div>
            ` : ''}
            ${check.issues && check.issues.length > 0 ? `
                <div class="issues-section">
                    <strong>Issues:</strong>
                    <ul>
                        ${check.issues.map(issue => `<li class="issue">${issue}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}
            ${check.warnings && check.warnings.length > 0 ? `
                <div class="warnings-section">
                    <strong>Warnings:</strong>
                    <ul>
                        ${check.warnings.map(warning => `<li class="warning">${warning}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}
            <div class="check-footer">
                <span>${new Date(check.timestamp).toLocaleString()}</span>
                <button class="btn-secondary" onclick="viewHealthCheckDetails('${check.check_id}')">Details</button>
            </div>
        </div>
    `).join('');
}

function getScoreClass(score) {
    if (score >= 90) return 'score-excellent';
    if (score >= 70) return 'score-good';
    if (score >= 50) return 'score-warning';
    return 'score-critical';
}

async function runHealthCheckOnNode() {
    if (!window.clusterState || !window.clusterState.nodes) {
        alert('No nodes available');
        return;
    }

    const nodeIds = Object.keys(window.clusterState.nodes);
    if (nodeIds.length === 0) {
        alert('No nodes available');
        return;
    }

    const nodeId = prompt(`Enter node ID (${nodeIds.join(', ')}):`);
    if (!nodeId) return;

    const gpuIdStr = prompt('Enter GPU ID (leave empty for whole node check):');
    const gpuId = gpuIdStr ? parseInt(gpuIdStr) : null;

    try {
        const response = await fetch(`${API_BASE}/health/check`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ node_id: nodeId, gpu_id: gpuId })
        });

        if (!response.ok) {
            throw new Error('Health check failed');
        }

        alert('Health check completed successfully!');
        await loadHealthChecks();
        await loadHealthStats();
    } catch (error) {
        console.error('Error running health check:', error);
        alert('Health check not available yet. Backend endpoint needs to be implemented.');
    }
}

function viewHealthCheckDetails(checkId) {
    const check = diagnosticsData.healthChecks.find(c => c.check_id === checkId);
    if (!check) return;

    alert(`Health Check Details:\n\n${JSON.stringify(check, null, 2)}`);
}

// ============================================
// STRESS TESTS
// ============================================

async function loadStressTests() {
    try {
        const response = await fetch(`${API_BASE}/stress/tests`);
        if (!response.ok) {
            diagnosticsData.stressTests = [];
            renderStressTests();
            return;
        }
        diagnosticsData.stressTests = await response.json();
        renderStressTests();
    } catch (error) {
        console.error('Error loading stress tests:', error);
        diagnosticsData.stressTests = [];
        renderStressTests();
    }
}

function renderStressTests() {
    const grid = document.getElementById('stress-tests-grid');
    if (!grid) return;

    if (diagnosticsData.stressTests.length === 0) {
        grid.innerHTML = '<div class="empty-state">No stress tests run yet. Start a stress test to validate GPU performance.</div>';
        return;
    }

    grid.innerHTML = diagnosticsData.stressTests.map(test => `
        <div class="stress-test-card ${test.status}">
            <div class="test-header">
                <h3>Node: ${test.node_id} GPU ${test.gpu_id}</h3>
                <span class="status-badge ${test.status}">${test.status.toUpperCase()}</span>
            </div>
            <div class="test-config">
                <div><strong>Workload:</strong> ${test.workload_type}</div>
                <div><strong>Duration:</strong> ${test.duration_seconds}s</div>
                <div><strong>Intensity:</strong> ${(test.intensity * 100).toFixed(0)}%</div>
            </div>
            ${test.status === 'running' ? `
                <div class="test-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${(test.progress * 100).toFixed(0)}%"></div>
                    </div>
                    <span>${(test.progress * 100).toFixed(0)}% Complete</span>
                </div>
            ` : ''}
            ${test.status === 'completed' ? `
                <div class="test-results">
                    <div class="result ${test.passed ? 'passed' : 'failed'}">
                        ${test.passed ? '✓ PASSED' : '✗ FAILED'}
                    </div>
                    <div class="test-metrics">
                        <div><strong>Max Temp:</strong> ${test.max_temperature}°C</div>
                        <div><strong>Avg Temp:</strong> ${test.avg_temperature}°C</div>
                        <div><strong>Max Power:</strong> ${test.max_power_draw}W</div>
                        <div><strong>Throughput:</strong> ${test.compute_throughput_gflops} GFLOPS</div>
                        ${test.memory_errors > 0 ? `<div class="error"><strong>Memory Errors:</strong> ${test.memory_errors}</div>` : ''}
                    </div>
                    ${test.issues && test.issues.length > 0 ? `
                        <div class="test-issues">
                            <strong>Issues:</strong>
                            <ul>
                                ${test.issues.map(issue => `<li>${issue}</li>`).join('')}
                            </ul>
                        </div>
                    ` : ''}
                </div>
            ` : ''}
            <div class="test-footer">
                <span>${new Date(test.created_at).toLocaleString()}</span>
            </div>
        </div>
    `).join('');
}

function showStartStressTestModal() {
    if (!window.clusterState || !window.clusterState.nodes) {
        alert('No nodes available');
        return;
    }

    const nodeId = prompt('Enter node ID:');
    if (!nodeId) return;

    const gpuId = prompt('Enter GPU ID:');
    if (gpuId === null) return;

    const duration = prompt('Duration (seconds):', '60');
    if (!duration) return;

    startStressTest(nodeId, parseInt(gpuId), parseInt(duration));
}

async function startStressTest(nodeId, gpuId, duration) {
    try {
        const response = await fetch(`${API_BASE}/stress/start`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                node_id: nodeId,
                gpu_id: gpuId,
                duration_seconds: duration,
                workload_type: 'compute',
                intensity: 1.0
            })
        });

        if (!response.ok) {
            throw new Error('Stress test failed to start');
        }

        alert('Stress test started successfully!');
        await loadStressTests();
    } catch (error) {
        console.error('Error starting stress test:', error);
        alert('Stress tests not available yet. Backend endpoint needs to be implemented.');
    }
}

// ============================================
// NETWORK TESTS
// ============================================

async function loadNetworkTests() {
    try {
        const response = await fetch(`${API_BASE}/network/tests`);
        if (!response.ok) {
            diagnosticsData.networkTests = [];
            renderNetworkTests();
            return;
        }
        diagnosticsData.networkTests = await response.json();
        renderNetworkTests();
    } catch (error) {
        console.error('Error loading network tests:', error);
        diagnosticsData.networkTests = [];
        renderNetworkTests();
    }
}

function renderNetworkTests() {
    const grid = document.getElementById('network-tests-grid');
    if (!grid) return;

    if (diagnosticsData.networkTests.length === 0) {
        grid.innerHTML = '<div class="empty-state">No network tests run yet. Test connectivity between nodes.</div>';
        return;
    }

    grid.innerHTML = diagnosticsData.networkTests.map(test => `
        <div class="network-test-card ${test.reachable ? 'reachable' : 'unreachable'}">
            <div class="test-header">
                <h3>${test.source_node_id} → ${test.target_node_id}</h3>
                <span class="status-badge ${test.status}">${test.status.toUpperCase()}</span>
            </div>
            <div class="network-results">
                <div class="result-row">
                    <strong>Reachable:</strong>
                    <span class="${test.reachable ? 'success' : 'error'}">${test.reachable ? 'Yes' : 'No'}</span>
                </div>
                ${test.reachable ? `
                    <div class="result-row">
                        <strong>Latency:</strong>
                        <span>${test.latency_ms.toFixed(2)} ms</span>
                    </div>
                    <div class="result-row">
                        <strong>Packet Loss:</strong>
                        <span>${test.packet_loss_percent.toFixed(2)}%</span>
                    </div>
                    <div class="result-row">
                        <strong>Bandwidth:</strong>
                        <span>${test.bandwidth_mbps.toFixed(0)} Mbps</span>
                    </div>
                ` : ''}
                ${test.issues && test.issues.length > 0 ? `
                    <div class="test-issues">
                        <strong>Issues:</strong>
                        <ul>
                            ${test.issues.map(issue => `<li>${issue}</li>`).join('')}
                        </ul>
                    </div>
                ` : ''}
            </div>
            <div class="test-footer">
                <span>${new Date(test.created_at).toLocaleString()}</span>
            </div>
        </div>
    `).join('');
}

function showNetworkTestModal() {
    if (!window.clusterState || !window.clusterState.nodes) {
        alert('No nodes available');
        return;
    }

    const nodeIds = Object.keys(window.clusterState.nodes);
    if (nodeIds.length < 2) {
        alert('Need at least 2 nodes for network test');
        return;
    }

    const sourceNode = prompt(`Source node ID (${nodeIds.join(', ')}):`);
    if (!sourceNode) return;

    const targetNode = prompt(`Target node ID (${nodeIds.join(', ')}):`);
    if (!targetNode) return;

    runNetworkTest(sourceNode, targetNode);
}

async function runNetworkTest(sourceNode, targetNode) {
    try {
        const response = await fetch(`${API_BASE}/network/test`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                source_node_id: sourceNode,
                target_node_id: targetNode
            })
        });

        if (!response.ok) {
            throw new Error('Network test failed');
        }

        alert('Network test completed successfully!');
        await loadNetworkTests();
    } catch (error) {
        console.error('Error running network test:', error);
        alert('Network tests not available yet. Backend endpoint needs to be implemented.');
    }
}

// ============================================
// DIAGNOSTIC REPORTS
// ============================================

async function loadDiagnosticReports() {
    try {
        const response = await fetch(`${API_BASE}/diagnostics/reports`);
        if (!response.ok) {
            diagnosticsData.diagnosticReports = [];
            renderDiagnosticReports();
            return;
        }
        diagnosticsData.diagnosticReports = await response.json();
        renderDiagnosticReports();
    } catch (error) {
        console.error('Error loading diagnostic reports:', error);
        diagnosticsData.diagnosticReports = [];
        renderDiagnosticReports();
    }
}

function renderDiagnosticReports() {
    const grid = document.getElementById('diagnostic-reports-grid');
    if (!grid) return;

    if (diagnosticsData.diagnosticReports.length === 0) {
        grid.innerHTML = '<div class="empty-state">No diagnostic reports generated yet.</div>';
        return;
    }

    grid.innerHTML = diagnosticsData.diagnosticReports.map(report => `
        <div class="diagnostic-report-card">
            <div class="report-header">
                <h3>${report.title}</h3>
                <span class="status-badge ${report.overall_status}">${report.overall_status.toUpperCase()}</span>
            </div>
            <div class="report-summary">
                <div class="health-score">
                    Health Score: <strong>${report.health_score.toFixed(1)}</strong>
                </div>
                <div class="report-stats">
                    <span>${report.critical_issues_count} Critical Issues</span>
                    <span>${report.warnings_count} Warnings</span>
                </div>
            </div>
            ${report.critical_issues && report.critical_issues.length > 0 ? `
                <div class="critical-issues">
                    <strong>Critical Issues:</strong>
                    <ul>
                        ${report.critical_issues.slice(0, 3).map(issue => `
                            <li class="${issue.severity}">
                                [${issue.category}] ${issue.description}
                            </li>
                        `).join('')}
                    </ul>
                    ${report.critical_issues.length > 3 ? `<p>...and ${report.critical_issues.length - 3} more</p>` : ''}
                </div>
            ` : ''}
            ${report.recommendations && report.recommendations.length > 0 ? `
                <div class="recommendations">
                    <strong>Recommendations:</strong>
                    <ul>
                        ${report.recommendations.slice(0, 2).map(rec => `<li>${rec}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}
            <div class="report-footer">
                <span>${new Date(report.created_at).toLocaleString()}</span>
                <button class="btn-secondary" onclick="viewDiagnosticReport('${report.report_id}')">View Full Report</button>
            </div>
        </div>
    `).join('');
}

async function generateDiagnosticReport() {
    if (!window.clusterState || !window.clusterState.nodes) {
        alert('No nodes available');
        return;
    }

    const nodeId = prompt('Enter node ID:');
    if (!nodeId) return;

    const gpuIdStr = prompt('Enter GPU ID (leave empty for whole node):');
    const gpuId = gpuIdStr ? parseInt(gpuIdStr) : null;

    try {
        const response = await fetch(`${API_BASE}/diagnostics/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ node_id: nodeId, gpu_id: gpuId })
        });

        if (!response.ok) {
            throw new Error('Report generation failed');
        }

        alert('Diagnostic report generated successfully!');
        await loadDiagnosticReports();
    } catch (error) {
        console.error('Error generating report:', error);
        alert('Diagnostic reports not available yet. Backend endpoint needs to be implemented.');
    }
}

function viewDiagnosticReport(reportId) {
    const report = diagnosticsData.diagnosticReports.find(r => r.report_id === reportId);
    if (!report) return;

    alert(`Diagnostic Report:\n\n${JSON.stringify(report, null, 2)}`);
}

// ============================================
// PREDICTIVE MAINTENANCE
// ============================================

async function loadMaintenanceAlerts() {
    try {
        const response = await fetch(`${API_BASE}/maintenance/alerts`);
        if (!response.ok) {
            diagnosticsData.maintenanceAlerts = [];
            renderMaintenanceAlerts();
            return;
        }
        diagnosticsData.maintenanceAlerts = await response.json();
        renderMaintenanceAlerts();
    } catch (error) {
        console.error('Error loading maintenance alerts:', error);
        diagnosticsData.maintenanceAlerts = [];
        renderMaintenanceAlerts();
    }
}

function renderMaintenanceAlerts() {
    const grid = document.getElementById('maintenance-alerts-grid');
    if (!grid) return;

    if (diagnosticsData.maintenanceAlerts.length === 0) {
        grid.innerHTML = '<div class="empty-state">No predictive maintenance alerts. Your system is operating normally.</div>';
        return;
    }

    grid.innerHTML = diagnosticsData.maintenanceAlerts.map(alert => `
        <div class="maintenance-alert-card ${alert.urgency}">
            <div class="alert-header">
                <h3>Node: ${alert.node_id}${alert.gpu_id !== null ? ` GPU ${alert.gpu_id}` : ''}</h3>
                <span class="urgency-badge ${alert.urgency}">${alert.urgency.toUpperCase()}</span>
            </div>
            <div class="alert-prediction">
                <div class="failure-type">
                    <strong>Predicted Failure:</strong> ${alert.failure_type}
                </div>
                <div class="probability">
                    <strong>Probability:</strong> ${(alert.failure_probability * 100).toFixed(0)}%
                </div>
                ${alert.estimated_time_to_failure_hours ? `
                    <div class="time-to-failure">
                        <strong>Est. Time to Failure:</strong> ${alert.estimated_time_to_failure_hours.toFixed(1)} hours
                    </div>
                ` : ''}
            </div>
            ${alert.indicators && alert.indicators.length > 0 ? `
                <div class="indicators">
                    <strong>Indicators:</strong>
                    <ul>
                        ${alert.indicators.map(ind => `
                            <li class="${ind.severity}">
                                ${ind.metric}: ${ind.current_value.toFixed(1)} (threshold: ${ind.threshold}) - ${ind.trend}
                            </li>
                        `).join('')}
                    </ul>
                </div>
            ` : ''}
            ${alert.recommended_actions && alert.recommended_actions.length > 0 ? `
                <div class="recommended-actions">
                    <strong>Recommended Actions:</strong>
                    <ul>
                        ${alert.recommended_actions.map(action => `<li>${action}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}
            <div class="alert-footer">
                <span>${new Date(alert.created_at).toLocaleString()}</span>
                <div class="alert-actions">
                    ${!alert.acknowledged ? `
                        <button class="btn-secondary" onclick="acknowledgeMaintenanceAlert('${alert.alert_id}')">Acknowledge</button>
                    ` : ''}
                    <button class="btn-primary" onclick="resolveMaintenanceAlert('${alert.alert_id}')">Resolve</button>
                </div>
            </div>
        </div>
    `).join('');
}

async function acknowledgeMaintenanceAlert(alertId) {
    try {
        const response = await fetch(`${API_BASE}/maintenance/alerts/${alertId}/acknowledge`, {
            method: 'POST'
        });

        if (response.ok) {
            await loadMaintenanceAlerts();
        }
    } catch (error) {
        console.error('Error acknowledging alert:', error);
    }
}

async function resolveMaintenanceAlert(alertId) {
    const notes = prompt('Resolution notes (optional):');

    try {
        const response = await fetch(`${API_BASE}/maintenance/alerts/${alertId}/resolve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ notes })
        });

        if (response.ok) {
            alert('Alert resolved');
            await loadMaintenanceAlerts();
        }
    } catch (error) {
        console.error('Error resolving alert:', error);
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', initDiagnostics);
