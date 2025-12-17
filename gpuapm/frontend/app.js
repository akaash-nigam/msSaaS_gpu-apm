const API_BASE = 'http://localhost:5001/api';
const POLL_INTERVAL = 2000; // 2 seconds

// Global state
let clusterData = {
    stats: null,
    nodes: [],
    allNodes: [],
    runs: [],
    allRuns: [],
    currentRunId: null,
    currentNodeId: null
};

// Pagination state
let pagination = {
    nodes: {
        currentPage: 1,
        itemsPerPage: 12,
        totalPages: 1
    },
    runs: {
        currentPage: 1,
        itemsPerPage: 12,
        totalPages: 1
    }
};

let lossChart = null;
let lrChart = null;
let cpuChart = null;
let ramChart = null;
let networkChart = null;

// Helper function to get provider CSS class
function getProviderClass(provider) {
    return (provider || 'on-premise').toLowerCase().replace(/\s+/g, '');
}

// Initialize on load
document.addEventListener('DOMContentLoaded', init);

function init() {
    setupTabs();
    updateTime();
    setInterval(updateTime, 1000);
    fetchAndUpdate();
    setInterval(fetchAndUpdate, POLL_INTERVAL);
}

function updateTime() {
    const now = new Date();
    document.getElementById('current-time').textContent = now.toLocaleTimeString();
}

// Tab Management
function setupTabs() {
    document.querySelectorAll('.tab-btn:not(.dropdown-toggle)').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tab = e.currentTarget.dataset.tab;
            if (tab) {
                switchTab(tab);
            }
        });
    });

    // Close dropdowns when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.tab-dropdown')) {
            document.querySelectorAll('.dropdown-menu').forEach(menu => {
                menu.classList.remove('show');
            });
            document.querySelectorAll('.dropdown-toggle').forEach(toggle => {
                toggle.classList.remove('open');
            });
        }
    });
}

function switchTab(tab) {
    // Close all dropdowns
    document.querySelectorAll('.dropdown-menu').forEach(menu => {
        menu.classList.remove('show');
    });
    document.querySelectorAll('.dropdown-toggle').forEach(toggle => {
        toggle.classList.remove('open');
    });

    // Remove active from all tabs and contents
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.dropdown-item').forEach(item => item.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

    // Activate the selected tab
    const tabBtn = document.querySelector(`.tab-btn[data-tab="${tab}"]`);
    const dropdownItem = document.querySelector(`.dropdown-item[data-tab="${tab}"]`);

    if (tabBtn) {
        tabBtn.classList.add('active');
    }
    if (dropdownItem) {
        dropdownItem.classList.add('active');
    }

    const tabContent = document.getElementById(`${tab}-tab`);
    if (tabContent) {
        tabContent.classList.add('active');
    }
}

// Dropdown toggle function (called from HTML onclick)
function toggleDropdown(dropdownId) {
    const dropdown = document.getElementById(`${dropdownId}-dropdown`);
    const toggle = event.currentTarget;

    // Close other dropdowns
    document.querySelectorAll('.dropdown-menu').forEach(menu => {
        if (menu !== dropdown) {
            menu.classList.remove('show');
        }
    });
    document.querySelectorAll('.dropdown-toggle').forEach(t => {
        if (t !== toggle) {
            t.classList.remove('open');
        }
    });

    // Toggle current dropdown
    dropdown.classList.toggle('show');
    toggle.classList.toggle('open');

    // Prevent event from bubbling to document click handler
    event.stopPropagation();
}

// Tab selection function (called from HTML onclick)
function selectTab(tabName) {
    switchTab(tabName);
    event.stopPropagation();
}

// Pagination helper functions
function paginateArray(array, page, itemsPerPage) {
    const startIndex = (page - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return array.slice(startIndex, endIndex);
}

function createPagination(type, totalItems) {
    const state = pagination[type];
    state.totalPages = Math.ceil(totalItems / state.itemsPerPage) || 1;

    // Ensure current page is within bounds
    if (state.currentPage > state.totalPages) {
        state.currentPage = state.totalPages;
    }
    if (state.currentPage < 1) {
        state.currentPage = 1;
    }

    const html = `
        <div class="pagination">
            <button class="pagination-btn" onclick="changePage('${type}', 1)" ${state.currentPage === 1 ? 'disabled' : ''}>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M11.854 3.646a.5.5 0 0 1 0 .708L8.207 8l3.647 3.646a.5.5 0 0 1-.708.708l-4-4a.5.5 0 0 1 0-.708l4-4a.5.5 0 0 1 .708 0zM4.5 1a.5.5 0 0 0-.5.5v13a.5.5 0 0 0 1 0v-13a.5.5 0 0 0-.5-.5z"/>
                </svg>
            </button>
            <button class="pagination-btn" onclick="changePage('${type}', ${state.currentPage - 1})" ${state.currentPage === 1 ? 'disabled' : ''}>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"/>
                </svg>
            </button>
            <span class="pagination-info">
                Page ${state.currentPage} of ${state.totalPages} (${totalItems} items)
            </span>
            <button class="pagination-btn" onclick="changePage('${type}', ${state.currentPage + 1})" ${state.currentPage === state.totalPages ? 'disabled' : ''}>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"/>
                </svg>
            </button>
            <button class="pagination-btn" onclick="changePage('${type}', ${state.totalPages})" ${state.currentPage === state.totalPages ? 'disabled' : ''}>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M4.146 3.646a.5.5 0 0 0 0 .708L7.793 8l-3.647 3.646a.5.5 0 0 0 .708.708l4-4a.5.5 0 0 0 0-.708l-4-4a.5.5 0 0 0-.708 0zM11.5 1a.5.5 0 0 1 .5.5v13a.5.5 0 0 1-1 0v-13a.5.5 0 0 1 .5-.5z"/>
                </svg>
            </button>
            <select class="pagination-select" onchange="changeItemsPerPage('${type}', this.value)">
                <option value="12" ${state.itemsPerPage === 12 ? 'selected' : ''}>12 per page</option>
                <option value="24" ${state.itemsPerPage === 24 ? 'selected' : ''}>24 per page</option>
                <option value="48" ${state.itemsPerPage === 48 ? 'selected' : ''}>48 per page</option>
                <option value="96" ${state.itemsPerPage === 96 ? 'selected' : ''}>96 per page</option>
            </select>
        </div>
    `;

    return html;
}

function changePage(type, newPage) {
    const state = pagination[type];
    state.currentPage = Math.max(1, Math.min(newPage, state.totalPages));

    if (type === 'nodes') {
        updateNodesView();
    } else if (type === 'runs') {
        updateRunsView();
    }
}

function changeItemsPerPage(type, newValue) {
    const state = pagination[type];
    state.itemsPerPage = parseInt(newValue);
    state.currentPage = 1; // Reset to first page

    if (type === 'nodes') {
        updateNodesView();
    } else if (type === 'runs') {
        updateRunsView();
    }
}

// Data Fetching
async function fetchAndUpdate() {
    try {
        // Fetch cluster stats
        const statsResponse = await fetch(`${API_BASE}/cluster/stats`);
        if (!statsResponse.ok) throw new Error(`HTTP ${statsResponse.status}`);
        clusterData.stats = await statsResponse.json();

        // Fetch nodes
        const nodesResponse = await fetch(`${API_BASE}/nodes`);
        if (!nodesResponse.ok) throw new Error(`HTTP ${nodesResponse.status}`);
        clusterData.nodes = await nodesResponse.json();
        clusterData.allNodes = clusterData.nodes;

        // Fetch runs
        const runsResponse = await fetch(`${API_BASE}/runs`);
        if (!runsResponse.ok) throw new Error(`HTTP ${runsResponse.status}`);
        clusterData.runs = await runsResponse.json();
        clusterData.allRuns = clusterData.runs;

        clearError();
        updateDashboard();

    } catch (error) {
        showError(`Failed to fetch data: ${error.message}`);
    }
}

function updateDashboard() {
    updateOverview();
    updateNodesView();
    updateRunsView();
    updateAllocationsView();

    // Update cost view if it's active
    if (document.getElementById('cost-tab').classList.contains('active')) {
        updateCostView();
    }

    // Update scheduler view if it's active
    if (document.getElementById('scheduler-tab')?.classList.contains('active')) {
        updateSchedulerView();
    }

    // Update run detail view if it's active
    if (clusterData.currentRunId && document.getElementById('run-detail-tab').classList.contains('active')) {
        updateRunDetailView();
    }

    // Update node detail view if it's active
    if (clusterData.currentNodeId && document.getElementById('node-detail-tab').classList.contains('active')) {
        updateNodeDetailView();
    }
}

// Overview Tab
function updateOverview() {
    if (!clusterData.stats) return;

    const stats = clusterData.stats;

    // Update stat cards
    document.getElementById('stat-nodes').textContent = stats.nodes.total;
    document.getElementById('stat-nodes-detail').textContent = `${stats.nodes.healthy} healthy`;

    document.getElementById('stat-gpus').textContent = stats.gpus.total;
    document.getElementById('stat-gpus-detail').textContent = `${stats.gpus.available} available`;

    const activeRuns = stats.runs.by_status.running || 0;
    const pendingRuns = stats.runs.by_status.pending || 0;
    document.getElementById('stat-runs').textContent = activeRuns;
    document.getElementById('stat-runs-detail').textContent = `${pendingRuns} pending`;

    const utilization = stats.gpus.total > 0
        ? Math.round((stats.gpus.allocated / stats.gpus.total) * 100)
        : 0;
    document.getElementById('stat-utilization').textContent = `${utilization}%`;
    document.getElementById('stat-utilization-detail').textContent =
        `${stats.gpus.allocated} / ${stats.gpus.total} allocated`;

    // Update provider distribution
    updateProviderStats();

    // Update GPU types distribution
    updateGPUTypes(stats.gpus.by_type);

    // Update runs overview
    updateRunsOverview();
}

function updateProviderStats() {
    const container = document.getElementById('provider-stats-grid');

    // Calculate provider stats from nodes
    const providerStats = {};
    clusterData.nodes.forEach(node => {
        const provider = node.provider || 'on-premise';
        if (!providerStats[provider]) {
            providerStats[provider] = { nodes: 0, gpus: 0 };
        }
        providerStats[provider].nodes++;
        providerStats[provider].gpus += node.gpu_count;
    });

    if (Object.keys(providerStats).length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No providers found</p></div>';
        return;
    }

    container.innerHTML = Object.entries(providerStats).map(([provider, data]) => `
        <div class="gpu-type-card">
            <div class="gpu-type-name">
                <span class="provider-badge ${getProviderClass(provider)}">${provider}</span>
            </div>
            <div class="gpu-type-stats">
                <span>${data.nodes} ${data.nodes === 1 ? 'node' : 'nodes'}</span>
                <span class="gpu-type-available">${data.gpus} GPUs</span>
            </div>
        </div>
    `).join('');
}

function updateGPUTypes(gpuTypes) {
    const container = document.getElementById('gpu-types-grid');

    if (!gpuTypes || Object.keys(gpuTypes).length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No GPU types found</p></div>';
        return;
    }

    container.innerHTML = Object.entries(gpuTypes).map(([type, data]) => `
        <div class="gpu-type-card">
            <div class="gpu-type-name">${type}</div>
            <div class="gpu-type-stats">
                <span>${data.total} total</span>
                <span class="gpu-type-available">${data.available} available</span>
            </div>
        </div>
    `).join('');
}

function updateRunsOverview() {
    const container = document.getElementById('runs-overview');
    const runningRuns = clusterData.runs.filter(r => r.status === 'running').slice(0, 5);

    if (runningRuns.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>No active runs</p>
                <small>Start a run to see it here</small>
            </div>
        `;
        return;
    }

    container.innerHTML = runningRuns.map(run => `
        <div class="run-overview-item">
            <div class="run-overview-info">
                <div class="run-overview-name">${run.name}</div>
                <div class="run-overview-detail">
                    ${run.owner} • ${run.total_gpu_count} GPUs • Priority ${run.priority}
                </div>
            </div>
            <div class="run-badge ${run.status}">${run.status}</div>
        </div>
    `).join('');
}

// Nodes Tab
function updateNodesView() {
    const container = document.getElementById('nodes-grid');

    // Update provider filter dropdown
    updateProviderFilter();

    if (clusterData.nodes.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg fill="currentColor" viewBox="0 0 16 16">
                    <path d="M2 4a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V4z"/>
                </svg>
                <p>No nodes registered</p>
                <small>Click "Setup Demo" to create demo nodes</small>
            </div>
        `;
        return;
    }

    // Get paginated nodes
    const paginatedNodes = paginateArray(
        clusterData.nodes,
        pagination.nodes.currentPage,
        pagination.nodes.itemsPerPage
    );

    // Create pagination controls
    const paginationHtml = createPagination('nodes', clusterData.nodes.length);

    container.innerHTML = paginationHtml + '<div class="items-grid">' + paginatedNodes.map(node => {
        const statusClass = node.status === 'healthy' ? 'healthy' : 'offline';
        const sysMetrics = node.system_metrics || {};

        return `
            <div class="node-card clickable" onclick="showNodeDetail('${node.node_id}')">
                <div class="node-header">
                    <div>
                        <div class="node-title">${node.node_id}</div>
                        <div class="node-hostname">${node.hostname}</div>
                        <div class="node-provider-info">
                            <span class="provider-badge ${getProviderClass(node.provider)}">${node.provider || 'On-Premise'}</span>
                            ${node.location ? `<span style="margin-left: 8px;">📍 ${node.location}</span>` : ''}
                        </div>
                    </div>
                    <div class="node-status ${statusClass}">${node.status}</div>
                </div>

                <!-- System Metrics -->
                <div class="node-system-metrics">
                    <div class="metric-row">
                        <div class="metric-col">
                            <div class="metric-label-sm">CPU</div>
                            <div class="metric-value-sm">${sysMetrics.cpu_utilization?.toFixed(1) || 0}%</div>
                            <div class="progress-bar-sm">
                                <div class="progress-fill" style="width: ${sysMetrics.cpu_utilization || 0}%"></div>
                            </div>
                        </div>
                        <div class="metric-col">
                            <div class="metric-label-sm">RAM</div>
                            <div class="metric-value-sm">${sysMetrics.ram_used_percent?.toFixed(1) || 0}%</div>
                            <div class="progress-bar-sm">
                                <div class="progress-fill" style="width: ${sysMetrics.ram_used_percent || 0}%"></div>
                            </div>
                        </div>
                        <div class="metric-col">
                            <div class="metric-label-sm">Network</div>
                            <div class="metric-value-sm">↓${sysMetrics.network_rx_mbps?.toFixed(0) || 0} ↑${sysMetrics.network_tx_mbps?.toFixed(0) || 0} MB/s</div>
                        </div>
                    </div>
                </div>

                <!-- GPUs -->
                <div class="node-gpus">
                    ${node.gpus.map(gpu => {
                        const metrics = gpu.metrics || {};
                        return `
                        <div class="gpu-item">
                            <div class="gpu-item-header">
                                <div class="gpu-name">GPU ${gpu.id}: ${gpu.type}</div>
                                <div class="gpu-status ${gpu.allocated_to ? 'allocated' : 'available'}">
                                    ${gpu.allocated_to ? 'Allocated' : 'Available'}
                                </div>
                            </div>
                            ${gpu.allocated_to ? `
                                <div class="gpu-allocation">→ ${gpu.allocated_to}</div>
                            ` : ''}

                            <div class="gpu-metrics-grid">
                                <div class="gpu-metric">
                                    <span class="gpu-metric-label">Util</span>
                                    <span class="gpu-metric-value">${metrics.utilization?.toFixed(0) || 0}%</span>
                                    <div class="progress-bar-tiny">
                                        <div class="progress-fill" style="width: ${metrics.utilization || 0}%"></div>
                                    </div>
                                </div>
                                <div class="gpu-metric">
                                    <span class="gpu-metric-label">Mem</span>
                                    <span class="gpu-metric-value">${metrics.memory_used_percent?.toFixed(0) || 0}%</span>
                                    <div class="progress-bar-tiny">
                                        <div class="progress-fill" style="width: ${metrics.memory_used_percent || 0}%"></div>
                                    </div>
                                </div>
                                <div class="gpu-metric">
                                    <span class="gpu-metric-label">Temp</span>
                                    <span class="gpu-metric-value">${metrics.temperature?.toFixed(0) || 0}°C</span>
                                </div>
                                <div class="gpu-metric">
                                    <span class="gpu-metric-label">Power</span>
                                    <span class="gpu-metric-value">${metrics.power_draw?.toFixed(0) || 0}W</span>
                                </div>
                            </div>
                        </div>
                    `}).join('')}
                </div>
            </div>
        `;
    }).join('') + '</div>' + paginationHtml;
}

// Runs Tab
function updateRunsView() {
    const container = document.getElementById('runs-grid');

    // Update owner filter dropdown
    updateOwnerFilter();

    if (clusterData.runs.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg fill="currentColor" viewBox="0 0 16 16">
                    <path d="M2.5 8a5.5 5.5 0 018.25-4.764.5.5 0 00.5-.866A6.5 6.5 0 1014.5 8a.5.5 0 00-1 0 5.5 5.5 0 11-11 0z"/>
                </svg>
                <p>No runs found</p>
                <small>Create a run to get started</small>
            </div>
        `;
        return;
    }

    // Get paginated runs
    const paginatedRuns = paginateArray(
        clusterData.runs,
        pagination.runs.currentPage,
        pagination.runs.itemsPerPage
    );

    // Create pagination controls
    const paginationHtml = createPagination('runs', clusterData.runs.length);

    container.innerHTML = paginationHtml + '<div class="items-grid">' + paginatedRuns.map(run => {
        const metrics = run.training_metrics || {};
        return `
        <div class="run-card clickable" onclick="showRunDetail('${run.run_id}')">
            <div class="run-info">
                <h3>${run.name}</h3>
                <div class="run-meta">
                    <span>ID: ${run.run_id}</span>
                    <span>Owner: ${run.owner}</span>
                    <span>Type: ${run.workload_type}</span>
                    <span>Priority: ${run.priority}</span>
                </div>
                ${run.status === 'running' && metrics.current_epoch ? `
                    <div class="run-training-metrics">
                        <span>Epoch: ${metrics.current_epoch}/${metrics.total_epochs || '?'}</span>
                        <span>Loss: ${metrics.loss?.toFixed(4) || 'N/A'}</span>
                        <span>LR: ${metrics.learning_rate?.toExponential(2) || 'N/A'}</span>
                    </div>
                ` : ''}
            </div>
            <div class="run-stat">
                <div class="run-stat-label">GPUs</div>
                <div class="run-stat-value">${run.total_gpu_count || 0}</div>
            </div>
            <div class="run-stat">
                <div class="run-stat-label">Cost</div>
                <div class="run-stat-value">$${run.cost.total_cost.toFixed(2)}</div>
            </div>
            <div class="run-stat">
                <div class="run-stat-label">GPU Hrs</div>
                <div class="run-stat-value">${run.gpu_hours?.toFixed(1) || 0}</div>
            </div>
            <div class="run-badge ${run.status}">${run.status}</div>
            <div class="run-actions" onclick="event.stopPropagation()">
                ${getRunActions(run)}
            </div>
        </div>
        `}).join('') + '</div>' + paginationHtml;
}

function getRunActions(run) {
    switch (run.status) {
        case 'pending':
            return `<button class="btn-action btn-start" onclick="startRun('${run.run_id}')">Start</button>`;
        case 'running':
            return `
                <button class="btn-action btn-complete" onclick="completeRun('${run.run_id}')">Complete</button>
                <button class="btn-action btn-stop" onclick="stopRun('${run.run_id}')">Stop</button>
            `;
        default:
            return '';
    }
}

function updateOwnerFilter() {
    const select = document.getElementById('filter-owner');
    const owners = [...new Set(clusterData.allRuns.map(r => r.owner))];

    const currentValue = select.value;
    select.innerHTML = '<option value="">All Owners</option>' +
        owners.map(owner => `<option value="${owner}">${owner}</option>`).join('');
    select.value = currentValue;
}

function updateProviderFilter() {
    const select = document.getElementById('filter-provider');
    const providers = [...new Set(clusterData.allNodes.map(n => n.provider || 'on-premise'))];

    const currentValue = select.value;
    select.innerHTML = '<option value="">All Providers</option>' +
        providers.map(provider => `<option value="${provider}">${provider}</option>`).join('');
    select.value = currentValue;
}

// Run Actions
async function startRun(runId) {
    try {
        const response = await fetch(`${API_BASE}/runs/${runId}/start`, {
            method: 'POST'
        });
        if (!response.ok) throw new Error('Failed to start run');
        await fetchAndUpdate();
    } catch (error) {
        showError(`Error starting run: ${error.message}`);
    }
}

async function stopRun(runId) {
    try {
        const response = await fetch(`${API_BASE}/runs/${runId}/stop`, {
            method: 'POST'
        });
        if (!response.ok) throw new Error('Failed to stop run');
        await fetchAndUpdate();
    } catch (error) {
        showError(`Error stopping run: ${error.message}`);
    }
}

async function completeRun(runId) {
    try {
        const response = await fetch(`${API_BASE}/runs/${runId}/complete`, {
            method: 'POST'
        });
        if (!response.ok) throw new Error('Failed to complete run');
        await fetchAndUpdate();
    } catch (error) {
        showError(`Error completing run: ${error.message}`);
    }
}

// Filter Functions
function filterRuns() {
    const statusFilter = document.getElementById('filter-status').value;
    const ownerFilter = document.getElementById('filter-owner').value;

    clusterData.runs = clusterData.allRuns.filter(run => {
        const matchesStatus = !statusFilter || run.status === statusFilter;
        const matchesOwner = !ownerFilter || run.owner === ownerFilter;
        return matchesStatus && matchesOwner;
    });

    updateRunsView();
}

function filterNodes() {
    const providerFilter = document.getElementById('filter-provider').value;

    clusterData.nodes = clusterData.allNodes.filter(node => {
        const matchesProvider = !providerFilter || node.provider === providerFilter;
        return matchesProvider;
    });

    updateNodesView();
}

// Allocations Tab
function updateAllocationsView() {
    const container = document.getElementById('allocation-matrix');

    if (clusterData.nodes.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>No allocation data</p>
            </div>
        `;
        return;
    }

    // Build allocation matrix
    const allocations = [];
    clusterData.nodes.forEach(node => {
        node.gpus.forEach(gpu => {
            if (gpu.allocated_to) {
                allocations.push({
                    node: node.node_id,
                    gpu: `GPU ${gpu.gpu_id}`,
                    type: gpu.gpu_type,
                    run: gpu.allocated_to
                });
            }
        });
    });

    if (allocations.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>No GPUs currently allocated</p>
                <small>All resources are available</small>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <table class="allocation-table">
            <thead>
                <tr>
                    <th>Node</th>
                    <th>GPU</th>
                    <th>Type</th>
                    <th>Allocated To</th>
                </tr>
            </thead>
            <tbody>
                ${allocations.map(alloc => `
                    <tr>
                        <td>${alloc.node}</td>
                        <td>${alloc.gpu}</td>
                        <td>${alloc.type}</td>
                        <td><span class="allocation-chip">${alloc.run}</span></td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// Demo Setup
async function setupDemoCluster() {
    try {
        const response = await fetch(`${API_BASE}/demo/setup`, {
            method: 'POST'
        });
        if (!response.ok) throw new Error('Failed to setup demo');
        await fetchAndUpdate();
    } catch (error) {
        showError(`Error setting up demo: ${error.message}`);
    }
}

// Error Handling
function showError(message) {
    document.getElementById('error-container').innerHTML =
        `<div class="error">Error: ${message}</div>`;
    document.getElementById('status').textContent = 'Offline';
    document.getElementById('status').style.background = '#ef4444';
    document.getElementById('status').style.boxShadow = '0 0 20px rgba(239, 68, 68, 0.3)';
}

function clearError() {
    document.getElementById('error-container').innerHTML = '';
    document.getElementById('status').textContent = 'Live';
    document.getElementById('status').style.background = '#10b981';
    document.getElementById('status').style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.3)';
}

// Run Detail View
function showRunDetail(runId) {
    clusterData.currentRunId = runId;

    // Hide runs tab, show detail tab
    document.getElementById('runs-tab').classList.remove('active');
    document.getElementById('run-detail-tab').classList.add('active');

    // Update detail view
    updateRunDetailView();
}

function showRunsList() {
    clusterData.currentRunId = null;

    // Hide detail tab, show runs tab
    document.getElementById('run-detail-tab').classList.remove('active');
    document.getElementById('runs-tab').classList.add('active');
}

function updateRunDetailView() {
    const run = clusterData.allRuns.find(r => r.run_id === clusterData.currentRunId);
    if (!run) {
        showRunsList();
        return;
    }

    // Update title
    document.getElementById('run-detail-title').textContent = run.name;

    // Update header
    updateRunDetailHeader(run);

    // Update progress
    updateRunDetailProgress(run);

    // Update charts
    updateRunDetailCharts(run);

    // Update GPUs
    updateRunDetailGPUs(run);

    // Update cost
    updateRunDetailCost(run);
}

function updateRunDetailHeader(run) {
    const container = document.getElementById('run-detail-header');
    const metrics = run.training_metrics || {};

    container.innerHTML = `
        <div class="run-detail-info">
            <div class="run-detail-name">${run.name}</div>
            <div class="run-detail-meta">
                <div class="run-detail-meta-item">
                    <div class="run-detail-meta-label">Run ID</div>
                    <div class="run-detail-meta-value">${run.run_id}</div>
                </div>
                <div class="run-detail-meta-item">
                    <div class="run-detail-meta-label">Owner</div>
                    <div class="run-detail-meta-value">${run.owner}</div>
                </div>
                <div class="run-detail-meta-item">
                    <div class="run-detail-meta-label">Type</div>
                    <div class="run-detail-meta-value">${run.workload_type}</div>
                </div>
            </div>
        </div>
        <div class="run-stat">
            <div class="run-stat-label">Priority</div>
            <div class="run-stat-value">${run.priority}</div>
        </div>
        <div class="run-stat">
            <div class="run-stat-label">GPUs</div>
            <div class="run-stat-value">${run.total_gpu_count || 0}</div>
        </div>
        <div class="run-stat">
            <div class="run-stat-label">Status</div>
            <div class="run-badge ${run.status}">${run.status}</div>
        </div>
    `;
}

function updateRunDetailProgress(run) {
    const container = document.getElementById('run-detail-progress');
    const metrics = run.training_metrics || {};

    container.innerHTML = `
        <div class="progress-metric-grid">
            <div class="progress-metric">
                <div class="progress-metric-label">Current Epoch</div>
                <div class="progress-metric-value">${metrics.current_epoch || 0}</div>
                <div class="progress-metric-detail">of ${metrics.total_epochs || 'N/A'} total</div>
                ${metrics.total_epochs ? `
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${((metrics.current_epoch || 0) / metrics.total_epochs) * 100}%"></div>
                    </div>
                ` : ''}
            </div>
            <div class="progress-metric">
                <div class="progress-metric-label">Loss</div>
                <div class="progress-metric-value">${metrics.loss?.toFixed(4) || 'N/A'}</div>
                <div class="progress-metric-detail">Training loss</div>
            </div>
            <div class="progress-metric">
                <div class="progress-metric-label">Learning Rate</div>
                <div class="progress-metric-value">${metrics.learning_rate?.toExponential(2) || 'N/A'}</div>
                <div class="progress-metric-detail">Current LR</div>
            </div>
            <div class="progress-metric">
                <div class="progress-metric-label">Validation Accuracy</div>
                <div class="progress-metric-value">${metrics.validation_accuracy ? (metrics.validation_accuracy * 100).toFixed(1) + '%' : 'N/A'}</div>
                <div class="progress-metric-detail">Val accuracy</div>
            </div>
            <div class="progress-metric">
                <div class="progress-metric-label">Throughput</div>
                <div class="progress-metric-value">${metrics.throughput?.toFixed(0) || 'N/A'}</div>
                <div class="progress-metric-detail">samples/sec</div>
            </div>
            <div class="progress-metric">
                <div class="progress-metric-label">Step Time</div>
                <div class="progress-metric-value">${metrics.step_time?.toFixed(2) || 'N/A'}s</div>
                <div class="progress-metric-detail">per iteration</div>
            </div>
        </div>
    `;
}

function updateRunDetailCharts(run) {
    const metrics = run.training_metrics || {};

    // For now, create simple mock historical data based on current metrics
    // In a real system, you'd store historical metrics
    const epochs = [];
    const lossData = [];
    const lrData = [];

    if (metrics.current_epoch) {
        for (let i = 0; i <= metrics.current_epoch; i++) {
            epochs.push(i);
            // Simulate decreasing loss
            lossData.push(2.5 * Math.pow(0.9, i));
            // Simulate decaying learning rate
            lrData.push(0.001 * Math.pow(0.95, i));
        }
    }

    // Destroy existing charts
    if (lossChart) {
        lossChart.destroy();
    }
    if (lrChart) {
        lrChart.destroy();
    }

    // Create loss chart
    const lossCtx = document.getElementById('loss-chart');
    if (lossCtx) {
        lossChart = new Chart(lossCtx, {
            type: 'line',
            data: {
                labels: epochs,
                datasets: [{
                    label: 'Training Loss',
                    data: lossData,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: '#e2e8f0' }
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: 'Epoch', color: '#94a3b8' },
                        ticks: { color: '#94a3b8' },
                        grid: { color: '#334155' }
                    },
                    y: {
                        title: { display: true, text: 'Loss', color: '#94a3b8' },
                        ticks: { color: '#94a3b8' },
                        grid: { color: '#334155' }
                    }
                }
            }
        });
    }

    // Create learning rate chart
    const lrCtx = document.getElementById('lr-chart');
    if (lrCtx) {
        lrChart = new Chart(lrCtx, {
            type: 'line',
            data: {
                labels: epochs,
                datasets: [{
                    label: 'Learning Rate',
                    data: lrData,
                    borderColor: '#8b5cf6',
                    backgroundColor: 'rgba(139, 92, 246, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: '#e2e8f0' }
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: 'Epoch', color: '#94a3b8' },
                        ticks: { color: '#94a3b8' },
                        grid: { color: '#334155' }
                    },
                    y: {
                        title: { display: true, text: 'Learning Rate', color: '#94a3b8' },
                        ticks: { color: '#94a3b8' },
                        grid: { color: '#334155' }
                    }
                }
            }
        });
    }
}

function updateRunDetailGPUs(run) {
    const container = document.getElementById('run-detail-gpus');

    // Find allocated GPUs for this run
    const allocatedGPUs = [];
    clusterData.nodes.forEach(node => {
        node.gpus.forEach(gpu => {
            if (gpu.allocated_to === run.run_id) {
                allocatedGPUs.push({
                    node: node.node_id,
                    gpu: gpu,
                    metrics: gpu.metrics || {}
                });
            }
        });
    });

    if (allocatedGPUs.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>No GPUs allocated to this run</p>
            </div>
        `;
        return;
    }

    container.innerHTML = allocatedGPUs.map(({ node, gpu, metrics }) => `
        <div class="run-detail-gpu-card">
            <div class="run-detail-gpu-header">
                <div>
                    <div class="run-detail-gpu-name">GPU ${gpu.id}: ${gpu.type}</div>
                    <div class="run-detail-gpu-node">${node}</div>
                </div>
            </div>
            <div class="run-detail-gpu-metrics">
                <div class="progress-metric">
                    <div class="progress-metric-label">Utilization</div>
                    <div class="progress-metric-value">${metrics.utilization?.toFixed(1) || 0}%</div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${metrics.utilization || 0}%"></div>
                    </div>
                </div>
                <div class="progress-metric">
                    <div class="progress-metric-label">Memory</div>
                    <div class="progress-metric-value">${metrics.memory_used_percent?.toFixed(1) || 0}%</div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${metrics.memory_used_percent || 0}%"></div>
                    </div>
                </div>
                <div class="progress-metric">
                    <div class="progress-metric-label">Temperature</div>
                    <div class="progress-metric-value">${metrics.temperature?.toFixed(0) || 0}°C</div>
                    <div class="progress-metric-detail">${metrics.fan_speed?.toFixed(0) || 0}% fan</div>
                </div>
                <div class="progress-metric">
                    <div class="progress-metric-label">Power</div>
                    <div class="progress-metric-value">${metrics.power_draw?.toFixed(0) || 0}W</div>
                    <div class="progress-metric-detail">${metrics.clock_speed || 0} MHz</div>
                </div>
            </div>
        </div>
    `).join('');
}

function updateRunDetailCost(run) {
    const container = document.getElementById('run-detail-cost');
    const cost = run.cost || { total_cost: 0 };
    const gpuHours = run.gpu_hours || 0;
    const gpuCount = run.total_gpu_count || 0;
    const runtimeHours = gpuCount > 0 ? gpuHours / gpuCount : 0;
    const costPerHour = runtimeHours > 0 ? cost.total_cost / runtimeHours : 0;

    container.innerHTML = `
        <div class="cost-grid">
            <div class="cost-item">
                <div class="cost-label">Total Cost</div>
                <div class="cost-value">$${cost.total_cost.toFixed(2)}</div>
                <div class="cost-detail">Current spend</div>
            </div>
            <div class="cost-item">
                <div class="cost-label">GPU Hours</div>
                <div class="cost-value">${gpuHours.toFixed(1)}</div>
                <div class="cost-detail">${gpuCount} GPUs × ${runtimeHours.toFixed(1)}h</div>
            </div>
            <div class="cost-item">
                <div class="cost-label">Cost Rate</div>
                <div class="cost-value">$${costPerHour.toFixed(2)}/h</div>
                <div class="cost-detail">Per runtime hour</div>
            </div>
            <div class="cost-item">
                <div class="cost-label">Estimated Final</div>
                <div class="cost-value">$${(cost.total_cost * 1.5).toFixed(2)}</div>
                <div class="cost-detail">If completed</div>
            </div>
        </div>
    `;
}

// Node Detail View
function showNodeDetail(nodeId) {
    clusterData.currentNodeId = nodeId;

    // Hide nodes tab, show detail tab
    document.getElementById('nodes-tab').classList.remove('active');
    document.getElementById('node-detail-tab').classList.add('active');

    // Update detail view
    updateNodeDetailView();
}

function showNodesList() {
    clusterData.currentNodeId = null;

    // Hide detail tab, show nodes tab
    document.getElementById('node-detail-tab').classList.remove('active');
    document.getElementById('nodes-tab').classList.add('active');
}

function updateNodeDetailView() {
    const node = clusterData.nodes.find(n => n.node_id === clusterData.currentNodeId);
    if (!node) {
        showNodesList();
        return;
    }

    // Update title
    document.getElementById('node-detail-title').textContent = node.node_id;

    // Update header
    updateNodeDetailHeader(node);

    // Update system metrics
    updateNodeDetailSystem(node);

    // Update charts
    updateNodeDetailCharts(node);

    // Update GPUs
    updateNodeDetailGPUs(node);

    // Update allocations
    updateNodeDetailAllocations(node);
}

function updateNodeDetailHeader(node) {
    const container = document.getElementById('node-detail-header');
    const statusClass = node.status === 'healthy' ? 'healthy' : 'offline';

    container.innerHTML = `
        <div class="node-detail-info">
            <div class="node-detail-name">${node.node_id}</div>
            <div class="node-detail-hostname">${node.hostname}</div>
            <div class="node-detail-meta">
                <div class="node-detail-meta-item">
                    <div class="node-detail-meta-label">Provider</div>
                    <div class="node-detail-meta-value">
                        <span class="provider-badge ${getProviderClass(node.provider)}">${node.provider || 'On-Premise'}</span>
                    </div>
                </div>
                <div class="node-detail-meta-item">
                    <div class="node-detail-meta-label">Location</div>
                    <div class="node-detail-meta-value">${node.location || 'N/A'}</div>
                </div>
            </div>
        </div>
        <div class="run-stat">
            <div class="run-stat-label">Status</div>
            <div class="node-status ${statusClass}">${node.status}</div>
        </div>
        <div class="run-stat">
            <div class="run-stat-label">Total GPUs</div>
            <div class="run-stat-value">${node.gpu_count}</div>
        </div>
        <div class="run-stat">
            <div class="run-stat-label">Available</div>
            <div class="run-stat-value">${node.gpus_available}</div>
        </div>
    `;
}

function updateNodeDetailSystem(node) {
    const container = document.getElementById('node-detail-system');
    const metrics = node.system_metrics || {};

    container.innerHTML = `
        <div class="system-metric-grid">
            <div class="system-metric">
                <div class="system-metric-label">CPU Utilization</div>
                <div class="system-metric-value">${metrics.cpu_utilization?.toFixed(1) || 0}%</div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${metrics.cpu_utilization || 0}%"></div>
                </div>
            </div>
            <div class="system-metric">
                <div class="system-metric-label">RAM Usage</div>
                <div class="system-metric-value">${metrics.ram_used_percent?.toFixed(1) || 0}%</div>
                <div class="system-metric-detail">${metrics.ram_total_gb || 0} GB total</div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${metrics.ram_used_percent || 0}%"></div>
                </div>
            </div>
            <div class="system-metric">
                <div class="system-metric-label">Disk Read</div>
                <div class="system-metric-value">${metrics.disk_read_mbps?.toFixed(0) || 0}</div>
                <div class="system-metric-detail">MB/s</div>
            </div>
            <div class="system-metric">
                <div class="system-metric-label">Disk Write</div>
                <div class="system-metric-value">${metrics.disk_write_mbps?.toFixed(0) || 0}</div>
                <div class="system-metric-detail">MB/s</div>
            </div>
            <div class="system-metric">
                <div class="system-metric-label">Network RX</div>
                <div class="system-metric-value">${metrics.network_rx_mbps?.toFixed(0) || 0}</div>
                <div class="system-metric-detail">MB/s</div>
            </div>
            <div class="system-metric">
                <div class="system-metric-label">Network TX</div>
                <div class="system-metric-value">${metrics.network_tx_mbps?.toFixed(0) || 0}</div>
                <div class="system-metric-detail">MB/s</div>
            </div>
        </div>
    `;
}

function updateNodeDetailCharts(node) {
    const metrics = node.system_metrics || {};

    // Create mock historical data for demonstration
    const timeLabels = [];
    const cpuData = [];
    const ramData = [];
    const networkRxData = [];
    const networkTxData = [];

    for (let i = 20; i >= 0; i--) {
        timeLabels.push(`-${i}s`);
        // Add some variance around current values
        cpuData.push(Math.max(0, Math.min(100, (metrics.cpu_utilization || 50) + (Math.random() - 0.5) * 20)));
        ramData.push(Math.max(0, Math.min(100, (metrics.ram_used_percent || 50) + (Math.random() - 0.5) * 10)));
        networkRxData.push(Math.max(0, (metrics.network_rx_mbps || 500) + (Math.random() - 0.5) * 200));
        networkTxData.push(Math.max(0, (metrics.network_tx_mbps || 500) + (Math.random() - 0.5) * 200));
    }

    // Destroy existing charts
    if (cpuChart) cpuChart.destroy();
    if (ramChart) ramChart.destroy();
    if (networkChart) networkChart.destroy();

    // CPU Chart
    const cpuCtx = document.getElementById('cpu-chart');
    if (cpuCtx) {
        cpuChart = new Chart(cpuCtx, {
            type: 'line',
            data: {
                labels: timeLabels,
                datasets: [{
                    label: 'CPU %',
                    data: cpuData,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#e2e8f0' } }
                },
                scales: {
                    x: {
                        ticks: { color: '#94a3b8' },
                        grid: { color: '#334155' }
                    },
                    y: {
                        min: 0,
                        max: 100,
                        title: { display: true, text: 'CPU %', color: '#94a3b8' },
                        ticks: { color: '#94a3b8' },
                        grid: { color: '#334155' }
                    }
                }
            }
        });
    }

    // RAM Chart
    const ramCtx = document.getElementById('ram-chart');
    if (ramCtx) {
        ramChart = new Chart(ramCtx, {
            type: 'line',
            data: {
                labels: timeLabels,
                datasets: [{
                    label: 'RAM %',
                    data: ramData,
                    borderColor: '#8b5cf6',
                    backgroundColor: 'rgba(139, 92, 246, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#e2e8f0' } }
                },
                scales: {
                    x: {
                        ticks: { color: '#94a3b8' },
                        grid: { color: '#334155' }
                    },
                    y: {
                        min: 0,
                        max: 100,
                        title: { display: true, text: 'RAM %', color: '#94a3b8' },
                        ticks: { color: '#94a3b8' },
                        grid: { color: '#334155' }
                    }
                }
            }
        });
    }

    // Network Chart
    const netCtx = document.getElementById('network-chart');
    if (netCtx) {
        networkChart = new Chart(netCtx, {
            type: 'line',
            data: {
                labels: timeLabels,
                datasets: [
                    {
                        label: 'RX MB/s',
                        data: networkRxData,
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        tension: 0.4
                    },
                    {
                        label: 'TX MB/s',
                        data: networkTxData,
                        borderColor: '#f59e0b',
                        backgroundColor: 'rgba(245, 158, 11, 0.1)',
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#e2e8f0' } }
                },
                scales: {
                    x: {
                        ticks: { color: '#94a3b8' },
                        grid: { color: '#334155' }
                    },
                    y: {
                        title: { display: true, text: 'MB/s', color: '#94a3b8' },
                        ticks: { color: '#94a3b8' },
                        grid: { color: '#334155' }
                    }
                }
            }
        });
    }
}

function updateNodeDetailGPUs(node) {
    const container = document.getElementById('node-detail-gpus');

    container.innerHTML = node.gpus.map(gpu => {
        const metrics = gpu.metrics || {};
        const statusClass = gpu.allocated_to ? 'allocated' : 'available';

        return `
            <div class="node-detail-gpu-card">
                <div class="node-detail-gpu-header">
                    <div>
                        <div class="node-detail-gpu-title">GPU ${gpu.id}</div>
                        <div class="node-detail-gpu-type">${gpu.type}</div>
                    </div>
                    <div class="gpu-status ${statusClass}">
                        ${gpu.allocated_to ? 'Allocated' : 'Available'}
                    </div>
                </div>
                ${gpu.allocated_to ? `
                    <div style="margin-bottom: 12px; font-size: 12px; color: #94a3b8;">
                        → Allocated to: <span style="color: #3b82f6; font-weight: 600;">${gpu.allocated_to}</span>
                    </div>
                ` : ''}
                <div class="node-detail-gpu-metrics">
                    <div class="progress-metric">
                        <div class="progress-metric-label">Utilization</div>
                        <div class="progress-metric-value">${metrics.utilization?.toFixed(1) || 0}%</div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${metrics.utilization || 0}%"></div>
                        </div>
                    </div>
                    <div class="progress-metric">
                        <div class="progress-metric-label">Memory</div>
                        <div class="progress-metric-value">${metrics.memory_used_percent?.toFixed(1) || 0}%</div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${metrics.memory_used_percent || 0}%"></div>
                        </div>
                    </div>
                    <div class="progress-metric">
                        <div class="progress-metric-label">Temperature</div>
                        <div class="progress-metric-value">${metrics.temperature?.toFixed(0) || 0}°C</div>
                        <div class="progress-metric-detail">Fan: ${metrics.fan_speed?.toFixed(0) || 0}%</div>
                    </div>
                    <div class="progress-metric">
                        <div class="progress-metric-label">Power Draw</div>
                        <div class="progress-metric-value">${metrics.power_draw?.toFixed(0) || 0}W</div>
                        <div class="progress-metric-detail">${metrics.clock_speed || 0} MHz</div>
                    </div>
                    <div class="progress-metric">
                        <div class="progress-metric-label">SM Occupancy</div>
                        <div class="progress-metric-value">${metrics.sm_occupancy?.toFixed(1) || 0}%</div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${metrics.sm_occupancy || 0}%"></div>
                        </div>
                    </div>
                    <div class="progress-metric">
                        <div class="progress-metric-label">Memory Bandwidth</div>
                        <div class="progress-metric-value">${metrics.memory_bandwidth?.toFixed(0) || 0}</div>
                        <div class="progress-metric-detail">GB/s</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function updateNodeDetailAllocations(node) {
    const container = document.getElementById('node-detail-allocations');

    // Find all allocations on this node
    const allocations = {};
    node.gpus.forEach(gpu => {
        if (gpu.allocated_to) {
            if (!allocations[gpu.allocated_to]) {
                allocations[gpu.allocated_to] = [];
            }
            allocations[gpu.allocated_to].push(`GPU ${gpu.id}`);
        }
    });

    if (Object.keys(allocations).length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>No GPUs currently allocated on this node</p>
                <small>All GPUs are available</small>
            </div>
        `;
        return;
    }

    container.innerHTML = Object.entries(allocations).map(([runId, gpus]) => {
        const run = clusterData.allRuns.find(r => r.run_id === runId);
        const runName = run ? run.name : runId;

        return `
            <div class="allocation-item">
                <div class="allocation-info">
                    <div class="allocation-run-name">${runName}</div>
                    <div class="allocation-gpu-list">${gpus.join(', ')}</div>
                </div>
                <div class="run-badge ${run?.status || 'unknown'}">${run?.status || 'unknown'}</div>
            </div>
        `;
    }).join('');
}

// Cost Analytics Tab
async function updateCostView() {
    await Promise.all([
        updateBurnRate(),
        updateProviderComparison(),
        updateIdleWaste(),
        updateRecommendations()
    ]);
}

async function updateBurnRate() {
    try {
        const response = await fetch(`${API_BASE}/cost/burn-rate`);
        if (!response.ok) throw new Error('Failed to fetch burn rate');
        const data = await response.json();

        const container = document.getElementById('cost-burn-rate');
        
        container.innerHTML = `
            <div class="burn-rate-card">
                <div class="burn-rate-label">Hourly Burn Rate</div>
                <div class="burn-rate-value">$${data.hourly.toFixed(2)}</div>
                <div class="burn-rate-detail">${data.active_run_count} active runs</div>
            </div>
            <div class="burn-rate-card">
                <div class="burn-rate-label">Daily Burn Rate</div>
                <div class="burn-rate-value">$${data.daily.toFixed(2)}</div>
                <div class="burn-rate-detail">$${(data.daily * 7).toFixed(2)}/week</div>
            </div>
            <div class="burn-rate-card">
                <div class="burn-rate-label">Monthly Projection</div>
                <div class="burn-rate-value">$${data.monthly.toFixed(2)}</div>
                <div class="burn-rate-detail">Based on current usage</div>
            </div>
        `;
    } catch (error) {
        console.error('Error updating burn rate:', error);
    }
}

async function updateProviderComparison() {
    try {
        const response = await fetch(`${API_BASE}/cost/provider-comparison`);
        if (!response.ok) throw new Error('Failed to fetch provider comparison');
        const data = await response.json();

        const container = document.getElementById('cost-provider-comparison');
        
        if (data.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>No GPU types to compare</p></div>';
            return;
        }

        container.innerHTML = `
            <table class="comparison-table">
                <thead>
                    <tr>
                        <th>GPU Type</th>
                        <th>Cheapest Provider</th>
                        <th>Most Expensive</th>
                        <th>Max Savings</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map(item => `
                        <tr>
                            <td><strong>${item.gpu_type}</strong></td>
                            <td>
                                <span class="provider-badge ${getProviderClass(item.cheapest.provider)}">
                                    ${item.cheapest.provider}
                                </span>
                                <span class="price-cell price-best">$${item.cheapest.rate}/hr</span>
                            </td>
                            <td>
                                <span class="provider-badge ${getProviderClass(item.most_expensive.provider)}">
                                    ${item.most_expensive.provider}
                                </span>
                                <span class="price-cell price-worst">$${item.most_expensive.rate}/hr</span>
                            </td>
                            <td>
                                <span class="savings-badge">
                                    $${item.max_savings_per_hour}/hr (${item.max_savings_percent}%)
                                </span>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        console.error('Error updating provider comparison:', error);
    }
}

async function updateIdleWaste() {
    try {
        const response = await fetch(`${API_BASE}/cost/idle-waste`);
        if (!response.ok) throw new Error('Failed to fetch idle waste');
        const data = await response.json();

        const container = document.getElementById('cost-idle-waste');
        
        if (data.idle_gpu_count === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div style="font-size: 48px; margin-bottom: 16px;">✅</div>
                    <p>No idle GPUs detected</p>
                    <small>All allocated GPUs are being utilized efficiently</small>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="waste-summary">
                <div class="waste-summary-text">
                    <div class="waste-summary-title">Monthly Waste from Idle GPUs</div>
                    <div class="waste-summary-value">$${data.waste_per_month.toFixed(2)}</div>
                </div>
            </div>
            <div class="waste-gpu-list">
                ${data.idle_gpus.map(gpu => `
                    <div class="waste-gpu-item">
                        <div class="waste-gpu-info">
                            <div class="waste-gpu-name">${gpu.node_id} - GPU ${gpu.gpu_id}</div>
                            <div class="waste-gpu-details">
                                ${gpu.gpu_type} • ${gpu.provider} • Allocated to ${gpu.allocated_to}
                            </div>
                        </div>
                        <div class="waste-metric">
                            <div class="waste-metric-label">Utilization</div>
                            <div class="waste-metric-value warning">${gpu.utilization}%</div>
                        </div>
                        <div class="waste-metric">
                            <div class="waste-metric-label">Hourly Rate</div>
                            <div class="waste-metric-value">$${gpu.hourly_rate}</div>
                        </div>
                        <div class="waste-metric">
                            <div class="waste-metric-label">Waste/Month</div>
                            <div class="waste-metric-value danger">$${(gpu.waste_per_hour * 730).toFixed(2)}</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    } catch (error) {
        console.error('Error updating idle waste:', error);
    }
}

async function updateRecommendations() {
    try {
        const response = await fetch(`${API_BASE}/cost/recommendations`);
        if (!response.ok) throw new Error('Failed to fetch recommendations');
        const data = await response.json();

        const container = document.getElementById('cost-recommendations');
        
        if (data.length === 0) {
            container.innerHTML = `
                <div class="no-recommendations">
                    <div class="no-recommendations-icon">🎉</div>
                    <div class="no-recommendations-text">You're doing great!</div>
                    <div class="no-recommendations-subtext">No cost optimization recommendations at this time</div>
                </div>
            `;
            return;
        }

        const iconMap = {
            idle_waste: '⚠️',
            provider_cost: '💰',
            default: '💡'
        };

        container.innerHTML = data.map(rec => `
            <div class="recommendation-card">
                <div class="recommendation-icon ${rec.severity}">
                    ${iconMap[rec.type] || iconMap.default}
                </div>
                <div class="recommendation-content">
                    <div class="recommendation-header">
                        <div class="recommendation-title">${rec.title}</div>
                        <div class="recommendation-savings">-$${rec.potential_savings.toFixed(0)}/mo</div>
                    </div>
                    <div class="recommendation-description">${rec.description}</div>
                    <div class="recommendation-action">${rec.action}</div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error updating recommendations:', error);
    }
}

// ============================================================================
// Scheduler Tab Functions
// ============================================================================

// Global scheduler data
let schedulerData = {
    queue: [],
    preempted: [],
    status: null
};

async function updateSchedulerView() {
    try {
        const response = await fetch(`${API_BASE}/scheduler/status`);
        if (!response.ok) throw new Error('Failed to fetch scheduler status');
        schedulerData.status = await response.json();

        updateSchedulerStats();
        updateQueueView();
        updatePreemptedView();
        updatePendingRunsDropdown();
    } catch (error) {
        console.error('Error updating scheduler view:', error);
    }
}

function updateSchedulerStats() {
    if (!schedulerData.status) return;

    const queueCount = schedulerData.status.queue_length || 0;
    const preemptedCount = schedulerData.status.preempted_runs?.length || 0;
    const availableGpus = clusterData.stats?.gpus?.available || 0;
    const totalGpus = clusterData.stats?.gpus?.total || 0;

    document.getElementById('scheduler-queue-count').textContent = queueCount;
    document.getElementById('scheduler-queue-detail').textContent =
        queueCount === 0 ? 'No jobs waiting' : `${queueCount} ${queueCount === 1 ? 'job' : 'jobs'} in queue`;

    document.getElementById('scheduler-preempted-count').textContent = preemptedCount;
    document.getElementById('scheduler-preempted-detail').textContent =
        preemptedCount === 0 ? 'No preempted jobs' : `${preemptedCount} ${preemptedCount === 1 ? 'job' : 'jobs'} preempted`;

    document.getElementById('scheduler-available-gpus').textContent = availableGpus;
    document.getElementById('scheduler-total-gpus').textContent = `${totalGpus} total`;
}

function updateQueueView() {
    const container = document.getElementById('scheduler-queue');
    const queue = schedulerData.status?.queue || [];

    if (queue.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg fill="currentColor" viewBox="0 0 16 16" style="width: 48px; height: 48px; margin-bottom: 16px; opacity: 0.5;">
                    <path d="M1 2.5A1.5 1.5 0 0 1 2.5 1h3A1.5 1.5 0 0 1 7 2.5v3A1.5 1.5 0 0 1 5.5 7h-3A1.5 1.5 0 0 1 1 5.5v-3z"/>
                </svg>
                <p>No jobs in queue</p>
                <small>Add pending runs to the queue to schedule them</small>
            </div>
        `;
        return;
    }

    container.innerHTML = queue.map(item => {
        const waitTimeMin = (item.wait_time_seconds / 60).toFixed(1);
        const estimatedWaitMin = item.estimated_wait_time ? (item.estimated_wait_time / 60).toFixed(0) : 'N/A';

        return `
            <div class="queue-item">
                <div class="queue-item-header">
                    <div class="queue-item-position">#${item.position}</div>
                    <div class="queue-item-info">
                        <div class="queue-item-name">${item.name}</div>
                        <div class="queue-item-meta">
                            ${item.run_id} • ${item.owner} • Priority ${item.priority}
                        </div>
                    </div>
                    <div class="queue-item-requirements">
                        <div class="queue-requirement-item">
                            <span class="queue-requirement-label">GPUs</span>
                            <span class="queue-requirement-value">${item.gpu_count}× ${item.gpu_type || 'Any'}</span>
                        </div>
                        <div class="queue-requirement-item">
                            <span class="queue-requirement-label">Wait Time</span>
                            <span class="queue-requirement-value">${waitTimeMin}m</span>
                        </div>
                        <div class="queue-requirement-item">
                            <span class="queue-requirement-label">Est. Wait</span>
                            <span class="queue-requirement-value">${estimatedWaitMin}m</span>
                        </div>
                    </div>
                </div>
                <div class="queue-item-actions">
                    <button class="btn-action btn-stop" onclick="removeFromQueue('${item.run_id}')">Remove</button>
                </div>
            </div>
        `;
    }).join('');
}

function updatePreemptedView() {
    const section = document.getElementById('scheduler-preempted-section');
    const container = document.getElementById('scheduler-preempted');
    const preempted = schedulerData.status?.preempted_runs || [];

    if (preempted.length === 0) {
        section.style.display = 'none';
        return;
    }

    section.style.display = 'block';

    container.innerHTML = preempted.map(runId => {
        const run = clusterData.allRuns?.find(r => r.run_id === runId);
        const runName = run ? run.name : runId;
        const owner = run ? run.owner : 'Unknown';
        const priority = run ? run.priority : 'N/A';

        return `
            <div class="preempted-item">
                <div class="preempted-item-info">
                    <div class="preempted-item-name">${runName}</div>
                    <div class="preempted-item-meta">
                        ${runId} • ${owner} • Priority ${priority}
                    </div>
                </div>
                <div class="preempted-item-actions">
                    <button class="btn-action btn-start" onclick="resumePreemptedRun('${runId}')">Resume</button>
                </div>
            </div>
        `;
    }).join('');
}

function updatePendingRunsDropdown() {
    const select = document.getElementById('queue-run-select');
    const pendingRuns = clusterData.allRuns?.filter(r => r.status === 'pending') || [];

    select.innerHTML = '<option value="">Select a pending run...</option>' +
        pendingRuns.map(run => `<option value="${run.run_id}">${run.name} (${run.run_id})</option>`).join('');
}

// Scheduler Actions
async function addToQueue() {
    const runId = document.getElementById('queue-run-select').value;
    const gpuCount = parseInt(document.getElementById('queue-gpu-count').value);
    const gpuType = document.getElementById('queue-gpu-type').value;
    const sameNode = document.getElementById('queue-same-node').checked;
    const preemptible = document.getElementById('queue-preemptible').checked;

    if (!runId) {
        showError('Please select a run to queue');
        return;
    }

    if (!gpuCount || gpuCount < 1) {
        showError('Please specify a valid GPU count');
        return;
    }

    try {
        const params = new URLSearchParams({
            run_id: runId,
            gpu_count: gpuCount,
            prefer_same_node: sameNode,
            preemptible: preemptible
        });

        if (gpuType) {
            params.append('gpu_type', gpuType);
        }

        const response = await fetch(`${API_BASE}/scheduler/queue/add?${params}`, {
            method: 'POST'
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to add to queue');
        }

        await fetchAndUpdate();

        // Reset form
        document.getElementById('queue-run-select').value = '';
        document.getElementById('queue-gpu-count').value = '2';
    } catch (error) {
        showError(`Error adding to queue: ${error.message}`);
    }
}

async function removeFromQueue(runId) {
    try {
        const response = await fetch(`${API_BASE}/scheduler/queue/remove/${runId}`, {
            method: 'POST'
        });

        if (!response.ok) throw new Error('Failed to remove from queue');

        await fetchAndUpdate();
    } catch (error) {
        showError(`Error removing from queue: ${error.message}`);
    }
}

async function triggerAutoAllocate() {
    try {
        const response = await fetch(`${API_BASE}/scheduler/auto-allocate`, {
            method: 'POST'
        });

        if (!response.ok) throw new Error('Failed to trigger auto-allocation');

        const result = await response.json();
        console.log('Auto-allocation result:', result);

        await fetchAndUpdate();
    } catch (error) {
        showError(`Error in auto-allocation: ${error.message}`);
    }
}

async function triggerSmartScheduler() {
    try {
        const response = await fetch(`${API_BASE}/scheduler/schedule`, {
            method: 'POST'
        });

        if (!response.ok) throw new Error('Failed to trigger scheduler');

        const result = await response.json();
        console.log('Scheduler result:', result);

        await fetchAndUpdate();
    } catch (error) {
        showError(`Error in smart scheduler: ${error.message}`);
    }
}

async function resumePreemptedRun(runId) {
    try {
        const response = await fetch(`${API_BASE}/scheduler/resume/${runId}`, {
            method: 'POST'
        });

        if (!response.ok) throw new Error('Failed to resume run');

        await fetchAndUpdate();
    } catch (error) {
        showError(`Error resuming run: ${error.message}`);
    }
}

// ============================================================================
// User Management & Authentication
// ============================================================================

// Global user state
let currentUser = null;
let sessionToken = null;

// Admin data
let adminData = {
    organizations: [],
    teams: [],
    users: [],
    approvals: []
};

// Login/Logout
function showLoginModal() {
    document.getElementById('login-modal').classList.add('active');
    document.getElementById('login-email').focus();
    
    // Allow Enter key to submit
    document.getElementById('login-password').onkeypress = (e) => {
        if (e.key === 'Enter') handleLogin();
    };
}

function closeLoginModal() {
    document.getElementById('login-modal').classList.remove('active');
    document.getElementById('login-email').value = '';
    document.getElementById('login-password').value = '';
    document.getElementById('login-error').style.display = 'none';
}

async function handleLogin() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    if (!email || !password) {
        showLoginError('Please enter email and password');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        if (!response.ok) {
            throw new Error('Invalid credentials');
        }
        
        const data = await response.json();
        sessionToken = data.session_token;
        currentUser = data.user;
        
        // Update UI
        updateUserDisplay();
        closeLoginModal();
        
        // Load admin data if user has permissions
        if (canAccessAdmin()) {
            await loadAdminData();
        }
        
    } catch (error) {
        showLoginError(error.message);
    }
}

function showLoginError(message) {
    const errorEl = document.getElementById('login-error');
    errorEl.textContent = message;
    errorEl.style.display = 'block';
}

function logout() {
    sessionToken = null;
    currentUser = null;
    
    // Update UI
    updateUserDisplay();
}

function updateUserDisplay() {
    const loginBtn = document.getElementById('btn-login');
    const userInfo = document.getElementById('user-info');
    const adminTab = document.getElementById('admin-tab-btn');
    
    if (currentUser) {
        // Show user info, hide login button
        loginBtn.style.display = 'none';
        userInfo.style.display = 'flex';
        
        // Update user info
        document.getElementById('user-name').textContent = currentUser.name;
        document.getElementById('user-role').textContent = currentUser.role.replace('_', ' ');
        
        // Show admin tab if user has permissions
        if (canAccessAdmin()) {
            adminTab.style.display = 'flex';
        }
    } else {
        // Show login button, hide user info
        loginBtn.style.display = 'block';
        userInfo.style.display = 'none';
        adminTab.style.display = 'none';
    }
}

function canAccessAdmin() {
    if (!currentUser) return false;
    const adminRoles = ['super_admin', 'org_admin', 'team_lead'];
    return adminRoles.includes(currentUser.role);
}

// Admin Tab Management
function setupAdminTabs() {
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tab = e.currentTarget.dataset.adminTab;
            switchAdminTab(tab);
        });
    });
}

function switchAdminTab(tab) {
    document.querySelectorAll('.admin-tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.admin-tab-content').forEach(content => content.classList.remove('active'));
    
    document.querySelector(`[data-admin-tab="${tab}"]`).classList.add('active');
    document.getElementById(`admin-${tab}-tab`).classList.add('active');
    
    // Load data for the tab
    switch(tab) {
        case 'organizations':
            loadOrganizations();
            break;
        case 'teams':
            loadTeams();
            break;
        case 'users':
            loadUsers();
            break;
        case 'approvals':
            loadApprovals();
            break;
    }
}

// Load Admin Data
async function loadAdminData() {
    try {
        await Promise.all([
            loadOrganizations(),
            loadTeams(),
            loadUsers(),
            loadApprovals()
        ]);
    } catch (error) {
        console.error('Error loading admin data:', error);
    }
}

async function loadOrganizations() {
    try {
        const response = await fetch(`${API_BASE}/organizations`);
        if (!response.ok) throw new Error('Failed to load organizations');
        
        adminData.organizations = await response.json();
        renderOrganizations();
    } catch (error) {
        console.error('Error loading organizations:', error);
    }
}

async function loadTeams() {
    try {
        const response = await fetch(`${API_BASE}/teams`);
        if (!response.ok) throw new Error('Failed to load teams');
        
        adminData.teams = await response.json();
        renderTeams();
    } catch (error) {
        console.error('Error loading teams:', error);
    }
}

async function loadUsers() {
    try {
        const response = await fetch(`${API_BASE}/users`);
        if (!response.ok) throw new Error('Failed to load users');
        
        adminData.users = await response.json();
        renderUsers();
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

async function loadApprovals() {
    try {
        const response = await fetch(`${API_BASE}/approvals/pending`);
        if (!response.ok) throw new Error('Failed to load approvals');
        
        adminData.approvals = await response.json();
        renderApprovals();
    } catch (error) {
        console.error('Error loading approvals:', error);
    }
}

// Render Functions
function renderOrganizations() {
    const container = document.getElementById('organizations-grid');
    
    if (adminData.organizations.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No organizations found</p></div>';
        return;
    }
    
    container.innerHTML = adminData.organizations.map(org => `
        <div class="org-card">
            <div class="org-card-header">
                <div class="org-card-title">${org.name}</div>
                <div class="org-card-plan">${org.plan}</div>
            </div>
            <div class="org-card-stats">
                <div class="org-card-stat">
                    <div class="org-card-stat-label">Monthly Budget</div>
                    <div class="org-card-stat-value">$${org.monthly_budget?.toFixed(0) || 'N/A'}</div>
                    <div class="org-card-stat-detail">
                        ${org.cost.is_over_budget ? '⚠️ Over budget' : '✓ Within budget'}
                    </div>
                </div>
                <div class="org-card-stat">
                    <div class="org-card-stat-label">Current Cost</div>
                    <div class="org-card-stat-value">$${org.cost.current_month_cost.toFixed(2)}</div>
                    <div class="org-card-stat-detail">${org.cost.gpu_hours.toFixed(1)} GPU hours</div>
                </div>
                <div class="org-card-stat">
                    <div class="org-card-stat-label">Settings</div>
                    <div class="org-card-stat-detail">
                        Approval: ${org.settings.require_run_approval ? 'Required' : 'Not required'}<br>
                        Auto-approve: ${org.settings.auto_approve_threshold ? `≤${org.settings.auto_approve_threshold} GPUs` : 'Disabled'}
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function renderTeams() {
    const container = document.getElementById('teams-grid');
    
    if (adminData.teams.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No teams found</p></div>';
        return;
    }
    
    container.innerHTML = adminData.teams.map(team => `
        <div class="team-card">
            <div class="team-card-header">
                <div class="team-card-title">${team.name}</div>
                <div class="team-card-org">${team.organization_id}</div>
            </div>
            <div class="team-card-stats">
                <div class="org-card-stat">
                    <div class="org-card-stat-label">GPU Hours Quota</div>
                    <div class="org-card-stat-value">${team.quotas.monthly_gpu_hours_quota || 'Unlimited'}</div>
                    <div class="org-card-stat-detail">
                        Used: ${team.usage.current_month_gpu_hours.toFixed(1)}
                        ${team.quotas.quota_remaining ? ` (${team.quotas.quota_remaining.toFixed(0)} remaining)` : ''}
                    </div>
                </div>
                <div class="org-card-stat">
                    <div class="org-card-stat-label">Budget</div>
                    <div class="org-card-stat-value">$${team.quotas.monthly_budget?.toFixed(0) || 'N/A'}</div>
                    <div class="org-card-stat-detail">
                        Spent: $${team.usage.current_month_cost.toFixed(2)}
                        ${team.quotas.is_over_budget ? ' ⚠️ Over' : ''}
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function renderUsers() {
    const container = document.getElementById('users-grid');
    
    if (adminData.users.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No users found</p></div>';
        return;
    }
    
    const roleColors = {
        super_admin: 'rgba(239, 68, 68, 0.1); color: #ef4444',
        org_admin: 'rgba(139, 92, 246, 0.1); color: #8b5cf6',
        team_lead: 'rgba(59, 130, 246, 0.1); color: #3b82f6',
        member: 'rgba(16, 185, 129, 0.1); color: #10b981',
        viewer: 'rgba(148, 163, 184, 0.1); color: #94a3b8'
    };
    
    container.innerHTML = adminData.users.map(user => {
        const initials = user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        const roleColor = roleColors[user.role] || roleColors.member;
        
        return `
            <div class="user-card">
                <div class="user-card-avatar">${initials}</div>
                <div class="user-card-info">
                    <div class="user-card-name">${user.name}</div>
                    <div class="user-card-email">${user.email}</div>
                </div>
                <div class="user-card-role" style="background: ${roleColor}">
                    ${user.role.replace('_', ' ')}
                </div>
                <div class="user-card-stats">
                    <div class="user-card-stat">
                        <div class="user-card-stat-label">Cost</div>
                        <div class="user-card-stat-value">$${user.cost.current_month_cost.toFixed(2)}</div>
                    </div>
                    <div class="user-card-stat">
                        <div class="user-card-stat-label">GPU Hours</div>
                        <div class="user-card-stat-value">${user.cost.current_month_gpu_hours.toFixed(1)}</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function renderApprovals() {
    const container = document.getElementById('approvals-grid');
    
    if (adminData.approvals.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div style="font-size: 48px; margin-bottom: 16px;">✓</div>
                <p>No pending approvals</p>
                <small>All run requests have been processed</small>
            </div>
        `;
        return;
    }
    
    container.innerHTML = adminData.approvals.map(approval => `
        <div class="approval-card">
            <div class="approval-card-header">
                <div class="approval-card-title">Run: ${approval.run_id}</div>
                <div class="approval-card-status">${approval.status.replace('_', ' ')}</div>
            </div>
            <div class="approval-card-info">
                Requested by: ${approval.requested_by} • 
                ${new Date(approval.requested_at).toLocaleString()}
            </div>
            <div class="approval-card-requirements">
                <div class="user-card-stat">
                    <div class="user-card-stat-label">GPUs</div>
                    <div class="user-card-stat-value">${approval.gpu_count}× ${approval.gpu_type || 'Any'}</div>
                </div>
                <div class="user-card-stat">
                    <div class="user-card-stat-label">Duration</div>
                    <div class="user-card-stat-value">${approval.estimated_duration_hours || 'N/A'}h</div>
                </div>
            </div>
            ${approval.justification ? `
                <div class="approval-card-justification">
                    <strong>Justification:</strong> ${approval.justification}
                </div>
            ` : ''}
            <div class="approval-card-actions">
                <button class="btn-approve" onclick="approveRun('${approval.approval_id}')">Approve</button>
                <button class="btn-reject" onclick="rejectRun('${approval.approval_id}')">Reject</button>
            </div>
        </div>
    `).join('');
}

// Approval Actions
async function approveRun(approvalId) {
    if (!currentUser) {
        showError('You must be logged in to approve runs');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/approvals/${approvalId}/approve?reviewer_id=${currentUser.user_id}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ notes: 'Approved via dashboard' })
        });
        
        if (!response.ok) throw new Error('Failed to approve run');
        
        await loadApprovals();
    } catch (error) {
        showError(`Error approving run: ${error.message}`);
    }
}

async function rejectRun(approvalId) {
    if (!currentUser) {
        showError('You must be logged in to reject runs');
        return;
    }
    
    const reason = prompt('Reason for rejection:');
    if (!reason) return;
    
    try {
        const response = await fetch(`${API_BASE}/approvals/${approvalId}/reject?reviewer_id=${currentUser.user_id}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reason })
        });
        
        if (!response.ok) throw new Error('Failed to reject run');
        
        await loadApprovals();
    } catch (error) {
        showError(`Error rejecting run: ${error.message}`);
    }
}

// Initialize admin tabs on load
document.addEventListener('DOMContentLoaded', () => {
    setupAdminTabs();
});

// ============================================================================
// Historical Analytics Tab Functions
// ============================================================================

// Global analytics data
let analyticsData = {
    timeRange: 24,
    clusterEfficiency: null,
    nodePerformance: [],
    runEfficiencies: [],
    selectedRuns: [],
    comparisonChart: null
};

// Refresh analytics data
async function refreshAnalytics() {
    const timeRange = parseInt(document.getElementById('analytics-timerange').value);
    analyticsData.timeRange = timeRange;
    
    await Promise.all([
        loadClusterEfficiency(),
        loadNodePerformance(),
        loadRunEfficiencies()
    ]);
}

// Load cluster efficiency report
async function loadClusterEfficiency() {
    try {
        const response = await fetch(`${API_BASE}/history/cluster/efficiency?hours=${analyticsData.timeRange}`);
        if (!response.ok) throw new Error('Failed to load cluster efficiency');
        
        analyticsData.clusterEfficiency = await response.json();
        renderClusterEfficiency();
    } catch (error) {
        console.error('Error loading cluster efficiency:', error);
    }
}

// Load node performance trends
async function loadNodePerformance() {
    try {
        const response = await fetch(`${API_BASE}/history/nodes/performance?hours=${analyticsData.timeRange}`);
        if (!response.ok) throw new Error('Failed to load node performance');
        
        const data = await response.json();
        analyticsData.nodePerformance = data.nodes || [];
        renderNodePerformance();
    } catch (error) {
        console.error('Error loading node performance:', error);
    }
}

// Load run efficiencies
async function loadRunEfficiencies() {
    try {
        // Get all runs and fetch efficiency for each
        const runs = clusterData.allRuns || [];
        const efficiencies = [];
        
        for (const run of runs) {
            if (run.status === 'running' || run.status === 'completed') {
                try {
                    const response = await fetch(`${API_BASE}/history/runs/${run.run_id}/efficiency`);
                    if (response.ok) {
                        const efficiency = await response.json();
                        efficiencies.push({
                            run_id: run.run_id,
                            name: run.name,
                            owner: run.owner,
                            status: run.status,
                            ...efficiency
                        });
                    }
                } catch (err) {
                    console.error(`Error loading efficiency for ${run.run_id}:`, err);
                }
            }
        }
        
        analyticsData.runEfficiencies = efficiencies;
        renderRunEfficiencies();
    } catch (error) {
        console.error('Error loading run efficiencies:', error);
    }
}

// Render cluster efficiency
function renderClusterEfficiency() {
    const container = document.getElementById('analytics-cluster-efficiency');
    const data = analyticsData.clusterEfficiency;
    
    if (!data) {
        container.innerHTML = '<div class="empty-state"><p>No efficiency data available</p></div>';
        return;
    }
    
    container.innerHTML = `
        <div class="efficiency-card">
            <div class="efficiency-card-header">
                <div class="efficiency-card-title">Cluster Utilization</div>
                <div class="efficiency-card-value">${data.avg_cluster_utilization}%</div>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${data.avg_cluster_utilization}%"></div>
            </div>
        </div>
        <div class="efficiency-card">
            <div class="efficiency-card-header">
                <div class="efficiency-card-title">Average Run Efficiency</div>
                <div class="efficiency-card-value">${data.avg_run_efficiency}%</div>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${data.avg_run_efficiency}%"></div>
            </div>
        </div>
        <div class="efficiency-card">
            <div class="efficiency-card-header">
                <div class="efficiency-card-title">Total Nodes</div>
                <div class="efficiency-card-value">${data.total_nodes}</div>
            </div>
            <div class="efficiency-card-detail">${data.total_gpus} GPUs</div>
        </div>
        <div class="efficiency-card">
            <div class="efficiency-card-header">
                <div class="efficiency-card-title">Active Runs</div>
                <div class="efficiency-card-value">${data.active_runs}</div>
            </div>
            <div class="efficiency-card-detail">Last ${data.period_hours} hours</div>
        </div>
    `;
}

// Render node performance
function renderNodePerformance() {
    const container = document.getElementById('analytics-node-performance');
    const nodes = analyticsData.nodePerformance;
    
    if (!nodes || nodes.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No node performance data available</p></div>';
        return;
    }
    
    container.innerHTML = nodes.map(node => `
        <div class="node-performance-card">
            <div class="node-performance-header">
                <div class="node-performance-title">${node.node_id}</div>
                <div class="node-performance-gpus">${node.gpu_count} GPUs</div>
            </div>
            <div class="node-performance-metrics">
                <div class="performance-metric">
                    <div class="performance-metric-label">Avg GPU Utilization</div>
                    <div class="performance-metric-value">${node.avg_gpu_utilization}%</div>
                    <div class="progress-bar-sm">
                        <div class="progress-fill" style="width: ${node.avg_gpu_utilization}%"></div>
                    </div>
                </div>
                <div class="performance-metric">
                    <div class="performance-metric-label">Avg CPU</div>
                    <div class="performance-metric-value">${node.avg_cpu_percent}%</div>
                    <div class="progress-bar-sm">
                        <div class="progress-fill" style="width: ${node.avg_cpu_percent}%"></div>
                    </div>
                </div>
                <div class="performance-metric">
                    <div class="performance-metric-label">Avg RAM</div>
                    <div class="performance-metric-value">${node.avg_ram_used_gb.toFixed(1)} GB</div>
                </div>
            </div>
        </div>
    `).join('');
}

// Render run efficiencies
function renderRunEfficiencies() {
    const container = document.getElementById('analytics-run-efficiency');
    const efficiencies = analyticsData.runEfficiencies;
    
    if (!efficiencies || efficiencies.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No run efficiency data available</p></div>';
        return;
    }
    
    // Sort by efficiency score descending
    efficiencies.sort((a, b) => b.efficiency_score - a.efficiency_score);
    
    container.innerHTML = efficiencies.map(run => {
        const scoreClass = run.efficiency_score >= 80 ? 'good' : run.efficiency_score >= 60 ? 'medium' : 'poor';
        
        return `
            <div class="run-efficiency-card">
                <div class="run-efficiency-header">
                    <div>
                        <div class="run-efficiency-name">${run.name}</div>
                        <div class="run-efficiency-meta">${run.run_id} • ${run.owner}</div>
                    </div>
                    <div class="run-badge ${run.status}">${run.status}</div>
                </div>
                <div class="run-efficiency-score ${scoreClass}">
                    <div class="run-efficiency-score-label">Efficiency Score</div>
                    <div class="run-efficiency-score-value">${run.efficiency_score}%</div>
                </div>
                <div class="run-efficiency-metrics">
                    <div class="efficiency-metric-item">
                        <div class="efficiency-metric-label">GPU Utilization</div>
                        <div class="efficiency-metric-value">${run.avg_gpu_utilization}%</div>
                        <div class="progress-bar-tiny">
                            <div class="progress-fill" style="width: ${run.avg_gpu_utilization}%"></div>
                        </div>
                    </div>
                    <div class="efficiency-metric-item">
                        <div class="efficiency-metric-label">Memory Utilization</div>
                        <div class="efficiency-metric-value">${run.avg_memory_utilization}%</div>
                        <div class="progress-bar-tiny">
                            <div class="progress-fill" style="width: ${run.avg_memory_utilization}%"></div>
                        </div>
                    </div>
                    <div class="efficiency-metric-item">
                        <div class="efficiency-metric-label">Idle Time</div>
                        <div class="efficiency-metric-value ${run.idle_time_percent > 20 ? 'warning' : ''}">${run.idle_time_percent}%</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Run comparison modal
function showRunComparisonModal() {
    const modal = document.getElementById('run-comparison-modal');
    modal.style.display = 'flex';
    
    // Populate run list
    const listContainer = document.getElementById('comparison-run-list');
    const runs = clusterData.allRuns || [];
    const eligibleRuns = runs.filter(r => r.status === 'running' || r.status === 'completed');
    
    if (eligibleRuns.length === 0) {
        listContainer.innerHTML = '<div class="empty-state"><p>No runs available for comparison</p></div>';
        return;
    }
    
    listContainer.innerHTML = eligibleRuns.map(run => `
        <label class="comparison-run-checkbox">
            <input type="checkbox" value="${run.run_id}" onchange="toggleRunSelection('${run.run_id}')">
            <span>${run.name} (${run.run_id})</span>
        </label>
    `).join('');
}

function closeRunComparisonModal() {
    document.getElementById('run-comparison-modal').style.display = 'none';
    analyticsData.selectedRuns = [];
}

function toggleRunSelection(runId) {
    const index = analyticsData.selectedRuns.indexOf(runId);
    if (index > -1) {
        analyticsData.selectedRuns.splice(index, 1);
    } else {
        analyticsData.selectedRuns.push(runId);
    }
}

async function performRunComparison() {
    if (analyticsData.selectedRuns.length < 2) {
        alert('Please select at least 2 runs to compare');
        return;
    }
    
    const metric = document.getElementById('comparison-metric').value;
    
    try {
        const response = await fetch(`${API_BASE}/history/runs/compare`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                run_ids: analyticsData.selectedRuns,
                metric_name: metric
            })
        });
        
        if (!response.ok) throw new Error('Failed to compare runs');
        
        const data = await response.json();
        renderRunComparison(data, metric);
        closeRunComparisonModal();
        
    } catch (error) {
        showError(`Error comparing runs: ${error.message}`);
    }
}

function renderRunComparison(comparisonData, metricName) {
    const container = document.getElementById('analytics-run-comparison');
    
    // Destroy existing chart
    if (analyticsData.comparisonChart) {
        analyticsData.comparisonChart.destroy();
    }
    
    // Create canvas for chart
    container.innerHTML = `
        <div class="comparison-chart-container">
            <h3 style="color: #e2e8f0; margin-bottom: 16px;">Comparing ${metricName} across ${Object.keys(comparisonData.runs).length} runs</h3>
            <canvas id="comparison-chart"></canvas>
        </div>
    `;
    
    // Prepare datasets
    const datasets = [];
    const colors = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'];
    let colorIndex = 0;
    
    for (const [runId, dataPoints] of Object.entries(comparisonData.runs)) {
        const run = clusterData.allRuns.find(r => r.run_id === runId);
        const runName = run ? run.name : runId;
        
        if (dataPoints && dataPoints.length > 0) {
            datasets.push({
                label: runName,
                data: dataPoints.map(point => ({
                    x: point.step || point.epoch,
                    y: point.value
                })),
                borderColor: colors[colorIndex % colors.length],
                backgroundColor: `${colors[colorIndex % colors.length]}33`,
                tension: 0.4,
                fill: false
            });
            colorIndex++;
        }
    }
    
    // Create chart
    const ctx = document.getElementById('comparison-chart');
    if (ctx && datasets.length > 0) {
        analyticsData.comparisonChart = new Chart(ctx, {
            type: 'line',
            data: { datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: '#e2e8f0' }
                    },
                    title: {
                        display: true,
                        text: `${metricName.charAt(0).toUpperCase() + metricName.slice(1)} Comparison`,
                        color: '#e2e8f0'
                    }
                },
                scales: {
                    x: {
                        type: 'linear',
                        title: { display: true, text: 'Step/Epoch', color: '#94a3b8' },
                        ticks: { color: '#94a3b8' },
                        grid: { color: '#334155' }
                    },
                    y: {
                        title: { display: true, text: metricName, color: '#94a3b8' },
                        ticks: { color: '#94a3b8' },
                        grid: { color: '#334155' }
                    }
                }
            }
        });
    }
}

// Auto-refresh analytics when tab is active
function checkAnalyticsTabActive() {
    if (document.getElementById('analytics-tab')?.classList.contains('active')) {
        refreshAnalytics();
    }
}

// Add analytics refresh to main update loop
const originalUpdateDashboard = updateDashboard;
updateDashboard = function() {
    originalUpdateDashboard();
    
    // Update analytics if tab is active
    if (document.getElementById('analytics-tab')?.classList.contains('active')) {
        checkAnalyticsTabActive();
    }
};

// ============================================================================
// Auto-scaling & Cloud Management Functions
// ============================================================================

// Global auto-scaling state
let autoscaleData = {
    providers: [],
    templates: [],
    policies: [],
    availableGPUs: [],
    autoscalerStatus: null
};

// Setup auto-scaling tab switching
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.autoscale-tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tab = e.currentTarget.dataset.autoscaleTab;
            switchAutoscaleTab(tab);
        });
    });
});

// Switch between auto-scaling sub-tabs
function switchAutoscaleTab(tabName) {
    // Update button states
    document.querySelectorAll('.autoscale-tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.autoscaleTab === tabName) {
            btn.classList.add('active');
        }
    });

    // Update content visibility
    document.querySelectorAll('.autoscale-tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`autoscale-${tabName}-tab`)?.classList.add('active');

    // Load data for the selected tab
    switch(tabName) {
        case 'providers':
            loadProviders();
            loadAvailableGPUs();
            break;
        case 'templates':
            loadTemplates();
            break;
        case 'policies':
            loadPolicies();
            loadAutoscalerStatus();
            break;
        case 'recommendations':
            // GPU recommendations are loaded on-demand
            break;
        case 'optimizer':
            // Optimizer results are loaded on-demand
            break;
    }
}

// ========== Cloud Providers Management ==========

async function loadProviders() {
    try {
        const response = await fetch(`${API_BASE}/cloud/providers`);
        const providers = await response.json();
        autoscaleData.providers = providers;
        renderProviders();
    } catch (error) {
        console.error('Failed to load providers:', error);
    }
}

function renderProviders() {
    const container = document.getElementById('providers-grid');
    if (!container) return;

    if (autoscaleData.providers.length === 0) {
        container.innerHTML = '<p class="empty-state">No cloud providers configured. Click "Add Provider" to get started.</p>';
        return;
    }

    container.innerHTML = autoscaleData.providers.map(provider => `
        <div class="autoscale-card">
            <div class="autoscale-card-header">
                <h3>${provider.display_name}</h3>
                <span class="badge ${provider.enabled ? 'badge-success' : 'badge-secondary'}">
                    ${provider.enabled ? 'Enabled' : 'Disabled'}
                </span>
            </div>
            <div class="autoscale-card-body">
                <div class="detail-row">
                    <span class="detail-label">Provider:</span>
                    <span class="detail-value">${provider.provider}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Region:</span>
                    <span class="detail-value">${provider.region || 'N/A'}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Max Nodes:</span>
                    <span class="detail-value">${provider.max_nodes}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">GPU Types:</span>
                    <span class="detail-value">${Object.keys(provider.pricing || {}).length} configured</span>
                </div>
            </div>
        </div>
    `).join('');
}

async function loadAvailableGPUs() {
    try {
        const response = await fetch(`${API_BASE}/cloud/gpus/available`);
        const data = await response.json();
        autoscaleData.availableGPUs = data.gpus || [];
        renderAvailableGPUs();
    } catch (error) {
        console.error('Failed to load available GPUs:', error);
    }
}

function renderAvailableGPUs() {
    const container = document.getElementById('available-gpus-grid');
    if (!container) return;

    if (autoscaleData.availableGPUs.length === 0) {
        container.innerHTML = '<p class="empty-state">No GPUs available. Configure providers first.</p>';
        return;
    }

    container.innerHTML = autoscaleData.availableGPUs.map(gpu => `
        <div class="autoscale-card">
            <div class="autoscale-card-header">
                <h3>${gpu.gpu_type}</h3>
                <span class="badge badge-success">Available</span>
            </div>
            <div class="autoscale-card-body">
                <div class="detail-row">
                    <span class="detail-label">Provider:</span>
                    <span class="detail-value">${gpu.provider}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Price:</span>
                    <span class="detail-value">$${gpu.price_per_hour.toFixed(2)}/hour</span>
                </div>
            </div>
        </div>
    `).join('');
}

function showAddProviderModal() {
    alert('Add Provider modal - To be implemented\nUse API: POST /api/cloud/providers');
}

// ========== Node Templates Management ==========

async function loadTemplates() {
    try {
        const response = await fetch(`${API_BASE}/cloud/templates`);
        const templates = await response.json();
        autoscaleData.templates = templates;
        renderTemplates();
    } catch (error) {
        console.error('Failed to load templates:', error);
    }
}

function renderTemplates() {
    const container = document.getElementById('templates-grid');
    if (!container) return;

    if (autoscaleData.templates.length === 0) {
        container.innerHTML = '<p class="empty-state">No templates configured. Click "Create Template" to get started.</p>';
        return;
    }

    container.innerHTML = autoscaleData.templates.map(template => `
        <div class="autoscale-card">
            <div class="autoscale-card-header">
                <h3>${template.name}</h3>
            </div>
            <div class="autoscale-card-body">
                <div class="detail-row">
                    <span class="detail-label">GPU Type:</span>
                    <span class="detail-value">${template.gpu_type} x ${template.gpu_count}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">CPU:</span>
                    <span class="detail-value">${template.cpu_cores} cores</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">RAM:</span>
                    <span class="detail-value">${template.ram_gb} GB</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Disk:</span>
                    <span class="detail-value">${template.disk_gb} GB</span>
                </div>
                ${template.description ? `<p style="margin-top: 12px; color: #666;">${template.description}</p>` : ''}
            </div>
        </div>
    `).join('');
}

function showAddTemplateModal() {
    alert('Create Template modal - To be implemented\nUse API: POST /api/cloud/templates');
}

// ========== Auto-scaling Policies Management ==========

async function loadPolicies() {
    try {
        const response = await fetch(`${API_BASE}/autoscale/policies`);
        const policies = await response.json();
        autoscaleData.policies = policies;
        renderPolicies();
    } catch (error) {
        console.error('Failed to load policies:', error);
    }
}

function renderPolicies() {
    const container = document.getElementById('policies-grid');
    if (!container) return;

    if (autoscaleData.policies.length === 0) {
        container.innerHTML = '<p class="empty-state">No auto-scaling policies configured. Click "Create Policy" to get started.</p>';
        return;
    }

    container.innerHTML = autoscaleData.policies.map(policy => `
        <div class="autoscale-card">
            <div class="autoscale-card-header">
                <h3>${policy.name}</h3>
                <span class="badge ${policy.enabled ? 'badge-success' : 'badge-secondary'}">
                    ${policy.enabled ? 'Enabled' : 'Disabled'}
                </span>
            </div>
            <div class="autoscale-card-body">
                <div class="detail-row">
                    <span class="detail-label">Metric:</span>
                    <span class="detail-value">${policy.target_metric}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Scale Up:</span>
                    <span class="detail-value">> ${policy.scale_up_threshold}%</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Scale Down:</span>
                    <span class="detail-value">< ${policy.scale_down_threshold}%</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Node Range:</span>
                    <span class="detail-value">${policy.min_nodes} - ${policy.max_nodes}</span>
                </div>
            </div>
        </div>
    `).join('');
}

async function loadAutoscalerStatus() {
    try {
        const response = await fetch(`${API_BASE}/autoscale/status`);
        const status = await response.json();
        autoscaleData.autoscalerStatus = status;
        renderAutoscalerStatus();
    } catch (error) {
        console.error('Failed to load autoscaler status:', error);
    }
}

function renderAutoscalerStatus() {
    const container = document.getElementById('autoscaler-status');
    if (!container || !autoscaleData.autoscalerStatus) return;

    const status = autoscaleData.autoscalerStatus;
    container.innerHTML = `
        <div class="autoscale-card">
            <div class="autoscale-card-header">
                <h3>Autoscaler Status</h3>
                <span class="badge ${status.running ? 'badge-success' : 'badge-secondary'}">
                    ${status.running ? 'Running' : 'Stopped'}
                </span>
            </div>
            <div class="autoscale-card-body">
                <div class="detail-row">
                    <span class="detail-label">Current Nodes:</span>
                    <span class="detail-value">${status.current_node_count}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Active Policies:</span>
                    <span class="detail-value">${status.active_policies} / ${status.total_policies}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Demand Trend:</span>
                    <span class="detail-value">${status.demand_prediction?.trend || 'unknown'}</span>
                </div>
            </div>
        </div>
    `;
}

function showAddPolicyModal() {
    alert('Create Policy modal - To be implemented\nUse API: POST /api/autoscale/policies');
}

// ========== GPU Recommendations ==========

async function getGPURecommendations() {
    const workloadType = document.getElementById('rec-workload-type').value;
    const modelSize = parseFloat(document.getElementById('rec-model-size').value) || null;
    const precision = document.getElementById('rec-precision').value;
    const budget = parseFloat(document.getElementById('rec-budget').value) || null;

    const requestBody = {
        workload_type: workloadType,
        model_size_gb: modelSize,
        precision: precision,
        budget_per_hour: budget,
        memory_requirement: 'medium',
        compute_intensity: 'medium'
    };

    try {
        const response = await fetch(`${API_BASE}/gpu/recommend`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        const data = await response.json();
        renderGPURecommendations(data.recommendations);
    } catch (error) {
        console.error('Failed to get GPU recommendations:', error);
        showError('Failed to get GPU recommendations');
    }
}

function renderGPURecommendations(recommendations) {
    const container = document.getElementById('gpu-recommendations-results');
    if (!container) return;

    if (!recommendations || recommendations.length === 0) {
        container.innerHTML = '<p class="empty-state">No recommendations found for your criteria.</p>';
        return;
    }

    container.innerHTML = recommendations.map((rec, index) => `
        <div class="autoscale-card ${index === 0 ? 'recommended' : ''}">
            <div class="autoscale-card-header">
                <h3>${rec.gpu_type.toUpperCase()}</h3>
                <span class="badge badge-primary">Score: ${rec.score}/100</span>
            </div>
            <div class="autoscale-card-body">
                <div class="detail-row">
                    <span class="detail-label">Memory:</span>
                    <span class="detail-value">${rec.memory_gb} GB</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">FP16 Performance:</span>
                    <span class="detail-value">${rec.fp16_tflops} TFLOPS</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Price:</span>
                    <span class="detail-value">$${rec.price_per_hour.toFixed(2)}/hour</span>
                </div>
                ${rec.estimated_total_cost ? `
                    <div class="detail-row">
                        <span class="detail-label">Estimated Total:</span>
                        <span class="detail-value">$${rec.estimated_total_cost.toFixed(2)}</span>
                    </div>
                ` : ''}
                <div style="margin-top: 12px;">
                    <strong>Why this GPU:</strong>
                    <ul style="margin-top: 8px; padding-left: 20px;">
                        ${rec.reasoning.map(reason => `<li>${reason}</li>`).join('')}
                    </ul>
                </div>
            </div>
        </div>
    `).join('');
}

// ========== Cloud Optimizer ==========

async function findOptimalPlacement() {
    const gpuType = document.getElementById('opt-gpu-type').value || null;
    const gpuCount = parseInt(document.getElementById('opt-gpu-count').value) || 1;
    const duration = parseFloat(document.getElementById('opt-duration').value) || null;
    const goal = document.getElementById('opt-goal').value;

    const requestBody = {
        gpu_type: gpuType,
        gpu_count: gpuCount,
        duration_hours: duration,
        optimization_goal: goal
    };

    try {
        const response = await fetch(`${API_BASE}/cloud/optimize`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        const data = await response.json();
        renderOptimizationResults(data.placements);
    } catch (error) {
        console.error('Failed to find optimal placement:', error);
        showError('Failed to find optimal placement');
    }
}

function renderOptimizationResults(placements) {
    const container = document.getElementById('optimization-results');
    if (!container) return;

    if (!placements || placements.length === 0) {
        container.innerHTML = '<p class="empty-state">No placement options found. Configure cloud providers first.</p>';
        return;
    }

    container.innerHTML = placements.map((placement, index) => `
        <div class="autoscale-card ${index === 0 ? 'recommended' : ''}">
            <div class="autoscale-card-header">
                <h3>${placement.provider.toUpperCase()}</h3>
                <span class="badge badge-primary">Score: ${placement.total_score}/100</span>
            </div>
            <div class="autoscale-card-body">
                <div class="detail-row">
                    <span class="detail-label">GPU Type:</span>
                    <span class="detail-value">${placement.gpu_type}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Cost:</span>
                    <span class="detail-value">$${placement.cost_per_hour.toFixed(2)}/hour</span>
                </div>
                ${placement.estimated_total_cost ? `
                    <div class="detail-row">
                        <span class="detail-label">Total Cost:</span>
                        <span class="detail-value">$${placement.estimated_total_cost.toFixed(2)}</span>
                    </div>
                ` : ''}
                <div class="detail-row">
                    <span class="detail-label">Performance:</span>
                    <span class="detail-value">${placement.estimated_performance_score.toFixed(1)}/100</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Availability:</span>
                    <span class="detail-value">${placement.availability_score.toFixed(1)}/100</span>
                </div>
                ${placement.latency_ms ? `
                    <div class="detail-row">
                        <span class="detail-label">Latency:</span>
                        <span class="detail-value">${placement.latency_ms}ms</span>
                    </div>
                ` : ''}
                <div style="margin-top: 12px;">
                    <strong>Reasoning:</strong>
                    <ul style="margin-top: 8px; padding-left: 20px;">
                        ${placement.reasoning.map(reason => `<li>${reason}</li>`).join('')}
                    </ul>
                </div>
            </div>
        </div>
    `).join('');
}

// New Job Submission Modal Functions
function showNewJobModal() {
    const modal = document.getElementById('new-job-modal');
    modal.style.display = 'flex';
    
    // Clear form
    document.getElementById('new-job-form').reset();
    document.getElementById('job-priority').value = 5;
    document.getElementById('job-auto-start').checked = true;
    document.getElementById('new-job-error').style.display = 'none';
    
    // Set default owner from logged in user if available
    const userName = document.getElementById('user-name')?.textContent;
    if (userName) {
        document.getElementById('job-owner').value = userName.split('@')[0];
    }
}

function closeNewJobModal() {
    document.getElementById('new-job-modal').style.display = 'none';
}

async function submitNewJob(event) {
    event.preventDefault();
    
    const errorDiv = document.getElementById('new-job-error');
    errorDiv.style.display = 'none';
    
    // Collect form data
    const jobName = document.getElementById('job-name').value.trim();
    const owner = document.getElementById('job-owner').value.trim();
    const workloadType = document.getElementById('job-workload-type').value;
    const priority = parseInt(document.getElementById('job-priority').value);
    const gpuCount = document.getElementById('job-gpu-count').value;
    const gpuType = document.getElementById('job-gpu-type').value;
    const description = document.getElementById('job-description').value.trim();
    const autoStart = document.getElementById('job-auto-start').checked;
    
    // Generate run ID
    const timestamp = Date.now().toString().slice(-6);
    const runId = `run-${timestamp}-${Math.random().toString(36).substr(2, 4)}`;
    
    try {
        // Create the run
        const response = await fetch(`${API_BASE}/runs`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                run_id: runId,
                name: jobName,
                owner: owner,
                workload_type: workloadType,
                priority: priority,
                description: description || undefined
            })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || `Failed to create job: ${response.status}`);
        }
        
        const createdRun = await response.json();
        
        // If auto-start is enabled and GPU requirements are specified, try to allocate
        if (autoStart && gpuCount) {
            try {
                // Find available nodes with matching GPU type
                const nodesResp = await fetch(`${API_BASE}/nodes`);
                const nodes = await nodesResp.json();
                
                let allocations = [];
                let gpusNeeded = parseInt(gpuCount);
                
                for (const node of nodes) {
                    if (gpusNeeded <= 0) break;
                    
                    const availableGPUs = node.gpus.filter(gpu => 
                        !gpu.allocated_to && 
                        (!gpuType || gpu.type === gpuType)
                    );
                    
                    if (availableGPUs.length > 0) {
                        const gpusToAllocate = availableGPUs.slice(0, gpusNeeded);
                        allocations.push({
                            node_id: node.node_id,
                            gpu_ids: gpusToAllocate.map(g => g.id)
                        });
                        gpusNeeded -= gpusToAllocate.length;
                    }
                }
                
                if (allocations.length > 0) {
                    // Allocate resources
                    const allocResp = await fetch(`${API_BASE}/allocate`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            run_id: runId,
                            allocations: allocations
                        })
                    });
                    
                    if (allocResp.ok) {
                        // Start the run
                        await fetch(`${API_BASE}/runs/${runId}/start`, {
                            method: 'POST'
                        });
                    }
                }
            } catch (allocError) {
                console.error('Auto-allocation failed:', allocError);
                // Continue anyway - job is created but not started
            }
        }
        
        // Close modal and refresh
        closeNewJobModal();
        await fetchAndUpdate();
        
        // Show success message
        showSuccess(`Job "${jobName}" created successfully!`);
        
    } catch (error) {
        errorDiv.textContent = error.message;
        errorDiv.style.display = 'block';
        console.error('Error creating job:', error);
    }
}

function showSuccess(message) {
    // Create a temporary success message
    const successDiv = document.createElement('div');
    successDiv.style.cssText = `
        position: fixed;
        top: 100px;
        right: 30px;
        background: linear-gradient(135deg, #10b981, #059669);
        color: white;
        padding: 16px 24px;
        border-radius: 8px;
        box-shadow: 0 8px 24px rgba(16, 185, 129, 0.3);
        z-index: 10000;
        animation: slideIn 0.3s ease;
        font-size: 14px;
        font-weight: 500;
    `;
    successDiv.textContent = message;
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
        successDiv.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => successDiv.remove(), 300);
    }, 3000);
}
