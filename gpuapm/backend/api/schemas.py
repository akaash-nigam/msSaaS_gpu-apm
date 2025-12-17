"""Pydantic schemas for API request/response validation"""
from pydantic import BaseModel, Field
from typing import List, Optional, Dict


# GPU Configuration
class GPUConfig(BaseModel):
    gpu_id: int
    gpu_type: str


# Node Schemas
class RegisterNodeRequest(BaseModel):
    node_id: str
    hostname: str
    gpus: List[GPUConfig]


class UpdateNodeMetricsRequest(BaseModel):
    system_metrics: Optional[Dict] = None
    gpu_metrics: Optional[Dict[str, Dict]] = None


# Run Schemas
class CreateRunRequest(BaseModel):
    run_id: str
    name: str
    owner: str
    workload_type: str = 'training'
    priority: int = Field(default=5, ge=1, le=10)


class UpdateRunMetricsRequest(BaseModel):
    training_metrics: Optional[Dict] = None
    cost: Optional[Dict] = None


# Allocation Schemas
class GPUAllocation(BaseModel):
    node_id: str
    gpu_ids: List[int]


class AllocateResourcesRequest(BaseModel):
    run_id: str
    allocations: List[GPUAllocation]


class FindResourcesRequest(BaseModel):
    count: int = Field(gt=0)
    gpu_type: Optional[str] = None
    prefer_same_node: bool = True


# Response Schemas
class MessageResponse(BaseModel):
    message: str


class ErrorResponse(BaseModel):
    error: str


# ============================================================================
# User Management Schemas
# ============================================================================

# Organization Schemas
class CreateOrganizationRequest(BaseModel):
    org_id: str
    name: str
    plan: str = "standard"
    monthly_budget: Optional[float] = None


class UpdateOrganizationSettingsRequest(BaseModel):
    require_run_approval: Optional[bool] = None
    auto_approve_threshold: Optional[int] = None
    monthly_budget: Optional[float] = None


# Team Schemas
class CreateTeamRequest(BaseModel):
    team_id: str
    name: str
    organization_id: str
    lead_user_id: Optional[str] = None
    monthly_gpu_hours_quota: Optional[float] = None
    monthly_budget: Optional[float] = None


# User Schemas
class CreateUserRequest(BaseModel):
    user_id: str
    email: str
    name: str
    organization_id: str
    password: str
    role: str = "member"
    team_ids: Optional[List[str]] = None


class LoginRequest(BaseModel):
    email: str
    password: str


class UpdateUserRoleRequest(BaseModel):
    role: str


# Run Approval Schemas
class CreateRunApprovalRequest(BaseModel):
    approval_id: str
    run_id: str
    gpu_count: int
    gpu_type: Optional[str] = None
    estimated_duration_hours: Optional[float] = None
    justification: Optional[str] = None


class ApproveRunRequest(BaseModel):
    notes: Optional[str] = None


class RejectRunRequest(BaseModel):
    reason: str


# ============================================================================
# Auto-scaling & Cloud Provider Schemas
# ============================================================================

# Cloud Provider Schemas
class CreateProviderConfigRequest(BaseModel):
    provider: str
    display_name: str
    api_key: Optional[str] = None
    api_secret: Optional[str] = None
    region: Optional[str] = None
    project_id: Optional[str] = None
    enabled: bool = True
    pricing: Optional[Dict[str, float]] = None
    max_nodes: int = 10
    default_image: Optional[str] = None
    ssh_key: Optional[str] = None


class UpdateProviderPricingRequest(BaseModel):
    gpu_type: str
    price: float


# Node Template Schemas
class CreateNodeTemplateRequest(BaseModel):
    template_id: str
    name: str
    description: Optional[str] = None
    gpu_type: str
    gpu_count: int = 1
    cpu_cores: int = 8
    ram_gb: int = 32
    disk_gb: int = 100
    image: Optional[str] = None
    python_version: Optional[str] = "3.10"
    cuda_version: Optional[str] = "12.1"
    setup_commands: Optional[List[str]] = None
    preferred_providers: Optional[List[str]] = None


# Provision Request Schemas
class CreateProvisionRequest(BaseModel):
    template_id: str
    node_count: int = 1
    target_provider: Optional[str] = None
    max_cost_per_hour: Optional[float] = None
    priority: int = 5


# Auto-scaling Policy Schemas
class CreateAutoScalePolicyRequest(BaseModel):
    policy_id: str
    name: str
    enabled: bool = True
    template_id: Optional[str] = None
    min_nodes: int = 0
    max_nodes: int = 10
    target_metric: str = "gpu_utilization"
    scale_up_threshold: float = 80.0
    scale_down_threshold: float = 20.0
    scale_up_cooldown_minutes: int = 5
    scale_down_cooldown_minutes: int = 15
    preferred_providers: Optional[List[str]] = None
    max_cost_per_hour: Optional[float] = None


class UpdateAutoScalePolicyRequest(BaseModel):
    enabled: Optional[bool] = None
    min_nodes: Optional[int] = None
    max_nodes: Optional[int] = None
    scale_up_threshold: Optional[float] = None
    scale_down_threshold: Optional[float] = None


# GPU Matching Schemas
class GetGPURecommendationsRequest(BaseModel):
    workload_type: str
    model_size_gb: Optional[float] = None
    batch_size: Optional[int] = None
    sequence_length: Optional[int] = None
    precision: str = "fp32"
    memory_requirement: str = "medium"
    compute_intensity: str = "medium"
    multi_gpu: bool = False
    requires_nvlink: bool = False
    budget_per_hour: Optional[float] = None
    duration_hours: Optional[float] = None


# Cloud Optimization Schemas
class FindOptimalPlacementRequest(BaseModel):
    gpu_type: Optional[str] = None
    gpu_count: int = 1
    min_memory_gb: Optional[float] = None
    max_latency_ms: Optional[int] = None
    preferred_regions: Optional[List[str]] = None
    duration_hours: Optional[float] = None
    max_cost: Optional[float] = None
    priority: int = 5
    optimization_goal: str = "balance"


class MigrationRecommendationRequest(BaseModel):
    current_provider: str
    current_gpu_type: str
    gpu_count: int = 1
    duration_hours: Optional[float] = None


# ============================================================================
# Run Templates & Reproducibility Schemas
# ============================================================================

# Template Schemas
class CreateTemplateRequest(BaseModel):
    name: str
    description: Optional[str] = None
    created_by: Optional[str] = None
    template_type: str = "run_config"
    tags: Optional[List[str]] = None
    workload_type: Optional[str] = None
    priority: int = 5
    gpu_count: Optional[int] = None
    gpu_type: Optional[str] = None
    cpu_cores: Optional[int] = None
    ram_gb: Optional[int] = None
    docker_image: Optional[str] = None
    python_version: Optional[str] = None
    cuda_version: Optional[str] = None
    dependencies: Optional[List[str]] = None
    environment_vars: Optional[Dict[str, str]] = None
    hyperparameters: Optional[Dict] = None
    model_configuration: Optional[Dict] = None
    dataset_config: Optional[Dict] = None
    training_script: Optional[str] = None
    command: Optional[str] = None


class UpdateTemplateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    tags: Optional[List[str]] = None
    workload_type: Optional[str] = None
    priority: Optional[int] = None
    gpu_count: Optional[int] = None
    gpu_type: Optional[str] = None
    cpu_cores: Optional[int] = None
    ram_gb: Optional[int] = None
    docker_image: Optional[str] = None
    python_version: Optional[str] = None
    cuda_version: Optional[str] = None
    dependencies: Optional[List[str]] = None
    environment_vars: Optional[Dict[str, str]] = None
    hyperparameters: Optional[Dict] = None
    model_configuration: Optional[Dict] = None
    dataset_config: Optional[Dict] = None
    training_script: Optional[str] = None
    command: Optional[str] = None


class CreateTemplateFromRunRequest(BaseModel):
    run_id: str
    name: str
    description: Optional[str] = None
    created_by: Optional[str] = None


class CloneTemplateRequest(BaseModel):
    template_id: str
    new_name: Optional[str] = None
    created_by: Optional[str] = None


class CloneRunFromTemplateRequest(BaseModel):
    template_id: str
    run_name: Optional[str] = None
    overrides: Optional[Dict] = None


# Environment Snapshot Schemas
class CreateSnapshotRequest(BaseModel):
    run_id: str
    name: Optional[str] = None


class CompareSnapshotsRequest(BaseModel):
    snapshot_id_1: str
    snapshot_id_2: str


# Experiment Tracking Schemas
class CreateExperimentRequest(BaseModel):
    name: str
    run_id: str
    platform: str = "custom"
    description: Optional[str] = None
    project_name: Optional[str] = None
    created_by: Optional[str] = None
    hyperparameters: Optional[Dict] = None
    tags: Optional[List[str]] = None


class LogMetricRequest(BaseModel):
    metric_name: str
    value: float
    step: Optional[int] = None


class LogMetricsRequest(BaseModel):
    metrics: Dict[str, float]
    step: Optional[int] = None


class LogArtifactRequest(BaseModel):
    name: str
    path: str
    artifact_type: str = "file"


class CompareExperimentsRequest(BaseModel):
    experiment_ids: List[str]


class ConfigureMLflowRequest(BaseModel):
    tracking_uri: str
    enabled: bool = True


class ConfigureWandbRequest(BaseModel):
    api_key: str
    project: str
    enabled: bool = True


class ConfigureTensorBoardRequest(BaseModel):
    log_dir: str
    enabled: bool = True


class SearchTemplatesRequest(BaseModel):
    query: str
    search_fields: Optional[List[str]] = None


class RecommendTemplatesRequest(BaseModel):
    workload_type: Optional[str] = None
    gpu_type: Optional[str] = None
    tags: Optional[List[str]] = None
