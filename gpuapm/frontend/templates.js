/**
 * Templates & Reproducibility JavaScript
 * Handles run templates, environment snapshots, and experiment tracking
 */

// Global state for templates
let templatesData = {
    templates: [],
    snapshots: [],
    experiments: [],
    templateStats: null,
    experimentStats: null
};

// ==================== Tab Switching ====================

function switchTemplatesTab(tabName) {
    // Update button states
    document.querySelectorAll('.templates-tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.templatesTab === tabName) {
            btn.classList.add('active');
        }
    });

    // Update content visibility
    document.querySelectorAll('.templates-tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`templates-${tabName}-tab`).classList.add('active');

    // Load data for the selected tab
    if (tabName === 'templates') {
        loadTemplates();
        loadTemplateStats();
    } else if (tabName === 'snapshots') {
        loadSnapshots();
    } else if (tabName === 'experiments') {
        loadExperiments();
        loadExperimentStats();
    }
}

// Initialize templates tab switching
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.templates-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            switchTemplatesTab(btn.dataset.templatesTab);
        });
    });
});

// ==================== Templates ====================

async function loadTemplates() {
    try {
        const response = await fetch(`${API_BASE}/templates`);
        templatesData.templates = await response.json();
        renderTemplates();
    } catch (error) {
        console.error('Error loading templates:', error);
    }
}

function renderTemplates() {
    const grid = document.getElementById('templates-list-grid');
    if (!templatesData.templates || templatesData.templates.length === 0) {
        grid.innerHTML = '<p class="empty-state">No templates found. Create one to get started!</p>';
        return;
    }

    grid.innerHTML = templatesData.templates.map(template => `
        <div class="template-card">
            <div class="template-header">
                <h3>${template.name}</h3>
                <span class="template-type-badge">${template.template_type}</span>
            </div>
            <p class="template-description">${template.description || 'No description'}</p>
            <div class="template-details">
                <div><strong>GPU:</strong> ${template.gpu_count || 'N/A'} × ${template.gpu_type || 'Any'}</div>
                <div><strong>Uses:</strong> ${template.use_count}</div>
                <div><strong>Runs:</strong> ${template.run_count}</div>
            </div>
            <div class="template-actions">
                <button class="btn-primary" onclick="cloneRunFromTemplate('${template.template_id}')">Clone Run</button>
                <button class="btn-secondary" onclick="viewTemplateDetails('${template.template_id}')">Details</button>
            </div>
        </div>
    `).join('');
}

async function loadTemplateStats() {
    try {
        const response = await fetch(`${API_BASE}/templates/stats`);
        templatesData.templateStats = await response.json();
        renderTemplateStats();
    } catch (error) {
        console.error('Error loading template stats:', error);
    }
}

function renderTemplateStats() {
    if (!templatesData.templateStats) return;

    document.getElementById('template-total-count').textContent = templatesData.templateStats.total_templates || 0;
    document.getElementById('template-total-uses').textContent = templatesData.templateStats.total_uses || 0;
    document.getElementById('template-total-runs').textContent = templatesData.templateStats.total_runs || 0;
}

async function cloneRunFromTemplate(templateId) {
    try {
        const response = await fetch(`${API_BASE}/runs/clone`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                template_id: templateId,
                run_name: `Run from template ${new Date().toISOString().slice(0, 19)}`
            })
        });

        if (!response.ok) throw new Error('Failed to clone run');

        const run = await response.json();
        alert(`Run ${run.name} created successfully!`);

        // Refresh data
        loadOverview();
        loadRuns();
    } catch (error) {
        console.error('Error cloning run:', error);
        alert('Failed to clone run from template');
    }
}

function viewTemplateDetails(templateId) {
    alert(`Template details for ${templateId} - Full UI coming soon!`);
}

function showCreateTemplateModal() {
    alert('Create template modal - Full UI coming soon!');
}

function showTemplateFromRunModal() {
    alert('Create template from run modal - Full UI coming soon!');
}

// ==================== Snapshots ====================

async function loadSnapshots() {
    try {
        const response = await fetch(`${API_BASE}/snapshots`);
        templatesData.snapshots = await response.json();
        renderSnapshots();
    } catch (error) {
        console.error('Error loading snapshots:', error);
    }
}

function renderSnapshots() {
    const grid = document.getElementById('snapshots-list-grid');
    if (!templatesData.snapshots || templatesData.snapshots.length === 0) {
        grid.innerHTML = '<p class="empty-state">No snapshots found. Create one to capture your environment!</p>';
        return;
    }

    grid.innerHTML = templatesData.snapshots.map(snapshot => `
        <div class="template-card">
            <div class="template-header">
                <h3>${snapshot.name}</h3>
                <span class="template-type-badge">snapshot</span>
            </div>
            <div class="template-details">
                <div><strong>Run:</strong> ${snapshot.run_id}</div>
                <div><strong>Python:</strong> ${snapshot.python_version || 'N/A'}</div>
                <div><strong>CUDA:</strong> ${snapshot.cuda_version || 'N/A'}</div>
                <div><strong>Docker:</strong> ${snapshot.docker_image || 'N/A'}</div>
            </div>
            <div class="template-actions">
                <button class="btn-secondary" onclick="viewSnapshotDetails('${snapshot.snapshot_id}')">View Details</button>
            </div>
        </div>
    `).join('');
}

function viewSnapshotDetails(snapshotId) {
    alert(`Snapshot details for ${snapshotId} - Full UI coming soon!`);
}

function showCreateSnapshotModal() {
    alert('Create snapshot modal - Full UI coming soon!');
}

// ==================== Experiments ====================

async function loadExperiments() {
    try {
        const response = await fetch(`${API_BASE}/experiments`);
        templatesData.experiments = await response.json();
        renderExperiments();
    } catch (error) {
        console.error('Error loading experiments:', error);
    }
}

function renderExperiments() {
    const grid = document.getElementById('experiments-list-grid');
    if (!templatesData.experiments || templatesData.experiments.length === 0) {
        grid.innerHTML = '<p class="empty-state">No experiments found. Create one to start tracking!</p>';
        return;
    }

    grid.innerHTML = templatesData.experiments.map(experiment => `
        <div class="template-card">
            <div class="template-header">
                <h3>${experiment.name}</h3>
                <span class="status-badge status-${experiment.status}">${experiment.status}</span>
            </div>
            <p class="template-description">${experiment.description || 'No description'}</p>
            <div class="template-details">
                <div><strong>Run:</strong> ${experiment.run_id}</div>
                <div><strong>Platform:</strong> ${experiment.platform}</div>
                <div><strong>Metrics:</strong> ${experiment.metric_count || 0}</div>
            </div>
            <div class="template-actions">
                <button class="btn-primary" onclick="viewExperimentMetrics('${experiment.experiment_id}')">View Metrics</button>
                <button class="btn-secondary" onclick="viewExperimentDetails('${experiment.experiment_id}')">Details</button>
            </div>
        </div>
    `).join('');
}

async function loadExperimentStats() {
    try {
        const response = await fetch(`${API_BASE}/experiments/stats`);
        templatesData.experimentStats = await response.json();
        renderExperimentStats();
    } catch (error) {
        console.error('Error loading experiment stats:', error);
    }
}

function renderExperimentStats() {
    if (!templatesData.experimentStats) return;

    document.getElementById('experiment-total-count').textContent = templatesData.experimentStats.total_experiments || 0;
    document.getElementById('experiment-running-count').textContent = templatesData.experimentStats.running || 0;
    document.getElementById('experiment-completed-count').textContent = templatesData.experimentStats.completed || 0;
}

function viewExperimentMetrics(experimentId) {
    alert(`Experiment metrics for ${experimentId} - Full UI coming soon!`);
}

function viewExperimentDetails(experimentId) {
    alert(`Experiment details for ${experimentId} - Full UI coming soon!`);
}

function showCreateExperimentModal() {
    alert('Create experiment modal - Full UI coming soon!');
}

// ==================== Auto-load on Tab Switch ====================

// Hook into the main tab switching to load templates data
const originalSwitchTab = window.switchTab;
if (originalSwitchTab) {
    window.switchTab = function(tabName) {
        originalSwitchTab(tabName);
        if (tabName === 'templates') {
            switchTemplatesTab('templates');
        }
    };
}
