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

    container.innerHTML = autoscaleData.providers.map(provider => {
        const enabledBadge = provider.enabled ? 'badge-success' : 'badge-secondary';
        const enabledText = provider.enabled ? 'Enabled' : 'Disabled';
        const pricingCount = Object.keys(provider.pricing || {}).length;

        return `
        <div class="autoscale-card">
            <div class="autoscale-card-header">
                <h3>${provider.display_name}</h3>
                <span class="badge ${enabledBadge}">${enabledText}</span>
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
                    <span class="detail-value">${pricingCount} configured</span>
                </div>
            </div>
        </div>`;
    }).join('');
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
    alert('Add Provider modal - To be implemented\\nUse API: POST /api/cloud/providers');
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

    container.innerHTML = autoscaleData.templates.map(template => {
        const description = template.description ? `<p style="margin-top: 12px; color: #666;">${template.description}</p>` : '';

        return `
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
                ${description}
            </div>
        </div>`;
    }).join('');
}

function showAddTemplateModal() {
    alert('Create Template modal - To be implemented\\nUse API: POST /api/cloud/templates');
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

    container.innerHTML = autoscaleData.policies.map(policy => {
        const enabledBadge = policy.enabled ? 'badge-success' : 'badge-secondary';
        const enabledText = policy.enabled ? 'Enabled' : 'Disabled';

        return `
        <div class="autoscale-card">
            <div class="autoscale-card-header">
                <h3>${policy.name}</h3>
                <span class="badge ${enabledBadge}">${enabledText}</span>
            </div>
            <div class="autoscale-card-body">
                <div class="detail-row">
                    <span class="detail-label">Metric:</span>
                    <span class="detail-value">${policy.target_metric}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Scale Up:</span>
                    <span class="detail-value">&gt; ${policy.scale_up_threshold}%</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Scale Down:</span>
                    <span class="detail-value">&lt; ${policy.scale_down_threshold}%</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Node Range:</span>
                    <span class="detail-value">${policy.min_nodes} - ${policy.max_nodes}</span>
                </div>
            </div>
        </div>`;
    }).join('');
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
    const runningBadge = status.running ? 'badge-success' : 'badge-secondary';
    const runningText = status.running ? 'Running' : 'Stopped';
    const trend = status.demand_prediction?.trend || 'unknown';

    container.innerHTML = `
        <div class="autoscale-card">
            <div class="autoscale-card-header">
                <h3>Autoscaler Status</h3>
                <span class="badge ${runningBadge}">${runningText}</span>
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
                    <span class="detail-value">${trend}</span>
                </div>
            </div>
        </div>
    `;
}

function showAddPolicyModal() {
    alert('Create Policy modal - To be implemented\\nUse API: POST /api/autoscale/policies');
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

    container.innerHTML = recommendations.map((rec, index) => {
        const recommended = index === 0 ? 'recommended' : '';
        const totalCost = rec.estimated_total_cost ? `
            <div class="detail-row">
                <span class="detail-label">Estimated Total:</span>
                <span class="detail-value">$${rec.estimated_total_cost.toFixed(2)}</span>
            </div>
        ` : '';
        const reasons = rec.reasoning.map(reason => `<li>${reason}</li>`).join('');

        return `
        <div class="autoscale-card ${recommended}">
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
                ${totalCost}
                <div style="margin-top: 12px;">
                    <strong>Why this GPU:</strong>
                    <ul style="margin-top: 8px; padding-left: 20px;">
                        ${reasons}
                    </ul>
                </div>
            </div>
        </div>`;
    }).join('');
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

    container.innerHTML = placements.map((placement, index) => {
        const recommended = index === 0 ? 'recommended' : '';
        const totalCost = placement.estimated_total_cost ? `
            <div class="detail-row">
                <span class="detail-label">Total Cost:</span>
                <span class="detail-value">$${placement.estimated_total_cost.toFixed(2)}</span>
            </div>
        ` : '';
        const latency = placement.latency_ms ? `
            <div class="detail-row">
                <span class="detail-label">Latency:</span>
                <span class="detail-value">${placement.latency_ms}ms</span>
            </div>
        ` : '';
        const reasons = placement.reasoning.map(reason => `<li>${reason}</li>`).join('');

        return `
        <div class="autoscale-card ${recommended}">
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
                ${totalCost}
                <div class="detail-row">
                    <span class="detail-label">Performance:</span>
                    <span class="detail-value">${placement.estimated_performance_score.toFixed(1)}/100</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Availability:</span>
                    <span class="detail-value">${placement.availability_score.toFixed(1)}/100</span>
                </div>
                ${latency}
                <div style="margin-top: 12px;">
                    <strong>Reasoning:</strong>
                    <ul style="margin-top: 8px; padding-left: 20px;">
                        ${reasons}
                    </ul>
                </div>
            </div>
        </div>`;
    }).join('');
}
