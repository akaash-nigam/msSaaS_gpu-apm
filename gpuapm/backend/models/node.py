"""Node and GPU models"""
from datetime import datetime
from typing import Optional, List, Dict
from .gpu_specs import get_gpu_spec


class GPU:
    """Represents a single GPU"""

    def __init__(self, gpu_id: int, gpu_type: str, node_id: str):
        self.gpu_id = gpu_id
        self.gpu_type = gpu_type
        self.node_id = node_id
        self.allocated_to: Optional[str] = None  # run_id if allocated
        self.specs = get_gpu_spec(gpu_type)

        # Current metrics
        self.utilization = 0.0
        self.memory_used_percent = 0.0
        self.temperature = 0.0
        self.power_draw = 0.0
        self.clock_speed = 0
        self.sm_occupancy = 0.0
        self.memory_bandwidth = 0.0
        self.pcie_bandwidth = 0.0
        self.fan_speed = 0.0

    def allocate(self, run_id: str):
        """Allocate this GPU to a run"""
        if self.allocated_to:
            raise ValueError(f"GPU {self.gpu_id} already allocated to {self.allocated_to}")
        self.allocated_to = run_id

    def deallocate(self):
        """Free this GPU"""
        self.allocated_to = None

    def is_allocated(self) -> bool:
        """Check if GPU is allocated"""
        return self.allocated_to is not None

    def update_metrics(self, metrics: Dict):
        """Update GPU metrics"""
        self.utilization = metrics.get('utilization', self.utilization)
        self.memory_used_percent = metrics.get('memory_used_percent', self.memory_used_percent)
        self.temperature = metrics.get('temperature', self.temperature)
        self.power_draw = metrics.get('power_draw', self.power_draw)
        self.clock_speed = metrics.get('clock_speed', self.clock_speed)
        self.sm_occupancy = metrics.get('sm_occupancy', self.sm_occupancy)
        self.memory_bandwidth = metrics.get('memory_bandwidth', self.memory_bandwidth)
        self.pcie_bandwidth = metrics.get('pcie_bandwidth', self.pcie_bandwidth)
        self.fan_speed = metrics.get('fan_speed', self.fan_speed)

    def to_dict(self) -> Dict:
        """Convert to dictionary"""
        return {
            'id': self.gpu_id,
            'type': self.gpu_type,
            'node_id': self.node_id,
            'allocated_to': self.allocated_to,
            'specs': self.specs,
            'metrics': {
                'utilization': self.utilization,
                'memory_used_percent': self.memory_used_percent,
                'memory_total_gb': self.specs['memory_gb'] if self.specs else 0,
                'temperature': self.temperature,
                'power_draw': self.power_draw,
                'power_limit': self.specs['power_limit_w'] if self.specs else 0,
                'clock_speed': self.clock_speed,
                'sm_occupancy': self.sm_occupancy,
                'memory_bandwidth': self.memory_bandwidth,
                'pcie_bandwidth': self.pcie_bandwidth,
                'fan_speed': self.fan_speed,
            }
        }


class Node:
    """Represents a compute node with GPUs"""

    def __init__(self, node_id: str, hostname: str, gpu_configs: List[Dict],
                 provider: str = 'on-premise', location: Optional[str] = None):
        """
        Initialize a node

        Args:
            node_id: Unique identifier for the node
            hostname: Hostname of the node
            gpu_configs: List of dicts with 'gpu_id' and 'gpu_type'
            provider: GPU provider (e.g., 'PrimeIntellect', 'Modal', 'AWS', 'GCP', 'Azure', 'on-premise')
            location: Physical location or region
        """
        self.node_id = node_id
        self.hostname = hostname
        self.provider = provider
        self.location = location
        self.status = 'healthy'  # healthy, degraded, offline
        self.registered_at = datetime.now()
        self.last_heartbeat = datetime.now()

        # Initialize GPUs
        self.gpus: Dict[int, GPU] = {}
        for config in gpu_configs:
            gpu = GPU(config['gpu_id'], config['gpu_type'], node_id)
            self.gpus[gpu.gpu_id] = gpu

        # System metrics
        self.cpu_utilization = 0.0
        self.ram_used_percent = 0.0
        self.ram_total_gb = 0
        self.disk_read_mbps = 0.0
        self.disk_write_mbps = 0.0
        self.network_rx_mbps = 0.0
        self.network_tx_mbps = 0.0

    def heartbeat(self):
        """Update last heartbeat time"""
        self.last_heartbeat = datetime.now()

    def get_gpu(self, gpu_id: int) -> Optional[GPU]:
        """Get a specific GPU"""
        return self.gpus.get(gpu_id)

    def get_available_gpus(self) -> List[GPU]:
        """Get list of unallocated GPUs"""
        return [gpu for gpu in self.gpus.values() if not gpu.is_allocated()]

    def get_allocated_gpus(self) -> List[GPU]:
        """Get list of allocated GPUs"""
        return [gpu for gpu in self.gpus.values() if gpu.is_allocated()]

    def allocate_gpus(self, gpu_ids: List[int], run_id: str):
        """Allocate specified GPUs to a run"""
        for gpu_id in gpu_ids:
            gpu = self.get_gpu(gpu_id)
            if not gpu:
                raise ValueError(f"GPU {gpu_id} not found on node {self.node_id}")
            gpu.allocate(run_id)

    def deallocate_gpus(self, gpu_ids: List[int]):
        """Deallocate specified GPUs"""
        for gpu_id in gpu_ids:
            gpu = self.get_gpu(gpu_id)
            if gpu:
                gpu.deallocate()

    def update_system_metrics(self, metrics: Dict):
        """Update node-level system metrics"""
        self.cpu_utilization = metrics.get('cpu_utilization', self.cpu_utilization)
        self.ram_used_percent = metrics.get('ram_used_percent', self.ram_used_percent)
        self.ram_total_gb = metrics.get('ram_total_gb', self.ram_total_gb)
        self.disk_read_mbps = metrics.get('disk_read_mbps', self.disk_read_mbps)
        self.disk_write_mbps = metrics.get('disk_write_mbps', self.disk_write_mbps)
        self.network_rx_mbps = metrics.get('network_rx_mbps', self.network_rx_mbps)
        self.network_tx_mbps = metrics.get('network_tx_mbps', self.network_tx_mbps)

    def to_dict(self) -> Dict:
        """Convert to dictionary"""
        return {
            'node_id': self.node_id,
            'hostname': self.hostname,
            'provider': self.provider,
            'location': self.location,
            'status': self.status,
            'registered_at': self.registered_at.isoformat(),
            'last_heartbeat': self.last_heartbeat.isoformat(),
            'gpu_count': len(self.gpus),
            'gpus_available': len(self.get_available_gpus()),
            'gpus_allocated': len(self.get_allocated_gpus()),
            'gpus': [gpu.to_dict() for gpu in self.gpus.values()],
            'system_metrics': {
                'cpu_utilization': self.cpu_utilization,
                'ram_used_percent': self.ram_used_percent,
                'ram_total_gb': self.ram_total_gb,
                'disk_read_mbps': self.disk_read_mbps,
                'disk_write_mbps': self.disk_write_mbps,
                'network_rx_mbps': self.network_rx_mbps,
                'network_tx_mbps': self.network_tx_mbps,
            }
        }
