"""
Experiment Tracker Integration
Integrates with MLflow, Weights & Biases, and custom tracking
"""

from typing import Dict, List, Optional, Any
from datetime import datetime
import uuid
from enum import Enum


class ExperimentPlatform(str, Enum):
    """Supported experiment tracking platforms"""
    MLFLOW = "mlflow"
    WANDB = "wandb"
    TENSORBOARD = "tensorboard"
    CUSTOM = "custom"


class MetricType(str, Enum):
    """Types of metrics to track"""
    TRAINING_LOSS = "training_loss"
    VALIDATION_LOSS = "validation_loss"
    ACCURACY = "accuracy"
    LEARNING_RATE = "learning_rate"
    GPU_UTILIZATION = "gpu_utilization"
    MEMORY_USAGE = "memory_usage"
    THROUGHPUT = "throughput"
    CUSTOM = "custom"


class Experiment:
    """Represents a tracked experiment"""

    def __init__(
        self,
        experiment_id: str,
        name: str,
        run_id: str,
        platform: ExperimentPlatform = ExperimentPlatform.CUSTOM,
        tags: Optional[List[str]] = None
    ):
        self.experiment_id = experiment_id
        self.name = name
        self.run_id = run_id
        self.platform = platform
        self.tags = tags or []

        # Experiment info
        self.description: Optional[str] = None
        self.project_name: Optional[str] = None
        self.created_by: Optional[str] = None

        # Configuration
        self.hyperparameters: Dict[str, Any] = {}
        self.model_config: Dict[str, Any] = {}
        self.dataset_config: Dict[str, Any] = {}

        # Platform-specific IDs
        self.mlflow_run_id: Optional[str] = None
        self.wandb_run_id: Optional[str] = None
        self.tensorboard_log_dir: Optional[str] = None

        # Metrics storage
        self.metrics: Dict[str, List[Dict[str, Any]]] = {}  # metric_name -> list of {step, value, timestamp}
        self.summary_metrics: Dict[str, Any] = {}  # Final metrics

        # Artifacts
        self.artifacts: List[Dict[str, str]] = []  # List of {name, path, type}

        # Status
        self.status: str = "running"  # running, completed, failed
        self.created_at = datetime.now()
        self.completed_at: Optional[datetime] = None

    def log_metric(
        self,
        metric_name: str,
        value: float,
        step: Optional[int] = None,
        timestamp: Optional[datetime] = None
    ):
        """Log a metric value"""
        if metric_name not in self.metrics:
            self.metrics[metric_name] = []

        self.metrics[metric_name].append({
            "value": value,
            "step": step if step is not None else len(self.metrics[metric_name]),
            "timestamp": timestamp or datetime.now()
        })

        # Update summary metric (latest value)
        self.summary_metrics[metric_name] = value

    def log_metrics(
        self,
        metrics: Dict[str, float],
        step: Optional[int] = None
    ):
        """Log multiple metrics at once"""
        for name, value in metrics.items():
            self.log_metric(name, value, step)

    def log_artifact(
        self,
        name: str,
        path: str,
        artifact_type: str = "file"
    ):
        """Log an artifact (model checkpoint, visualization, etc.)"""
        self.artifacts.append({
            "name": name,
            "path": path,
            "type": artifact_type,
            "timestamp": datetime.now().isoformat()
        })

    def get_metric_history(
        self,
        metric_name: str
    ) -> List[Dict[str, Any]]:
        """Get full history of a metric"""
        return self.metrics.get(metric_name, [])

    def get_latest_metrics(self) -> Dict[str, float]:
        """Get latest value for all metrics"""
        return self.summary_metrics.copy()

    def complete(self, status: str = "completed"):
        """Mark experiment as completed"""
        self.status = status
        self.completed_at = datetime.now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "experiment_id": self.experiment_id,
            "name": self.name,
            "run_id": self.run_id,
            "platform": self.platform,
            "tags": self.tags,
            "description": self.description,
            "project_name": self.project_name,
            "created_by": self.created_by,
            "hyperparameters": self.hyperparameters,
            "model_config": self.model_config,
            "dataset_config": self.dataset_config,
            "mlflow_run_id": self.mlflow_run_id,
            "wandb_run_id": self.wandb_run_id,
            "tensorboard_log_dir": self.tensorboard_log_dir,
            "summary_metrics": self.summary_metrics,
            "artifacts": self.artifacts,
            "status": self.status,
            "created_at": self.created_at.isoformat(),
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "metric_count": sum(len(values) for values in self.metrics.values())
        }


class ExperimentTracker:
    """Main experiment tracking service"""

    def __init__(self):
        self.experiments: Dict[str, Experiment] = {}

        # Platform configurations
        self.mlflow_enabled = False
        self.mlflow_tracking_uri: Optional[str] = None

        self.wandb_enabled = False
        self.wandb_api_key: Optional[str] = None
        self.wandb_project: Optional[str] = None

        self.tensorboard_enabled = False
        self.tensorboard_log_dir: Optional[str] = None

    # ==================== Experiment Management ====================

    def create_experiment(
        self,
        name: str,
        run_id: str,
        platform: ExperimentPlatform = ExperimentPlatform.CUSTOM,
        description: Optional[str] = None,
        hyperparameters: Optional[Dict[str, Any]] = None,
        tags: Optional[List[str]] = None
    ) -> Experiment:
        """Create a new experiment"""
        experiment_id = f"exp-{uuid.uuid4().hex[:8]}"

        experiment = Experiment(
            experiment_id=experiment_id,
            name=name,
            run_id=run_id,
            platform=platform,
            tags=tags or []
        )

        experiment.description = description

        if hyperparameters:
            experiment.hyperparameters = hyperparameters

        # Initialize platform-specific tracking
        if platform == ExperimentPlatform.MLFLOW and self.mlflow_enabled:
            experiment.mlflow_run_id = self._init_mlflow(experiment)
        elif platform == ExperimentPlatform.WANDB and self.wandb_enabled:
            experiment.wandb_run_id = self._init_wandb(experiment)
        elif platform == ExperimentPlatform.TENSORBOARD and self.tensorboard_enabled:
            experiment.tensorboard_log_dir = self._init_tensorboard(experiment)

        self.experiments[experiment_id] = experiment
        return experiment

    def get_experiment(self, experiment_id: str) -> Optional[Experiment]:
        """Get experiment by ID"""
        return self.experiments.get(experiment_id)

    def get_experiments_by_run(self, run_id: str) -> List[Experiment]:
        """Get all experiments for a run"""
        return [
            exp for exp in self.experiments.values()
            if exp.run_id == run_id
        ]

    def list_experiments(
        self,
        platform: Optional[ExperimentPlatform] = None,
        status: Optional[str] = None,
        tags: Optional[List[str]] = None
    ) -> List[Experiment]:
        """List experiments with filters"""
        experiments = list(self.experiments.values())

        if platform:
            experiments = [e for e in experiments if e.platform == platform]

        if status:
            experiments = [e for e in experiments if e.status == status]

        if tags:
            experiments = [
                e for e in experiments
                if any(tag in e.tags for tag in tags)
            ]

        experiments.sort(key=lambda e: e.created_at, reverse=True)
        return experiments

    # ==================== Metric Logging ====================

    def log_metric(
        self,
        experiment_id: str,
        metric_name: str,
        value: float,
        step: Optional[int] = None
    ) -> bool:
        """Log a metric to an experiment"""
        experiment = self.experiments.get(experiment_id)
        if not experiment:
            return False

        experiment.log_metric(metric_name, value, step)

        # Sync to external platform if configured
        self._sync_metric_to_platform(experiment, metric_name, value, step)

        return True

    def log_metrics(
        self,
        experiment_id: str,
        metrics: Dict[str, float],
        step: Optional[int] = None
    ) -> bool:
        """Log multiple metrics at once"""
        experiment = self.experiments.get(experiment_id)
        if not experiment:
            return False

        experiment.log_metrics(metrics, step)

        # Sync to external platform if configured
        for name, value in metrics.items():
            self._sync_metric_to_platform(experiment, name, value, step)

        return True

    def get_metric_history(
        self,
        experiment_id: str,
        metric_name: str
    ) -> Optional[List[Dict[str, Any]]]:
        """Get metric history"""
        experiment = self.experiments.get(experiment_id)
        if not experiment:
            return None

        return experiment.get_metric_history(metric_name)

    def get_latest_metrics(
        self,
        experiment_id: str
    ) -> Optional[Dict[str, float]]:
        """Get latest metrics"""
        experiment = self.experiments.get(experiment_id)
        if not experiment:
            return None

        return experiment.get_latest_metrics()

    # ==================== Artifact Logging ====================

    def log_artifact(
        self,
        experiment_id: str,
        name: str,
        path: str,
        artifact_type: str = "file"
    ) -> bool:
        """Log an artifact"""
        experiment = self.experiments.get(experiment_id)
        if not experiment:
            return False

        experiment.log_artifact(name, path, artifact_type)

        # Sync to external platform if configured
        self._sync_artifact_to_platform(experiment, name, path, artifact_type)

        return True

    # ==================== Experiment Comparison ====================

    def compare_experiments(
        self,
        experiment_ids: List[str]
    ) -> Dict[str, Any]:
        """Compare multiple experiments"""
        experiments = [
            self.experiments.get(exp_id)
            for exp_id in experiment_ids
        ]
        experiments = [e for e in experiments if e]  # Filter None

        if not experiments:
            return {"error": "No valid experiments found"}

        # Get all metric names
        all_metrics = set()
        for exp in experiments:
            all_metrics.update(exp.summary_metrics.keys())

        # Build comparison table
        comparison = {
            "experiments": [
                {
                    "experiment_id": exp.experiment_id,
                    "name": exp.name,
                    "status": exp.status,
                    "created_at": exp.created_at.isoformat()
                }
                for exp in experiments
            ],
            "metrics": {}
        }

        for metric_name in all_metrics:
            comparison["metrics"][metric_name] = [
                {
                    "experiment_id": exp.experiment_id,
                    "value": exp.summary_metrics.get(metric_name)
                }
                for exp in experiments
            ]

        # Add best values
        comparison["best_values"] = {}
        for metric_name in all_metrics:
            values = [
                exp.summary_metrics.get(metric_name)
                for exp in experiments
                if metric_name in exp.summary_metrics
            ]
            if values:
                comparison["best_values"][metric_name] = {
                    "min": min(values),
                    "max": max(values),
                    "mean": sum(values) / len(values)
                }

        return comparison

    # ==================== Search & Filter ====================

    def search_experiments(
        self,
        query: str,
        search_in: Optional[List[str]] = None
    ) -> List[Experiment]:
        """Search experiments by query"""
        if not search_in:
            search_in = ["name", "description", "tags"]

        query_lower = query.lower()
        results = []

        for experiment in self.experiments.values():
            match = False

            if "name" in search_in and experiment.name:
                if query_lower in experiment.name.lower():
                    match = True

            if "description" in search_in and experiment.description:
                if query_lower in experiment.description.lower():
                    match = True

            if "tags" in search_in:
                if any(query_lower in tag.lower() for tag in experiment.tags):
                    match = True

            if match:
                results.append(experiment)

        results.sort(key=lambda e: e.created_at, reverse=True)
        return results

    def find_best_experiment(
        self,
        metric_name: str,
        minimize: bool = True
    ) -> Optional[Experiment]:
        """Find experiment with best metric value"""
        experiments_with_metric = [
            exp for exp in self.experiments.values()
            if metric_name in exp.summary_metrics
        ]

        if not experiments_with_metric:
            return None

        return min(
            experiments_with_metric,
            key=lambda e: e.summary_metrics[metric_name] if minimize else -e.summary_metrics[metric_name]
        )

    # ==================== Platform Integration ====================

    def configure_mlflow(
        self,
        tracking_uri: str,
        enabled: bool = True
    ):
        """Configure MLflow integration"""
        self.mlflow_enabled = enabled
        self.mlflow_tracking_uri = tracking_uri

    def configure_wandb(
        self,
        api_key: str,
        project: str,
        enabled: bool = True
    ):
        """Configure Weights & Biases integration"""
        self.wandb_enabled = enabled
        self.wandb_api_key = api_key
        self.wandb_project = project

    def configure_tensorboard(
        self,
        log_dir: str,
        enabled: bool = True
    ):
        """Configure TensorBoard integration"""
        self.tensorboard_enabled = enabled
        self.tensorboard_log_dir = log_dir

    def _init_mlflow(self, experiment: Experiment) -> str:
        """Initialize MLflow tracking (stub for now)"""
        # In production, this would:
        # import mlflow
        # mlflow.set_tracking_uri(self.mlflow_tracking_uri)
        # run = mlflow.start_run(run_name=experiment.name)
        # return run.info.run_id
        return f"mlflow-{uuid.uuid4().hex[:8]}"

    def _init_wandb(self, experiment: Experiment) -> str:
        """Initialize W&B tracking (stub for now)"""
        # In production, this would:
        # import wandb
        # run = wandb.init(project=self.wandb_project, name=experiment.name)
        # return run.id
        return f"wandb-{uuid.uuid4().hex[:8]}"

    def _init_tensorboard(self, experiment: Experiment) -> str:
        """Initialize TensorBoard logging (stub for now)"""
        # In production, this would:
        # from torch.utils.tensorboard import SummaryWriter
        # log_dir = f"{self.tensorboard_log_dir}/{experiment.experiment_id}"
        # writer = SummaryWriter(log_dir=log_dir)
        # return log_dir
        return f"{self.tensorboard_log_dir}/{experiment.experiment_id}"

    def _sync_metric_to_platform(
        self,
        experiment: Experiment,
        metric_name: str,
        value: float,
        step: Optional[int]
    ):
        """Sync metric to external platform (stub for now)"""
        # In production, this would actually log to MLflow/W&B/TensorBoard
        pass

    def _sync_artifact_to_platform(
        self,
        experiment: Experiment,
        name: str,
        path: str,
        artifact_type: str
    ):
        """Sync artifact to external platform (stub for now)"""
        # In production, this would actually upload to MLflow/W&B
        pass

    # ==================== Statistics ====================

    def get_experiment_stats(self) -> Dict[str, Any]:
        """Get overall experiment statistics"""
        experiments = list(self.experiments.values())

        if not experiments:
            return {
                "total_experiments": 0,
                "running": 0,
                "completed": 0,
                "failed": 0
            }

        return {
            "total_experiments": len(experiments),
            "running": len([e for e in experiments if e.status == "running"]),
            "completed": len([e for e in experiments if e.status == "completed"]),
            "failed": len([e for e in experiments if e.status == "failed"]),
            "experiments_by_platform": {
                platform.value: len([e for e in experiments if e.platform == platform])
                for platform in ExperimentPlatform
            },
            "total_metrics_logged": sum(
                sum(len(values) for values in exp.metrics.values())
                for exp in experiments
            ),
            "total_artifacts": sum(len(exp.artifacts) for exp in experiments)
        }

    # ==================== Cleanup ====================

    def complete_experiment(
        self,
        experiment_id: str,
        status: str = "completed"
    ) -> bool:
        """Mark experiment as completed"""
        experiment = self.experiments.get(experiment_id)
        if not experiment:
            return False

        experiment.complete(status)
        return True

    def delete_experiment(self, experiment_id: str) -> bool:
        """Delete an experiment"""
        if experiment_id in self.experiments:
            del self.experiments[experiment_id]
            return True
        return False
