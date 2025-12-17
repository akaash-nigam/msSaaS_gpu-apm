"""
Run Templates & Reproducibility Models
Save run configurations as templates for reproducible experiments
"""

from datetime import datetime
from typing import Dict, List, Optional, Any
from enum import Enum


class TemplateType(str, Enum):
    """Types of templates"""
    RUN_CONFIG = "run_config"           # Full run configuration
    ENVIRONMENT = "environment"         # Environment snapshot
    HYPERPARAMETERS = "hyperparameters" # Just hyperparameters
    DATASET = "dataset"                 # Dataset configuration


class RunTemplate:
    """Template for reproducible run configuration"""

    def __init__(
        self,
        template_id: str,
        name: str,
        description: Optional[str] = None,
        created_by: Optional[str] = None,
        template_type: TemplateType = TemplateType.RUN_CONFIG,
        tags: Optional[List[str]] = None
    ):
        self.template_id = template_id
        self.name = name
        self.description = description
        self.created_by = created_by
        self.template_type = template_type
        self.tags = tags or []

        # Run configuration
        self.workload_type: Optional[str] = None
        self.priority: int = 5

        # Resource requirements
        self.gpu_count: Optional[int] = None
        self.gpu_type: Optional[str] = None
        self.cpu_cores: Optional[int] = None
        self.ram_gb: Optional[int] = None

        # Environment configuration
        self.docker_image: Optional[str] = None
        self.python_version: Optional[str] = None
        self.cuda_version: Optional[str] = None
        self.dependencies: List[str] = []
        self.environment_vars: Dict[str, str] = {}

        # Training configuration
        self.hyperparameters: Dict[str, Any] = {}
        self.model_config: Dict[str, Any] = {}
        self.dataset_config: Dict[str, Any] = {}
        self.training_script: Optional[str] = None
        self.command: Optional[str] = None

        # Metadata
        self.created_at = datetime.now()
        self.updated_at = datetime.now()
        self.version: int = 1
        self.parent_template_id: Optional[str] = None
        self.use_count: int = 0

        # Run history (runs created from this template)
        self.run_ids: List[str] = []

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "template_id": self.template_id,
            "name": self.name,
            "description": self.description,
            "created_by": self.created_by,
            "template_type": self.template_type,
            "tags": self.tags,
            "workload_type": self.workload_type,
            "priority": self.priority,
            "gpu_count": self.gpu_count,
            "gpu_type": self.gpu_type,
            "cpu_cores": self.cpu_cores,
            "ram_gb": self.ram_gb,
            "docker_image": self.docker_image,
            "python_version": self.python_version,
            "cuda_version": self.cuda_version,
            "dependencies": self.dependencies,
            "environment_vars": self.environment_vars,
            "hyperparameters": self.hyperparameters,
            "model_config": self.model_config,
            "dataset_config": self.dataset_config,
            "training_script": self.training_script,
            "command": self.command,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "version": self.version,
            "parent_template_id": self.parent_template_id,
            "use_count": self.use_count,
            "run_count": len(self.run_ids)
        }

    def update_config(self, config: Dict[str, Any]):
        """Update template configuration"""
        for key, value in config.items():
            if hasattr(self, key) and value is not None:
                setattr(self, key, value)
        self.updated_at = datetime.now()
        self.version += 1

    def increment_use_count(self):
        """Increment use count when template is used"""
        self.use_count += 1

    def add_run(self, run_id: str):
        """Track a run created from this template"""
        if run_id not in self.run_ids:
            self.run_ids.append(run_id)


class EnvironmentSnapshot:
    """Snapshot of environment configuration for reproducibility"""

    def __init__(
        self,
        snapshot_id: str,
        run_id: str,
        name: Optional[str] = None
    ):
        self.snapshot_id = snapshot_id
        self.run_id = run_id
        self.name = name or f"snapshot-{run_id}"

        # System information
        self.os_version: Optional[str] = None
        self.kernel_version: Optional[str] = None
        self.gpu_driver: Optional[str] = None

        # Python environment
        self.python_version: Optional[str] = None
        self.python_packages: Dict[str, str] = {}  # package: version

        # CUDA environment
        self.cuda_version: Optional[str] = None
        self.cudnn_version: Optional[str] = None

        # Docker information
        self.docker_image: Optional[str] = None
        self.dockerfile: Optional[str] = None

        # Git information
        self.git_repo: Optional[str] = None
        self.git_commit: Optional[str] = None
        self.git_branch: Optional[str] = None
        self.git_dirty: bool = False

        # Environment variables
        self.environment_vars: Dict[str, str] = {}

        # File checksums for important configs
        self.file_checksums: Dict[str, str] = {}

        self.created_at = datetime.now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "snapshot_id": self.snapshot_id,
            "run_id": self.run_id,
            "name": self.name,
            "os_version": self.os_version,
            "kernel_version": self.kernel_version,
            "gpu_driver": self.gpu_driver,
            "python_version": self.python_version,
            "python_packages": self.python_packages,
            "cuda_version": self.cuda_version,
            "cudnn_version": self.cudnn_version,
            "docker_image": self.docker_image,
            "dockerfile": self.dockerfile,
            "git_repo": self.git_repo,
            "git_commit": self.git_commit,
            "git_branch": self.git_branch,
            "git_dirty": self.git_dirty,
            "environment_vars": self.environment_vars,
            "file_checksums": self.file_checksums,
            "created_at": self.created_at.isoformat()
        }

    def capture_from_run(self, run_data: Dict[str, Any]):
        """Capture environment from run data"""
        # This would be implemented to extract environment info from actual run
        pass


class TemplateConfig:
    """Configuration for template system"""

    def __init__(self):
        # Template storage
        self.auto_create_snapshot: bool = True
        self.max_template_versions: int = 10
        self.template_retention_days: int = 365

        # Version control
        self.enable_version_tracking: bool = True
        self.auto_tag_versions: bool = True

        # Integration settings
        self.mlflow_enabled: bool = False
        self.mlflow_uri: Optional[str] = None
        self.wandb_enabled: bool = False
        self.wandb_api_key: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "auto_create_snapshot": self.auto_create_snapshot,
            "max_template_versions": self.max_template_versions,
            "template_retention_days": self.template_retention_days,
            "enable_version_tracking": self.enable_version_tracking,
            "auto_tag_versions": self.auto_tag_versions,
            "mlflow_enabled": self.mlflow_enabled,
            "mlflow_uri": self.mlflow_uri,
            "wandb_enabled": self.wandb_enabled,
            "wandb_api_key": "***" if self.wandb_api_key else None
        }
