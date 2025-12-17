"""
GPU APM - FastAPI Application
Multi-node GPU Cluster Management with async support
"""
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
from typing import Optional

from services.cluster_manager import ClusterManager
from services.cost_analytics import CostAnalytics
from services.scheduler import Scheduler
from services.user_manager import UserManager
from models.run import RunStatus
from models.user import UserRole
from models.metrics import MetricsHistoryManager
from models.cloud_provider import (
    CloudProviderManager,
    ProviderConfig,
    NodeTemplate,
    CloudProviderType
)
from services.autoscaler import AutoScaler, AutoScalePolicy, ScalingMetric
from services.gpu_matcher import (
    GPUMatcher,
    WorkloadCharacteristics,
    WorkloadType,
    MemoryRequirement,
    ComputeIntensity
)
from services.cloud_optimizer import (
    CloudOptimizer,
    WorkloadRequirements,
    OptimizationGoal,
    PlacementStrategy
)
from services.template_manager import TemplateManager
from services.experiment_tracker import ExperimentTracker, ExperimentPlatform
from models.template import TemplateType
from api.schemas import (
    RegisterNodeRequest,
    UpdateNodeMetricsRequest,
    CreateRunRequest,
    UpdateRunMetricsRequest,
    AllocateResourcesRequest,
    FindResourcesRequest,
    MessageResponse,
    CreateOrganizationRequest,
    UpdateOrganizationSettingsRequest,
    CreateTeamRequest,
    CreateUserRequest,
    LoginRequest,
    UpdateUserRoleRequest,
    CreateRunApprovalRequest,
    ApproveRunRequest,
    RejectRunRequest,
    CreateProviderConfigRequest,
    UpdateProviderPricingRequest,
    CreateNodeTemplateRequest,
    CreateProvisionRequest,
    CreateAutoScalePolicyRequest,
    UpdateAutoScalePolicyRequest,
    GetGPURecommendationsRequest,
    FindOptimalPlacementRequest,
    MigrationRecommendationRequest,
    CreateTemplateRequest,
    UpdateTemplateRequest,
    CreateTemplateFromRunRequest,
    CloneTemplateRequest,
    CloneRunFromTemplateRequest,
    CreateSnapshotRequest,
    CompareSnapshotsRequest,
    CreateExperimentRequest,
    LogMetricRequest,
    LogMetricsRequest,
    LogArtifactRequest,
    CompareExperimentsRequest,
    ConfigureMLflowRequest,
    ConfigureWandbRequest,
    ConfigureTensorBoardRequest,
    SearchTemplatesRequest,
    RecommendTemplatesRequest,
)

# Initialize FastAPI app
app = FastAPI(
    title="GPU APM API",
    description="Multi-node GPU Cluster Management System",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global cluster manager
cluster = ClusterManager()
cost_analytics = CostAnalytics(cluster)
scheduler = Scheduler(cluster)
user_manager = UserManager()
metrics_history = MetricsHistoryManager()

# Auto-scaling and cloud management
cloud_manager = CloudProviderManager()
autoscaler = AutoScaler(cloud_manager)
gpu_matcher = GPUMatcher(cloud_manager)
cloud_optimizer = CloudOptimizer(cloud_manager)

# Template management and experiment tracking
template_manager = TemplateManager()
experiment_tracker = ExperimentTracker()


# ============================================================================
# Cluster & Statistics Endpoints
# ============================================================================

@app.get("/api/cluster/stats")
async def get_cluster_stats():
    """Get overall cluster statistics"""
    return cluster.get_cluster_stats()


@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'nodes': len(cluster.nodes),
        'runs': len(cluster.runs)
    }


# ============================================================================
# Node Management Endpoints
# ============================================================================

@app.get("/api/nodes")
async def get_nodes():
    """Get all nodes"""
    nodes = cluster.get_all_nodes()
    return [node.to_dict() for node in nodes]


@app.get("/api/nodes/{node_id}")
async def get_node(node_id: str):
    """Get specific node"""
    node = cluster.get_node(node_id)
    if not node:
        raise HTTPException(status_code=404, detail=f'Node {node_id} not found')
    return node.to_dict()


@app.post("/api/nodes", status_code=201)
async def register_node(request: RegisterNodeRequest):
    """Register a new node"""
    try:
        node = cluster.register_node(
            request.node_id,
            request.hostname,
            [gpu.model_dump() for gpu in request.gpus]
        )
        return node.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.delete("/api/nodes/{node_id}")
async def remove_node(node_id: str):
    """Remove a node"""
    try:
        cluster.remove_node(node_id)
        return MessageResponse(message=f'Node {node_id} removed')
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/nodes/{node_id}/heartbeat")
async def node_heartbeat(node_id: str):
    """Update node heartbeat"""
    try:
        cluster.node_heartbeat(node_id)
        return MessageResponse(message='Heartbeat updated')
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@app.post("/api/nodes/{node_id}/metrics")
async def update_node_metrics(node_id: str, request: UpdateNodeMetricsRequest):
    """Update node metrics"""
    node = cluster.get_node(node_id)
    if not node:
        raise HTTPException(status_code=404, detail=f'Node {node_id} not found')

    # Update system metrics
    if request.system_metrics:
        node.update_system_metrics(request.system_metrics)
        # Record to historical metrics
        metrics_history.record_node_system_metrics(node_id, request.system_metrics)

    # Update GPU metrics
    if request.gpu_metrics:
        for gpu_id_str, metrics in request.gpu_metrics.items():
            gpu_id = int(gpu_id_str)
            gpu = node.get_gpu(gpu_id)
            if gpu:
                gpu.update_metrics(metrics)
                # Record to historical metrics
                metrics_history.record_node_gpu_metrics(node_id, gpu_id_str, metrics)

    return MessageResponse(message='Metrics updated')


# ============================================================================
# Run Management Endpoints
# ============================================================================

@app.get("/api/runs")
async def get_runs(
    status: Optional[str] = Query(None),
    owner: Optional[str] = Query(None)
):
    """Get all runs, optionally filtered by status or owner"""
    runs = cluster.get_all_runs()

    if status:
        try:
            status_enum = RunStatus(status)
            runs = [r for r in runs if r.status == status_enum]
        except ValueError:
            raise HTTPException(status_code=400, detail=f'Invalid status: {status}')

    if owner:
        runs = [r for r in runs if r.owner == owner]

    return [run.to_dict() for run in runs]


@app.get("/api/runs/{run_id}")
async def get_run(run_id: str):
    """Get specific run"""
    run = cluster.get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail=f'Run {run_id} not found')
    return run.to_dict()


@app.post("/api/runs", status_code=201)
async def create_run(request: CreateRunRequest):
    """Create a new run"""
    try:
        run = cluster.create_run(
            request.run_id,
            request.name,
            request.owner,
            request.workload_type,
            request.priority
        )
        return run.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.delete("/api/runs/{run_id}")
async def delete_run(run_id: str):
    """Delete a run"""
    try:
        cluster.delete_run(run_id)
        return MessageResponse(message=f'Run {run_id} deleted')
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/runs/{run_id}/start")
async def start_run(run_id: str):
    """Start a run"""
    run = cluster.get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail=f'Run {run_id} not found')

    try:
        run.start()
        return run.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/runs/{run_id}/stop")
async def stop_run(run_id: str):
    """Stop a run"""
    run = cluster.get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail=f'Run {run_id} not found')

    try:
        run.stop()
        cluster.deallocate_run_resources(run_id)
        return run.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/runs/{run_id}/complete")
async def complete_run(run_id: str):
    """Mark run as completed"""
    run = cluster.get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail=f'Run {run_id} not found')

    try:
        run.complete()
        cluster.deallocate_run_resources(run_id)
        return run.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/runs/{run_id}/metrics")
async def update_run_metrics(run_id: str, request: UpdateRunMetricsRequest):
    """Update run training metrics"""
    run = cluster.get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail=f'Run {run_id} not found')

    if request.training_metrics:
        run.update_training_metrics(request.training_metrics)
        # Record to historical metrics
        metrics_history.record_run_training_metrics(run_id, request.training_metrics)

    if request.cost:
        run.update_cost(
            request.cost.get('total_cost', run.total_cost),
            request.cost.get('gpu_hours', run.gpu_hours)
        )
        # Record cost history
        metrics_history.record_run_cost(run_id, request.cost)

    return MessageResponse(message='Metrics updated')


# ============================================================================
# Resource Allocation Endpoints
# ============================================================================

@app.post("/api/allocate")
async def allocate_resources(request: AllocateResourcesRequest):
    """Allocate resources to a run"""
    try:
        allocations = [alloc.model_dump() for alloc in request.allocations]
        cluster.allocate_resources_to_run(request.run_id, allocations)
        run = cluster.get_run(request.run_id)
        return run.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/allocate/find")
async def find_resources(request: FindResourcesRequest):
    """Find available resources"""
    try:
        allocations = cluster.find_available_gpus(
            request.count,
            request.gpu_type,
            request.prefer_same_node
        )
        return {'allocations': allocations}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/deallocate/{run_id}")
async def deallocate_resources(run_id: str):
    """Deallocate all resources for a run"""
    try:
        cluster.deallocate_run_resources(run_id)
        return MessageResponse(message=f'Resources deallocated for run {run_id}')
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


# ============================================================================
# Cost Analytics Endpoints
# ============================================================================

@app.get("/api/cost/summary")
async def get_cost_summary():
    """Get overall cost summary"""
    return cost_analytics.get_cluster_cost_summary()


@app.get("/api/cost/burn-rate")
async def get_burn_rate():
    """Get current cost burn rate"""
    return cost_analytics.get_active_cost_burn_rate()


@app.get("/api/cost/idle-waste")
async def get_idle_waste(threshold: float = Query(20.0, description="Utilization threshold %")):
    """Detect idle GPU waste"""
    return cost_analytics.detect_idle_gpu_waste(threshold)


@app.get("/api/cost/provider-comparison")
async def get_provider_comparison():
    """Compare costs across providers"""
    return cost_analytics.get_provider_comparison()


@app.get("/api/cost/recommendations")
async def get_cost_recommendations():
    """Get cost optimization recommendations"""
    return cost_analytics.get_optimization_recommendations()


# ============================================================================
# Scheduler & Queue Management Endpoints
# ============================================================================

@app.get("/api/scheduler/status")
async def get_scheduler_status():
    """Get scheduler status and queue information"""
    return scheduler.get_scheduler_status()


@app.get("/api/scheduler/queue")
async def get_queue():
    """Get current job queue"""
    return scheduler.get_queue_status()


@app.post("/api/scheduler/queue/add")
async def add_to_queue(
    run_id: str,
    gpu_count: int,
    gpu_type: Optional[str] = None,
    prefer_same_node: bool = True,
    preemptible: bool = True
):
    """
    Add a run to the scheduling queue

    Args:
        run_id: ID of the run to queue
        gpu_count: Number of GPUs needed
        gpu_type: Specific GPU type (optional)
        prefer_same_node: Prefer allocating all GPUs on same node
        preemptible: Can this run be preempted by higher priority jobs
    """
    try:
        gpu_requirements = {
            'count': gpu_count,
            'gpu_type': gpu_type,
            'prefer_same_node': prefer_same_node,
            'preemptible': preemptible
        }
        queued_run = scheduler.add_to_queue(run_id, gpu_requirements)

        return {
            'message': f'Run {run_id} added to queue',
            'position': len(scheduler.queue),
            'estimated_wait_time': queued_run.estimated_wait_time
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/scheduler/queue/remove/{run_id}")
async def remove_from_queue(run_id: str):
    """Remove a run from the queue"""
    scheduler.remove_from_queue(run_id)
    return MessageResponse(message=f'Run {run_id} removed from queue')


@app.post("/api/scheduler/auto-allocate")
async def trigger_auto_allocate():
    """Manually trigger auto-allocation for queued runs"""
    allocated = scheduler.try_auto_allocate()
    return {
        'allocated_runs': allocated,
        'count': len(allocated)
    }


@app.post("/api/scheduler/schedule")
async def trigger_scheduler():
    """
    Trigger scheduler with preemption support
    This will try auto-allocation first, then preemption if needed for high-priority jobs
    """
    results = scheduler.schedule_with_preemption()
    return results


@app.get("/api/scheduler/wait-time/{run_id}")
async def get_wait_time(run_id: str):
    """Get estimated wait time for a queued run"""
    wait_time = scheduler.get_estimated_wait_time(run_id)
    if wait_time is None:
        raise HTTPException(status_code=404, detail=f'Run {run_id} not in queue')

    return {
        'run_id': run_id,
        'estimated_wait_time_seconds': wait_time,
        'estimated_wait_time_minutes': wait_time / 60,
        'estimated_wait_time_hours': wait_time / 3600
    }


@app.post("/api/scheduler/preempt/{run_id}")
async def preempt_run(run_id: str, reason: str = "Manual preemption"):
    """Manually preempt a running job"""
    try:
        scheduler.preempt_run(run_id, reason)
        return MessageResponse(message=f'Run {run_id} preempted')
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/scheduler/resume/{run_id}")
async def resume_preempted_run(run_id: str):
    """Try to resume a preempted run"""
    success = scheduler.resume_preempted_run(run_id)
    if success:
        return MessageResponse(message=f'Run {run_id} resumed')
    else:
        return {
            'message': 'Could not resume run - resources not available',
            'run_id': run_id
        }


@app.get("/api/scheduler/preempted")
async def get_preempted_runs():
    """Get list of preempted runs"""
    return {
        'preempted_runs': list(scheduler.preempted_runs.keys()),
        'details': scheduler.preempted_runs
    }


# ============================================================================
# Historical Metrics & Analytics Endpoints
# ============================================================================

# Node Historical Metrics
@app.get("/api/history/nodes/{node_id}/gpu/{gpu_id}/trend")
async def get_gpu_utilization_trend(
    node_id: str,
    gpu_id: str,
    hours: int = Query(24, description="Number of hours to look back")
):
    """Get GPU utilization trend over time"""
    node_history = metrics_history.get_node_history(node_id)
    if not node_history:
        raise HTTPException(status_code=404, detail=f'No historical data for node {node_id}')

    trend = node_history.get_gpu_utilization_trend(gpu_id, hours)
    return {'node_id': node_id, 'gpu_id': gpu_id, 'hours': hours, 'data': trend}


@app.get("/api/history/nodes/{node_id}/system/trend")
async def get_system_resource_trend(
    node_id: str,
    hours: int = Query(24, description="Number of hours to look back")
):
    """Get system resource trend over time"""
    node_history = metrics_history.get_node_history(node_id)
    if not node_history:
        raise HTTPException(status_code=404, detail=f'No historical data for node {node_id}')

    trend = node_history.get_system_resource_trend(hours)
    return {'node_id': node_id, 'hours': hours, 'data': trend}


# Run Historical Metrics
@app.get("/api/history/runs/{run_id}/training/{metric_name}")
async def get_training_curve(run_id: str, metric_name: str = "loss"):
    """Get training curve for a specific metric"""
    run_history = metrics_history.get_run_history(run_id)
    if not run_history:
        raise HTTPException(status_code=404, detail=f'No historical data for run {run_id}')

    curve = run_history.get_training_curve(metric_name)
    return {'run_id': run_id, 'metric': metric_name, 'data': curve}


@app.get("/api/history/runs/{run_id}/resources")
async def get_run_resource_utilization(
    run_id: str,
    hours: Optional[int] = Query(None, description="Number of hours to look back")
):
    """Get resource utilization for a run"""
    run_history = metrics_history.get_run_history(run_id)
    if not run_history:
        raise HTTPException(status_code=404, detail=f'No historical data for run {run_id}')

    resources = run_history.get_resource_utilization(hours)
    return {'run_id': run_id, 'data': resources}


@app.get("/api/history/runs/{run_id}/efficiency")
async def get_run_efficiency(run_id: str):
    """Get efficiency score for a run"""
    run_history = metrics_history.get_run_history(run_id)
    if not run_history:
        raise HTTPException(status_code=404, detail=f'No historical data for run {run_id}')

    efficiency = run_history.get_efficiency_score()
    return {'run_id': run_id, **efficiency}


# Run Comparison
@app.post("/api/history/runs/compare")
async def compare_runs(run_ids: list[str], metric_name: str = "loss"):
    """Compare training curves across multiple runs"""
    comparison = metrics_history.compare_runs(run_ids, metric_name)
    return {'metric': metric_name, 'runs': comparison}


# Cluster Analytics
@app.get("/api/history/cluster/efficiency")
async def get_cluster_efficiency_report(
    hours: int = Query(24, description="Number of hours to analyze")
):
    """Get cluster-wide efficiency report"""
    report = metrics_history.get_cluster_efficiency_report(hours)
    return report


@app.get("/api/history/nodes/performance")
async def get_node_performance_trends(
    hours: int = Query(24, description="Number of hours to analyze")
):
    """Get performance trends for all nodes"""
    trends = metrics_history.get_node_performance_trends(hours)
    return {'hours': hours, 'nodes': trends}


# ============================================================================
# User & Organization Management Endpoints
# ============================================================================

# ========== Organization Management ==========

@app.post("/api/organizations", status_code=201)
async def create_organization(request: CreateOrganizationRequest):
    """Create a new organization"""
    try:
        org = user_manager.create_organization(
            request.org_id,
            request.name,
            request.plan,
            request.monthly_budget
        )
        return org.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/organizations")
async def get_organizations():
    """Get all organizations"""
    orgs = user_manager.get_all_organizations()
    return [org.to_dict() for org in orgs]


@app.get("/api/organizations/{org_id}")
async def get_organization(org_id: str):
    """Get specific organization"""
    org = user_manager.get_organization(org_id)
    if not org:
        raise HTTPException(status_code=404, detail=f'Organization {org_id} not found')
    return org.to_dict()


@app.put("/api/organizations/{org_id}/settings")
async def update_organization_settings(org_id: str, request: UpdateOrganizationSettingsRequest):
    """Update organization settings"""
    try:
        user_manager.update_organization_settings(
            org_id,
            request.require_run_approval,
            request.auto_approve_threshold,
            request.monthly_budget
        )
        org = user_manager.get_organization(org_id)
        return org.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@app.get("/api/organizations/{org_id}/billing")
async def get_organization_billing(org_id: str):
    """Get organization billing summary"""
    try:
        return user_manager.get_organization_billing_summary(org_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


# ========== Team Management ==========

@app.post("/api/teams", status_code=201)
async def create_team(request: CreateTeamRequest):
    """Create a new team"""
    try:
        team = user_manager.create_team(
            request.team_id,
            request.name,
            request.organization_id,
            request.lead_user_id,
            request.monthly_gpu_hours_quota,
            request.monthly_budget
        )
        return team.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/teams")
async def get_all_teams():
    """Get all teams"""
    teams = list(user_manager.teams.values())
    return [team.to_dict() for team in teams]


@app.get("/api/teams/{team_id}")
async def get_team(team_id: str):
    """Get specific team"""
    team = user_manager.get_team(team_id)
    if not team:
        raise HTTPException(status_code=404, detail=f'Team {team_id} not found')

    # Include member count
    members = user_manager.get_users_by_team(team_id)
    team_dict = team.to_dict()
    team_dict['member_count'] = len(members)
    return team_dict


@app.get("/api/organizations/{org_id}/teams")
async def get_organization_teams(org_id: str):
    """Get all teams in an organization"""
    org = user_manager.get_organization(org_id)
    if not org:
        raise HTTPException(status_code=404, detail=f'Organization {org_id} not found')

    teams = user_manager.get_teams_by_organization(org_id)
    return [team.to_dict() for team in teams]


@app.post("/api/teams/{team_id}/users/{user_id}")
async def add_user_to_team(team_id: str, user_id: str):
    """Add user to a team"""
    try:
        user_manager.add_user_to_team(user_id, team_id)
        return MessageResponse(message=f'User {user_id} added to team {team_id}')
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.delete("/api/teams/{team_id}/users/{user_id}")
async def remove_user_from_team(team_id: str, user_id: str):
    """Remove user from a team"""
    try:
        user_manager.remove_user_from_team(user_id, team_id)
        return MessageResponse(message=f'User {user_id} removed from team {team_id}')
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ========== User Management ==========

@app.post("/api/users", status_code=201)
async def create_user(request: CreateUserRequest):
    """Create a new user"""
    try:
        # Convert role string to enum
        role = UserRole(request.role)

        user = user_manager.create_user(
            request.user_id,
            request.email,
            request.name,
            request.organization_id,
            request.password,
            role,
            request.team_ids
        )

        # Don't return password hash
        user_dict = user.to_dict()
        return user_dict
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/users")
async def get_users(
    organization_id: Optional[str] = Query(None),
    team_id: Optional[str] = Query(None)
):
    """Get all users, optionally filtered by organization or team"""
    if organization_id:
        users = user_manager.get_users_by_organization(organization_id)
    elif team_id:
        users = user_manager.get_users_by_team(team_id)
    else:
        users = list(user_manager.users.values())

    return [user.to_dict() for user in users]


@app.get("/api/users/{user_id}")
async def get_user(user_id: str):
    """Get specific user"""
    user = user_manager.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail=f'User {user_id} not found')
    return user.to_dict()


@app.put("/api/users/{user_id}/role")
async def update_user_role(user_id: str, request: UpdateUserRoleRequest):
    """Update user role"""
    try:
        role = UserRole(request.role)
        user_manager.update_user_role(user_id, role)
        user = user_manager.get_user(user_id)
        return user.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ========== Authentication ==========

@app.post("/api/auth/login")
async def login(request: LoginRequest):
    """Login user"""
    session_token = user_manager.authenticate(request.email, request.password)
    if not session_token:
        raise HTTPException(status_code=401, detail='Invalid credentials')

    user = user_manager.get_user_by_session(session_token)
    return {
        'session_token': session_token,
        'user': user.to_dict()
    }


@app.post("/api/auth/logout")
async def logout(session_token: str):
    """Logout user"""
    user_manager.logout(session_token)
    return MessageResponse(message='Logged out successfully')


@app.get("/api/auth/me")
async def get_current_user(session_token: str):
    """Get current user from session token"""
    user = user_manager.get_user_by_session(session_token)
    if not user:
        raise HTTPException(status_code=401, detail='Invalid session')
    return user.to_dict()


# ========== Run Approval System ==========

@app.post("/api/approvals", status_code=201)
async def create_run_approval(request: CreateRunApprovalRequest):
    """Create a run approval request"""
    try:
        approval = user_manager.create_run_approval(
            request.approval_id,
            request.run_id,
            request.run_id,  # Using run_id as requested_by for now - should be user_id
            request.gpu_count,
            request.gpu_type,
            request.estimated_duration_hours,
            request.justification
        )
        return approval.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/approvals/pending")
async def get_pending_approvals(organization_id: Optional[str] = Query(None)):
    """Get pending approval requests"""
    approvals = user_manager.get_pending_approvals(organization_id)
    return [approval.to_dict() for approval in approvals]


@app.post("/api/approvals/{approval_id}/approve")
async def approve_run(approval_id: str, request: ApproveRunRequest, reviewer_id: str = Query(...)):
    """Approve a run request"""
    try:
        user_manager.approve_run(approval_id, reviewer_id, request.notes)
        approval = user_manager.run_approvals.get(approval_id)
        return approval.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/approvals/{approval_id}/reject")
async def reject_run(approval_id: str, request: RejectRunRequest, reviewer_id: str = Query(...)):
    """Reject a run request"""
    try:
        user_manager.reject_run(approval_id, reviewer_id, request.reason)
        approval = user_manager.run_approvals.get(approval_id)
        return approval.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/users/{user_id}/approvals")
async def get_user_approvals(user_id: str):
    """Get all approval requests by a user"""
    approvals = user_manager.get_user_approvals(user_id)
    return [approval.to_dict() for approval in approvals]


# ============================================================================
# Auto-scaling & Cloud Provider Management Endpoints
# ============================================================================

# ========== Cloud Provider Configuration ==========

@app.post("/api/cloud/providers", status_code=201)
async def create_provider_config(request: CreateProviderConfigRequest):
    """Configure a cloud provider"""
    try:
        provider_type = CloudProviderType(request.provider)
        config = ProviderConfig(
            provider=provider_type,
            display_name=request.display_name,
            api_key=request.api_key,
            api_secret=request.api_secret,
            region=request.region,
            project_id=request.project_id,
            enabled=request.enabled,
            pricing=request.pricing or {},
            max_nodes=request.max_nodes,
            default_image=request.default_image,
            ssh_key=request.ssh_key
        )
        cloud_manager.add_provider(config)
        return config.dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/cloud/providers")
async def get_providers():
    """Get all configured cloud providers"""
    providers = cloud_manager.list_providers()
    return [p.dict() for p in providers]


@app.get("/api/cloud/providers/{provider}")
async def get_provider(provider: str):
    """Get specific provider configuration"""
    try:
        provider_type = CloudProviderType(provider)
        config = cloud_manager.provider_configs.get(provider_type)
        if not config:
            raise HTTPException(status_code=404, detail=f'Provider {provider} not found')
        return config.dict()
    except ValueError:
        raise HTTPException(status_code=400, detail=f'Invalid provider: {provider}')


@app.delete("/api/cloud/providers/{provider}")
async def remove_provider(provider: str):
    """Remove a cloud provider"""
    try:
        provider_type = CloudProviderType(provider)
        cloud_manager.remove_provider(provider_type)
        return MessageResponse(message=f'Provider {provider} removed')
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.put("/api/cloud/providers/{provider}/pricing")
async def update_provider_pricing(provider: str, request: UpdateProviderPricingRequest):
    """Update pricing for a GPU type"""
    try:
        provider_type = CloudProviderType(provider)
        config = cloud_manager.provider_configs.get(provider_type)
        if not config:
            raise HTTPException(status_code=404, detail=f'Provider {provider} not found')

        config.update_pricing(request.gpu_type, request.price)
        return config.dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/cloud/gpus/available")
async def get_available_gpus():
    """Get all available GPUs across all providers"""
    gpus = await cloud_manager.get_all_available_gpus()
    return {'gpus': gpus}


# ========== Node Templates ==========

@app.post("/api/cloud/templates", status_code=201)
async def create_node_template(request: CreateNodeTemplateRequest):
    """Create a node provisioning template"""
    try:
        preferred_providers = []
        if request.preferred_providers:
            preferred_providers = [CloudProviderType(p) for p in request.preferred_providers]

        template = NodeTemplate(
            template_id=request.template_id,
            name=request.name,
            description=request.description,
            gpu_type=request.gpu_type,
            gpu_count=request.gpu_count,
            cpu_cores=request.cpu_cores,
            ram_gb=request.ram_gb,
            disk_gb=request.disk_gb,
            image=request.image,
            python_version=request.python_version,
            cuda_version=request.cuda_version,
            setup_commands=request.setup_commands or [],
            preferred_providers=preferred_providers
        )
        cloud_manager.add_template(template)
        return template.dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/cloud/templates")
async def get_templates():
    """Get all node templates"""
    templates = cloud_manager.list_templates()
    return [t.dict() for t in templates]


@app.get("/api/cloud/templates/{template_id}")
async def get_template(template_id: str):
    """Get specific template"""
    template = cloud_manager.get_template(template_id)
    if not template:
        raise HTTPException(status_code=404, detail=f'Template {template_id} not found')
    return template.dict()


# ========== Node Provisioning ==========

@app.post("/api/cloud/provision", status_code=201)
async def provision_nodes(request: CreateProvisionRequest):
    """Request node provisioning"""
    try:
        target_provider = None
        if request.target_provider:
            target_provider = CloudProviderType(request.target_provider)

        provision_request = await cloud_manager.create_provision_request(
            template_id=request.template_id,
            node_count=request.node_count,
            target_provider=target_provider,
            max_cost_per_hour=request.max_cost_per_hour
        )

        if not provision_request:
            raise HTTPException(status_code=404, detail='Template not found')

        return provision_request.dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/cloud/provision/{request_id}")
async def get_provision_status(request_id: str):
    """Get provisioning request status"""
    request = cloud_manager.provision_requests.get(request_id)
    if not request:
        raise HTTPException(status_code=404, detail='Provision request not found')
    return request.dict()


# ========== Auto-scaling Policies ==========

@app.post("/api/autoscale/policies", status_code=201)
async def create_autoscale_policy(request: CreateAutoScalePolicyRequest):
    """Create an auto-scaling policy"""
    try:
        metric = ScalingMetric(request.target_metric)
        preferred_providers = []
        if request.preferred_providers:
            preferred_providers = [CloudProviderType(p) for p in request.preferred_providers]

        policy = AutoScalePolicy(
            policy_id=request.policy_id,
            name=request.name,
            enabled=request.enabled,
            template_id=request.template_id,
            min_nodes=request.min_nodes,
            max_nodes=request.max_nodes,
            target_metric=metric,
            scale_up_threshold=request.scale_up_threshold,
            scale_down_threshold=request.scale_down_threshold,
            scale_up_cooldown_minutes=request.scale_up_cooldown_minutes,
            scale_down_cooldown_minutes=request.scale_down_cooldown_minutes,
            preferred_providers=preferred_providers,
            max_cost_per_hour=request.max_cost_per_hour
        )
        autoscaler.add_policy(policy)
        return policy.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/autoscale/policies")
async def get_autoscale_policies():
    """Get all auto-scaling policies"""
    return autoscaler.list_policies()


@app.get("/api/autoscale/policies/{policy_id}")
async def get_autoscale_policy(policy_id: str):
    """Get specific auto-scaling policy"""
    policy = autoscaler.get_policy(policy_id)
    if not policy:
        raise HTTPException(status_code=404, detail='Policy not found')
    return policy.to_dict()


@app.put("/api/autoscale/policies/{policy_id}")
async def update_autoscale_policy(policy_id: str, request: UpdateAutoScalePolicyRequest):
    """Update auto-scaling policy"""
    policy = autoscaler.get_policy(policy_id)
    if not policy:
        raise HTTPException(status_code=404, detail='Policy not found')

    if request.enabled is not None:
        policy.enabled = request.enabled
    if request.min_nodes is not None:
        policy.min_nodes = request.min_nodes
    if request.max_nodes is not None:
        policy.max_nodes = request.max_nodes
    if request.scale_up_threshold is not None:
        policy.scale_up_threshold = request.scale_up_threshold
    if request.scale_down_threshold is not None:
        policy.scale_down_threshold = request.scale_down_threshold

    policy.updated_at = datetime.now()
    return policy.to_dict()


@app.delete("/api/autoscale/policies/{policy_id}")
async def delete_autoscale_policy(policy_id: str):
    """Delete auto-scaling policy"""
    autoscaler.remove_policy(policy_id)
    return MessageResponse(message=f'Policy {policy_id} deleted')


@app.get("/api/autoscale/status")
async def get_autoscale_status():
    """Get auto-scaler status"""
    return autoscaler.get_scaling_status()


# ========== GPU Matching & Recommendations ==========

@app.post("/api/gpu/recommend")
async def get_gpu_recommendations(request: GetGPURecommendationsRequest):
    """Get GPU recommendations for a workload"""
    try:
        workload_type = WorkloadType(request.workload_type)
        memory_req = MemoryRequirement(request.memory_requirement)
        compute_int = ComputeIntensity(request.compute_intensity)

        workload = WorkloadCharacteristics(
            workload_type=workload_type,
            model_size_gb=request.model_size_gb,
            batch_size=request.batch_size,
            sequence_length=request.sequence_length,
            precision=request.precision,
            memory_requirement=memory_req,
            compute_intensity=compute_int,
            multi_gpu=request.multi_gpu,
            requires_nvlink=request.requires_nvlink,
            budget_per_hour=request.budget_per_hour,
            duration_hours=request.duration_hours
        )

        recommendations = gpu_matcher.get_recommendations(workload, max_results=5)
        return {
            'workload': request.dict(),
            'recommendations': [r.to_dict() for r in recommendations]
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/gpu/pricing")
async def get_live_gpu_pricing():
    """Get live GPU pricing across all providers"""
    pricing = await gpu_matcher.get_live_pricing()
    return {'pricing': pricing}


# ========== Cloud Optimization ==========

@app.post("/api/cloud/optimize")
async def find_optimal_placement(request: FindOptimalPlacementRequest):
    """Find optimal placement for a workload"""
    try:
        goal = OptimizationGoal(request.optimization_goal)

        requirements = WorkloadRequirements(
            gpu_type=request.gpu_type,
            gpu_count=request.gpu_count,
            min_memory_gb=request.min_memory_gb,
            max_latency_ms=request.max_latency_ms,
            preferred_regions=request.preferred_regions or [],
            duration_hours=request.duration_hours,
            max_cost=request.max_cost,
            priority=request.priority
        )

        placements = await cloud_optimizer.find_optimal_placement(
            requirements,
            optimization_goal=goal,
            max_options=5
        )

        return {
            'requirements': request.dict(),
            'placements': [p.to_dict() for p in placements]
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/cloud/migration/recommend")
async def get_migration_recommendation(request: MigrationRecommendationRequest):
    """Get recommendation for migrating to a different provider"""
    try:
        current_provider = CloudProviderType(request.current_provider)

        requirements = WorkloadRequirements(
            gpu_type=request.current_gpu_type,
            gpu_count=request.gpu_count,
            duration_hours=request.duration_hours
        )

        recommendation = await cloud_optimizer.recommend_migration(
            current_provider,
            request.current_gpu_type,
            requirements
        )

        return recommendation
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ============================================================================
# Run Templates & Reproducibility Endpoints
# ============================================================================

# ========== Template Management ==========

@app.post("/api/templates", status_code=201)
async def create_template(request: CreateTemplateRequest):
    """Create a new run template"""
    try:
        template_type = TemplateType(request.template_type)
        template = template_manager.create_template(
            name=request.name,
            description=request.description,
            created_by=request.created_by,
            template_type=template_type,
            tags=request.tags
        )

        # Apply configuration
        config = {}
        if request.workload_type:
            config['workload_type'] = request.workload_type
        if request.priority:
            config['priority'] = request.priority
        if request.gpu_count:
            config['gpu_count'] = request.gpu_count
        if request.gpu_type:
            config['gpu_type'] = request.gpu_type
        if request.cpu_cores:
            config['cpu_cores'] = request.cpu_cores
        if request.ram_gb:
            config['ram_gb'] = request.ram_gb
        if request.docker_image:
            config['docker_image'] = request.docker_image
        if request.python_version:
            config['python_version'] = request.python_version
        if request.cuda_version:
            config['cuda_version'] = request.cuda_version
        if request.dependencies:
            config['dependencies'] = request.dependencies
        if request.environment_vars:
            config['environment_vars'] = request.environment_vars
        if request.hyperparameters:
            config['hyperparameters'] = request.hyperparameters
        if request.model_config:
            config['model_config'] = request.model_config
        if request.dataset_config:
            config['dataset_config'] = request.dataset_config
        if request.training_script:
            config['training_script'] = request.training_script
        if request.command:
            config['command'] = request.command

        if config:
            template.update_config(config)

        return template.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/templates")
async def get_templates(
    template_type: Optional[str] = Query(None),
    created_by: Optional[str] = Query(None),
    tags: Optional[str] = Query(None)
):
    """Get all templates with optional filters"""
    try:
        type_filter = TemplateType(template_type) if template_type else None
        tags_filter = tags.split(',') if tags else None

        templates = template_manager.list_templates(
            template_type=type_filter,
            created_by=created_by,
            tags=tags_filter
        )
        return [t.to_dict() for t in templates]
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/templates/{template_id}")
async def get_template(template_id: str):
    """Get specific template"""
    template = template_manager.get_template(template_id)
    if not template:
        raise HTTPException(status_code=404, detail='Template not found')
    return template.to_dict()


@app.put("/api/templates/{template_id}")
async def update_template(template_id: str, request: UpdateTemplateRequest):
    """Update template configuration"""
    config = request.dict(exclude_unset=True)
    template = template_manager.update_template(template_id, config)
    if not template:
        raise HTTPException(status_code=404, detail='Template not found')
    return template.to_dict()


@app.delete("/api/templates/{template_id}")
async def delete_template(template_id: str):
    """Delete a template"""
    success = template_manager.delete_template(template_id)
    if not success:
        raise HTTPException(status_code=404, detail='Template not found')
    return MessageResponse(message='Template deleted')


@app.post("/api/templates/from-run", status_code=201)
async def create_template_from_run(request: CreateTemplateFromRunRequest):
    """Create a template from an existing run"""
    run = cluster.get_run(request.run_id)
    if not run:
        raise HTTPException(status_code=404, detail='Run not found')

    template = template_manager.create_template_from_run(
        run=run,
        name=request.name,
        description=request.description,
        created_by=request.created_by
    )
    return template.to_dict()


@app.post("/api/templates/{template_id}/clone", status_code=201)
async def clone_template(template_id: str, request: CloneTemplateRequest):
    """Clone a template"""
    template = template_manager.clone_template(
        template_id=request.template_id or template_id,
        new_name=request.new_name,
        created_by=request.created_by
    )
    if not template:
        raise HTTPException(status_code=404, detail='Template not found')
    return template.to_dict()


@app.get("/api/templates/{template_id}/versions")
async def get_template_versions(template_id: str):
    """Get all versions of a template"""
    versions = template_manager.get_template_versions(template_id)
    return [v.to_dict() for v in versions]


@app.get("/api/templates/{template_id}/lineage")
async def get_template_lineage(template_id: str):
    """Get full lineage of a template"""
    lineage = template_manager.get_template_lineage(template_id)
    return [t.to_dict() for t in lineage]


@app.post("/api/templates/search")
async def search_templates(request: SearchTemplatesRequest):
    """Search templates"""
    templates = template_manager.search_templates(
        query=request.query,
        search_fields=request.search_fields
    )
    return [t.to_dict() for t in templates]


@app.post("/api/templates/recommend")
async def recommend_templates(request: RecommendTemplatesRequest):
    """Get template recommendations"""
    templates = template_manager.recommend_templates(
        workload_type=request.workload_type,
        gpu_type=request.gpu_type,
        tags=request.tags
    )
    return [t.to_dict() for t in templates]


@app.get("/api/templates/popular")
async def get_popular_templates(limit: int = Query(10)):
    """Get most popular templates"""
    templates = template_manager.get_popular_templates(limit)
    return [t.to_dict() for t in templates]


@app.get("/api/templates/recent")
async def get_recent_templates(limit: int = Query(10)):
    """Get most recently created templates"""
    templates = template_manager.get_recent_templates(limit)
    return [t.to_dict() for t in templates]


@app.get("/api/templates/stats")
async def get_template_stats():
    """Get template statistics"""
    return template_manager.get_template_stats()


# ========== Run Cloning ==========

@app.post("/api/runs/clone", status_code=201)
async def clone_run_from_template(request: CloneRunFromTemplateRequest):
    """Clone a run from a template"""
    run_config = template_manager.clone_run_from_template(
        template_id=request.template_id,
        run_name=request.run_name,
        overrides=request.overrides
    )
    if not run_config:
        raise HTTPException(status_code=404, detail='Template not found')

    # Create the actual run in the cluster
    run = cluster.create_run(
        run_config['run_id'],
        run_config['name'],
        run_config.get('owner', 'system'),
        run_config['job_type'],
        run_config['priority']
    )

    # Apply additional configuration
    run.gpu_count = run_config.get('gpu_count', 1)
    run.gpu_type = run_config.get('gpu_type')
    run.cpu_cores = run_config.get('cpu_cores', 8)
    run.ram_gb = run_config.get('ram_gb', 32)
    run.docker_image = run_config.get('docker_image')
    run.command = run_config.get('command')
    run.environment_vars = run_config.get('environment_vars', {})

    return run.to_dict()


# ========== Environment Snapshots ==========

@app.post("/api/snapshots", status_code=201)
async def create_snapshot(request: CreateSnapshotRequest):
    """Create an environment snapshot"""
    run = cluster.get_run(request.run_id)
    if not run:
        raise HTTPException(status_code=404, detail='Run not found')

    snapshot = template_manager.create_snapshot_from_run(
        run=run,
        name=request.name
    )
    return snapshot.to_dict()


@app.get("/api/snapshots")
async def get_snapshots(run_id: Optional[str] = Query(None)):
    """Get all snapshots"""
    snapshots = template_manager.list_snapshots(run_id=run_id)
    return [s.to_dict() for s in snapshots]


@app.get("/api/snapshots/{snapshot_id}")
async def get_snapshot(snapshot_id: str):
    """Get specific snapshot"""
    snapshot = template_manager.get_snapshot(snapshot_id)
    if not snapshot:
        raise HTTPException(status_code=404, detail='Snapshot not found')
    return snapshot.to_dict()


@app.post("/api/snapshots/compare")
async def compare_snapshots(request: CompareSnapshotsRequest):
    """Compare two snapshots"""
    differences = template_manager.compare_snapshots(
        snapshot_id_1=request.snapshot_id_1,
        snapshot_id_2=request.snapshot_id_2
    )
    return differences


# ========== Experiment Tracking ==========

@app.post("/api/experiments", status_code=201)
async def create_experiment(request: CreateExperimentRequest):
    """Create a new experiment"""
    try:
        platform = ExperimentPlatform(request.platform)
        experiment = experiment_tracker.create_experiment(
            name=request.name,
            run_id=request.run_id,
            platform=platform,
            description=request.description,
            hyperparameters=request.hyperparameters,
            tags=request.tags
        )
        experiment.project_name = request.project_name
        experiment.created_by = request.created_by
        return experiment.to_dict()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/experiments")
async def get_experiments(
    platform: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    tags: Optional[str] = Query(None)
):
    """Get all experiments with optional filters"""
    try:
        platform_filter = ExperimentPlatform(platform) if platform else None
        tags_filter = tags.split(',') if tags else None

        experiments = experiment_tracker.list_experiments(
            platform=platform_filter,
            status=status,
            tags=tags_filter
        )
        return [e.to_dict() for e in experiments]
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/experiments/{experiment_id}")
async def get_experiment(experiment_id: str):
    """Get specific experiment"""
    experiment = experiment_tracker.get_experiment(experiment_id)
    if not experiment:
        raise HTTPException(status_code=404, detail='Experiment not found')
    return experiment.to_dict()


@app.get("/api/runs/{run_id}/experiments")
async def get_run_experiments(run_id: str):
    """Get all experiments for a run"""
    experiments = experiment_tracker.get_experiments_by_run(run_id)
    return [e.to_dict() for e in experiments]


@app.post("/api/experiments/{experiment_id}/metrics")
async def log_experiment_metric(experiment_id: str, request: LogMetricRequest):
    """Log a metric to an experiment"""
    success = experiment_tracker.log_metric(
        experiment_id=experiment_id,
        metric_name=request.metric_name,
        value=request.value,
        step=request.step
    )
    if not success:
        raise HTTPException(status_code=404, detail='Experiment not found')
    return MessageResponse(message='Metric logged')


@app.post("/api/experiments/{experiment_id}/metrics/batch")
async def log_experiment_metrics(experiment_id: str, request: LogMetricsRequest):
    """Log multiple metrics to an experiment"""
    success = experiment_tracker.log_metrics(
        experiment_id=experiment_id,
        metrics=request.metrics,
        step=request.step
    )
    if not success:
        raise HTTPException(status_code=404, detail='Experiment not found')
    return MessageResponse(message='Metrics logged')


@app.get("/api/experiments/{experiment_id}/metrics/{metric_name}")
async def get_metric_history(experiment_id: str, metric_name: str):
    """Get metric history"""
    history = experiment_tracker.get_metric_history(experiment_id, metric_name)
    if history is None:
        raise HTTPException(status_code=404, detail='Experiment not found')
    return {'metric_name': metric_name, 'history': history}


@app.get("/api/experiments/{experiment_id}/metrics")
async def get_latest_metrics(experiment_id: str):
    """Get latest metrics"""
    metrics = experiment_tracker.get_latest_metrics(experiment_id)
    if metrics is None:
        raise HTTPException(status_code=404, detail='Experiment not found')
    return {'metrics': metrics}


@app.post("/api/experiments/{experiment_id}/artifacts")
async def log_artifact(experiment_id: str, request: LogArtifactRequest):
    """Log an artifact"""
    success = experiment_tracker.log_artifact(
        experiment_id=experiment_id,
        name=request.name,
        path=request.path,
        artifact_type=request.artifact_type
    )
    if not success:
        raise HTTPException(status_code=404, detail='Experiment not found')
    return MessageResponse(message='Artifact logged')


@app.post("/api/experiments/{experiment_id}/complete")
async def complete_experiment(experiment_id: str, status: str = "completed"):
    """Mark experiment as completed"""
    success = experiment_tracker.complete_experiment(experiment_id, status)
    if not success:
        raise HTTPException(status_code=404, detail='Experiment not found')
    return MessageResponse(message='Experiment completed')


@app.delete("/api/experiments/{experiment_id}")
async def delete_experiment(experiment_id: str):
    """Delete an experiment"""
    success = experiment_tracker.delete_experiment(experiment_id)
    if not success:
        raise HTTPException(status_code=404, detail='Experiment not found')
    return MessageResponse(message='Experiment deleted')


@app.post("/api/experiments/compare")
async def compare_experiments(request: CompareExperimentsRequest):
    """Compare multiple experiments"""
    comparison = experiment_tracker.compare_experiments(request.experiment_ids)
    return comparison


@app.post("/api/experiments/search")
async def search_experiments(query: str = Query(...)):
    """Search experiments"""
    experiments = experiment_tracker.search_experiments(query)
    return [e.to_dict() for e in experiments]


@app.get("/api/experiments/best")
async def find_best_experiment(metric_name: str = Query(...), minimize: bool = Query(True)):
    """Find experiment with best metric value"""
    experiment = experiment_tracker.find_best_experiment(metric_name, minimize)
    if not experiment:
        raise HTTPException(status_code=404, detail='No experiments found with that metric')
    return experiment.to_dict()


@app.get("/api/experiments/stats")
async def get_experiment_stats():
    """Get experiment statistics"""
    return experiment_tracker.get_experiment_stats()


# ========== Platform Configuration ==========

@app.post("/api/experiments/config/mlflow")
async def configure_mlflow(request: ConfigureMLflowRequest):
    """Configure MLflow integration"""
    experiment_tracker.configure_mlflow(
        tracking_uri=request.tracking_uri,
        enabled=request.enabled
    )
    return MessageResponse(message='MLflow configured')


@app.post("/api/experiments/config/wandb")
async def configure_wandb(request: ConfigureWandbRequest):
    """Configure Weights & Biases integration"""
    experiment_tracker.configure_wandb(
        api_key=request.api_key,
        project=request.project,
        enabled=request.enabled
    )
    return MessageResponse(message='Weights & Biases configured')


@app.post("/api/experiments/config/tensorboard")
async def configure_tensorboard(request: ConfigureTensorBoardRequest):
    """Configure TensorBoard integration"""
    experiment_tracker.configure_tensorboard(
        log_dir=request.log_dir,
        enabled=request.enabled
    )
    return MessageResponse(message='TensorBoard configured')


# ============================================================================
# Demo / Mock Data Endpoints
# ============================================================================

@app.post("/api/demo/setup")
async def setup_demo():
    """Setup demo cluster with mock nodes, runs, organizations, teams, and users"""
    # Clear existing data
    cluster.nodes.clear()
    cluster.runs.clear()
    user_manager.users.clear()
    user_manager.organizations.clear()
    user_manager.teams.clear()
    user_manager.run_approvals.clear()
    user_manager.sessions.clear()

    # ========== Create Organizations ==========
    org1 = user_manager.create_organization(
        'org-acme',
        'Acme AI Labs',
        plan='enterprise',
        monthly_budget=50000.0
    )
    org1.auto_approve_threshold = 4  # Auto-approve runs with <= 4 GPUs

    org2 = user_manager.create_organization(
        'org-research',
        'Research Institute',
        plan='standard',
        monthly_budget=20000.0
    )

    # ========== Create Teams ==========
    team1 = user_manager.create_team(
        'team-nlp',
        'NLP Research Team',
        'org-acme',
        monthly_gpu_hours_quota=1000.0,
        monthly_budget=15000.0
    )

    team2 = user_manager.create_team(
        'team-cv',
        'Computer Vision Team',
        'org-acme',
        monthly_gpu_hours_quota=800.0,
        monthly_budget=12000.0
    )

    team3 = user_manager.create_team(
        'team-rl',
        'Reinforcement Learning',
        'org-research',
        monthly_gpu_hours_quota=500.0,
        monthly_budget=8000.0
    )

    # ========== Create Users ==========
    # Acme AI Labs users
    admin1 = user_manager.create_user(
        'user-alice',
        'alice@acme.ai',
        'Alice Anderson',
        'org-acme',
        'password123',  # Demo password
        UserRole.ORG_ADMIN,
        ['team-nlp']
    )
    team1.lead_user_id = 'user-alice'

    user_manager.create_user(
        'user-bob',
        'bob@acme.ai',
        'Bob Builder',
        'org-acme',
        'password123',
        UserRole.TEAM_LEAD,
        ['team-cv']
    )
    team2.lead_user_id = 'user-bob'

    user_manager.create_user(
        'user-charlie',
        'charlie@acme.ai',
        'Charlie Chen',
        'org-acme',
        'password123',
        UserRole.MEMBER,
        ['team-nlp']
    )

    user_manager.create_user(
        'user-diana',
        'diana@acme.ai',
        'Diana Davis',
        'org-acme',
        'password123',
        UserRole.MEMBER,
        ['team-cv']
    )

    # Research Institute users
    user_manager.create_user(
        'user-eve',
        'eve@research.org',
        'Eve Evans',
        'org-research',
        'password123',
        UserRole.ORG_ADMIN,
        ['team-rl']
    )
    team3.lead_user_id = 'user-eve'

    user_manager.create_user(
        'user-frank',
        'frank@research.org',
        'Frank Foster',
        'org-research',
        'password123',
        UserRole.MEMBER,
        ['team-rl']
    )

    # ========== Create Demo Nodes ==========
    cluster.register_node('node-1', 'gpu-node-1.cluster', [
        {'gpu_id': 0, 'gpu_type': 'A100-80GB'},
        {'gpu_id': 1, 'gpu_type': 'A100-80GB'},
        {'gpu_id': 2, 'gpu_type': 'A100-80GB'},
        {'gpu_id': 3, 'gpu_type': 'A100-80GB'},
    ], provider='PrimeIntellect', location='us-east-1')

    cluster.register_node('node-2', 'gpu-node-2.cluster', [
        {'gpu_id': 0, 'gpu_type': 'H100-80GB'},
        {'gpu_id': 1, 'gpu_type': 'H100-80GB'},
        {'gpu_id': 2, 'gpu_type': 'H100-80GB'},
        {'gpu_id': 3, 'gpu_type': 'H100-80GB'},
    ], provider='Modal', location='us-west-2')

    cluster.register_node('node-3', 'gpu-node-3.cluster', [
        {'gpu_id': 0, 'gpu_type': 'V100-32GB'},
        {'gpu_id': 1, 'gpu_type': 'V100-32GB'},
        {'gpu_id': 2, 'gpu_type': 'A100-40GB'},
        {'gpu_id': 3, 'gpu_type': 'A100-40GB'},
    ], provider='AWS', location='us-east-2')

    # ========== Create Demo Runs ==========
    run1 = cluster.create_run('run-1', 'BERT Pretraining', 'user-alice', 'training', 8)
    cluster.allocate_resources_to_run('run-1', [
        {'node_id': 'node-1', 'gpu_ids': [0, 1, 2, 3]}
    ])
    run1.start()

    run2 = cluster.create_run('run-2', 'GPT Fine-tuning', 'user-bob', 'training', 6)
    cluster.allocate_resources_to_run('run-2', [
        {'node_id': 'node-2', 'gpu_ids': [0, 1]}
    ])
    run2.start()

    cluster.create_run('run-3', 'Model Inference', 'user-charlie', 'inference', 4)
    # Run-3 is pending (no allocation yet)

    cluster.create_run('run-4', 'ResNet Training', 'user-diana', 'training', 7)
    # Run-4 is pending

    # ========== Create Demo Run Approvals ==========
    # High GPU count run needs approval
    approval1 = user_manager.create_run_approval(
        'approval-1',
        'run-pending-1',
        'user-charlie',
        gpu_count=8,
        gpu_type='H100-80GB',
        estimated_duration_hours=24.0,
        justification='Large-scale transformer training for research paper'
    )

    # Low GPU count - auto approved
    approval2 = user_manager.create_run_approval(
        'approval-2',
        'run-pending-2',
        'user-frank',
        gpu_count=2,
        gpu_type='A100-80GB',
        estimated_duration_hours=4.0,
        justification='Quick experiment for RL policy'
    )

    # Update some cost tracking for demo
    user_manager.track_run_cost('user-alice', 'team-nlp', 1250.50, 125.5)
    user_manager.track_run_cost('user-bob', 'team-cv', 890.25, 89.0)
    user_manager.track_run_cost('user-charlie', 'team-nlp', 450.75, 45.0)

    return {
        'message': 'Demo cluster setup complete with user management',
        'stats': {
            'nodes': len(cluster.nodes),
            'runs': len(cluster.runs),
            'organizations': len(user_manager.organizations),
            'teams': len(user_manager.teams),
            'users': len(user_manager.users),
            'approvals': len(user_manager.run_approvals)
        },
        'demo_credentials': {
            'acme_admin': {'email': 'alice@acme.ai', 'password': 'password123', 'role': 'org_admin'},
            'research_admin': {'email': 'eve@research.org', 'password': 'password123', 'role': 'org_admin'},
            'team_lead': {'email': 'bob@acme.ai', 'password': 'password123', 'role': 'team_lead'},
            'member': {'email': 'charlie@acme.ai', 'password': 'password123', 'role': 'member'}
        }
    }


if __name__ == '__main__':
    import uvicorn
    uvicorn.run(app, host='0.0.0.0', port=5001)
