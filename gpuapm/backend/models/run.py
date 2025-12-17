"""Training run models"""
from datetime import datetime
from enum import Enum
from typing import Optional, List, Dict, TYPE_CHECKING

if TYPE_CHECKING:
    from models.node import Node


class RunStatus(Enum):
    """Status of a training run"""
    PENDING = 'pending'  # Waiting for resources
    RUNNING = 'running'  # Currently executing
    COMPLETED = 'completed'  # Finished successfully
    FAILED = 'failed'  # Failed with error
    STOPPED = 'stopped'  # Manually stopped


class Run:
    """Represents a training/inference run"""

    def __init__(
        self,
        run_id: str,
        name: str,
        owner: str,
        workload_type: str = 'training',  # training, inference, dev
        priority: int = 5  # 1-10, higher = more important
    ):
        self.run_id = run_id
        self.name = name
        self.owner = owner
        self.workload_type = workload_type
        self.priority = priority
        self.status = RunStatus.PENDING

        self.created_at = datetime.now()
        self.started_at: Optional[datetime] = None
        self.completed_at: Optional[datetime] = None

        # Resource allocation
        self.allocated_gpus: List[Dict] = []  # [{'node_id': 'node-1', 'gpu_ids': [0, 1]}]

        # Training metrics
        self.current_epoch = 0
        self.total_epochs = 0
        self.current_step = 0
        self.total_steps = 0
        self.loss = 0.0
        self.learning_rate = 0.0
        self.throughput = 0.0
        self.gradient_norm = 0.0
        self.validation_accuracy = 0.0
        self.eta_seconds = 0

        # Cost tracking
        self.total_cost = 0.0
        self.gpu_hours = 0.0

    def start(self):
        """Mark run as started"""
        if self.status != RunStatus.PENDING:
            raise ValueError(f"Can only start PENDING runs, current status: {self.status.value}")
        self.status = RunStatus.RUNNING
        self.started_at = datetime.now()

    def complete(self):
        """Mark run as completed"""
        if self.status != RunStatus.RUNNING:
            raise ValueError(f"Can only complete RUNNING runs, current status: {self.status.value}")
        self.status = RunStatus.COMPLETED
        self.completed_at = datetime.now()

    def fail(self):
        """Mark run as failed"""
        self.status = RunStatus.FAILED
        self.completed_at = datetime.now()

    def stop(self):
        """Stop the run"""
        if self.status not in [RunStatus.PENDING, RunStatus.RUNNING]:
            raise ValueError(f"Can only stop PENDING or RUNNING runs, current status: {self.status.value}")
        self.status = RunStatus.STOPPED
        self.completed_at = datetime.now()

    def allocate_gpus(self, allocations: List[Dict]):
        """
        Allocate GPUs to this run

        Args:
            allocations: List of {'node_id': str, 'gpu_ids': List[int]}
        """
        self.allocated_gpus = allocations

    def get_total_gpu_count(self) -> int:
        """Get total number of allocated GPUs"""
        return sum(len(alloc['gpu_ids']) for alloc in self.allocated_gpus)

    def update_training_metrics(self, metrics: Dict):
        """Update training metrics"""
        self.current_epoch = metrics.get('current_epoch', self.current_epoch)
        self.total_epochs = metrics.get('total_epochs', self.total_epochs)
        self.current_step = metrics.get('current_step', self.current_step)
        self.total_steps = metrics.get('total_steps', self.total_steps)
        self.loss = metrics.get('loss', self.loss)
        self.learning_rate = metrics.get('learning_rate', self.learning_rate)
        self.throughput = metrics.get('throughput', self.throughput)
        self.gradient_norm = metrics.get('gradient_norm', self.gradient_norm)
        self.validation_accuracy = metrics.get('validation_accuracy', self.validation_accuracy)
        self.eta_seconds = metrics.get('eta_seconds', self.eta_seconds)

    def update_cost(self, cost: float, gpu_hours: float):
        """Update cost tracking"""
        self.total_cost = cost
        self.gpu_hours = gpu_hours

    def calculate_cost_from_nodes(self, nodes_dict: Dict[str, 'Node']) -> Dict[str, float]:
        """
        Calculate cost breakdown based on allocated GPUs and provider rates

        Args:
            nodes_dict: Dictionary of node_id -> Node objects

        Returns:
            Dict with cost breakdown by provider and GPU type
        """
        from config.pricing import get_gpu_hourly_rate

        if not self.started_at or self.status != RunStatus.RUNNING:
            return {
                'total_cost': self.total_cost,
                'gpu_hours': self.gpu_hours,
                'breakdown': []
            }

        # Calculate runtime in hours
        runtime_hours = (datetime.now() - self.started_at).total_seconds() / 3600

        breakdown = []
        total_cost = 0.0

        for alloc in self.allocated_gpus:
            node_id = alloc['node_id']
            gpu_ids = alloc['gpu_ids']

            node = nodes_dict.get(node_id)
            if not node:
                continue

            for gpu_id in gpu_ids:
                gpu = node.get_gpu(gpu_id)
                if not gpu:
                    continue

                hourly_rate = get_gpu_hourly_rate(node.provider, gpu.gpu_type)
                gpu_cost = hourly_rate * runtime_hours
                total_cost += gpu_cost

                breakdown.append({
                    'node_id': node_id,
                    'gpu_id': gpu_id,
                    'gpu_type': gpu.gpu_type,
                    'provider': node.provider,
                    'hourly_rate': hourly_rate,
                    'runtime_hours': runtime_hours,
                    'cost': gpu_cost
                })

        total_gpu_hours = len(breakdown) * runtime_hours

        return {
            'total_cost': total_cost,
            'gpu_hours': total_gpu_hours,
            'breakdown': breakdown,
            'runtime_hours': runtime_hours
        }

    def to_dict(self) -> Dict:
        """Convert to dictionary"""
        return {
            'run_id': self.run_id,
            'name': self.name,
            'owner': self.owner,
            'workload_type': self.workload_type,
            'priority': self.priority,
            'status': self.status.value,
            'created_at': self.created_at.isoformat(),
            'started_at': self.started_at.isoformat() if self.started_at else None,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'allocated_gpus': self.allocated_gpus,
            'total_gpu_count': self.get_total_gpu_count(),
            'training_metrics': {
                'current_epoch': self.current_epoch,
                'total_epochs': self.total_epochs,
                'current_step': self.current_step,
                'total_steps': self.total_steps,
                'loss': self.loss,
                'learning_rate': self.learning_rate,
                'throughput': self.throughput,
                'gradient_norm': self.gradient_norm,
                'validation_accuracy': self.validation_accuracy,
                'eta_seconds': self.eta_seconds,
            },
            'cost': {
                'total_cost': self.total_cost,
                'gpu_hours': self.gpu_hours,
            }
        }
