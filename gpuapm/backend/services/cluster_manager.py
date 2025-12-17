"""Cluster Manager - manages nodes and runs"""
from typing import Dict, List, Optional
from datetime import datetime, timedelta
from models.node import Node
from models.run import Run, RunStatus


class ClusterManager:
    """Manages GPU cluster: nodes, runs, and resource allocation"""

    def __init__(self):
        self.nodes: Dict[str, Node] = {}
        self.runs: Dict[str, Run] = {}

    # Node Management
    def register_node(self, node_id: str, hostname: str, gpu_configs: List[Dict],
                     provider: str = 'on-premise', location: Optional[str] = None) -> Node:
        """Register a new node with the cluster"""
        if node_id in self.nodes:
            raise ValueError(f"Node {node_id} already registered")

        node = Node(node_id, hostname, gpu_configs, provider, location)
        self.nodes[node_id] = node
        return node

    def get_node(self, node_id: str) -> Optional[Node]:
        """Get a specific node"""
        return self.nodes.get(node_id)

    def get_all_nodes(self) -> List[Node]:
        """Get all registered nodes"""
        return list(self.nodes.values())

    def remove_node(self, node_id: str):
        """Remove a node from the cluster"""
        if node_id not in self.nodes:
            raise ValueError(f"Node {node_id} not found")

        node = self.nodes[node_id]
        # Check if any GPUs are allocated
        if len(node.get_allocated_gpus()) > 0:
            raise ValueError(f"Cannot remove node {node_id}: has allocated GPUs")

        del self.nodes[node_id]

    def node_heartbeat(self, node_id: str):
        """Update node heartbeat"""
        node = self.get_node(node_id)
        if not node:
            raise ValueError(f"Node {node_id} not found")
        node.heartbeat()

    def get_stale_nodes(self, timeout_seconds: int = 60) -> List[Node]:
        """Get nodes that haven't sent heartbeat recently"""
        threshold = datetime.now() - timedelta(seconds=timeout_seconds)
        return [
            node for node in self.nodes.values()
            if node.last_heartbeat < threshold
        ]

    # Run Management
    def create_run(
        self,
        run_id: str,
        name: str,
        owner: str,
        workload_type: str = 'training',
        priority: int = 5
    ) -> Run:
        """Create a new run"""
        if run_id in self.runs:
            raise ValueError(f"Run {run_id} already exists")

        run = Run(run_id, name, owner, workload_type, priority)
        self.runs[run_id] = run
        return run

    def get_run(self, run_id: str) -> Optional[Run]:
        """Get a specific run"""
        return self.runs.get(run_id)

    def get_all_runs(self) -> List[Run]:
        """Get all runs"""
        return list(self.runs.values())

    def get_runs_by_status(self, status: RunStatus) -> List[Run]:
        """Get runs with specific status"""
        return [run for run in self.runs.values() if run.status == status]

    def get_runs_by_owner(self, owner: str) -> List[Run]:
        """Get runs for a specific owner"""
        return [run for run in self.runs.values() if run.owner == owner]

    def delete_run(self, run_id: str):
        """Delete a run"""
        run = self.get_run(run_id)
        if not run:
            raise ValueError(f"Run {run_id} not found")

        if run.status == RunStatus.RUNNING:
            raise ValueError(f"Cannot delete running run {run_id}")

        # Deallocate resources
        self._deallocate_run_resources(run)

        del self.runs[run_id]

    # Resource Allocation
    def allocate_resources_to_run(
        self,
        run_id: str,
        allocations: List[Dict]  # [{'node_id': str, 'gpu_ids': List[int]}]
    ):
        """
        Allocate GPU resources to a run

        Args:
            run_id: ID of the run
            allocations: List of node/GPU allocations
        """
        run = self.get_run(run_id)
        if not run:
            raise ValueError(f"Run {run_id} not found")

        if run.status != RunStatus.PENDING:
            raise ValueError(f"Can only allocate to PENDING runs")

        # Validate all allocations first
        for alloc in allocations:
            node = self.get_node(alloc['node_id'])
            if not node:
                raise ValueError(f"Node {alloc['node_id']} not found")

            for gpu_id in alloc['gpu_ids']:
                gpu = node.get_gpu(gpu_id)
                if not gpu:
                    raise ValueError(f"GPU {gpu_id} not found on node {alloc['node_id']}")
                if gpu.is_allocated():
                    raise ValueError(f"GPU {gpu_id} on node {alloc['node_id']} already allocated")

        # Perform allocations
        for alloc in allocations:
            node = self.get_node(alloc['node_id'])
            node.allocate_gpus(alloc['gpu_ids'], run_id)

        run.allocate_gpus(allocations)

    def deallocate_run_resources(self, run_id: str):
        """Deallocate all resources for a run"""
        run = self.get_run(run_id)
        if not run:
            raise ValueError(f"Run {run_id} not found")

        self._deallocate_run_resources(run)

    def _deallocate_run_resources(self, run: Run):
        """Internal method to deallocate resources"""
        for alloc in run.allocated_gpus:
            node = self.get_node(alloc['node_id'])
            if node:
                node.deallocate_gpus(alloc['gpu_ids'])

        run.allocated_gpus = []

    # Cluster Statistics
    def get_cluster_stats(self) -> Dict:
        """Get overall cluster statistics"""
        total_gpus = 0
        allocated_gpus = 0
        available_gpus = 0
        gpu_types = {}

        for node in self.nodes.values():
            for gpu in node.gpus.values():
                total_gpus += 1
                if gpu.is_allocated():
                    allocated_gpus += 1
                else:
                    available_gpus += 1

                # Count GPU types
                gpu_type = gpu.gpu_type
                if gpu_type not in gpu_types:
                    gpu_types[gpu_type] = {'total': 0, 'available': 0}
                gpu_types[gpu_type]['total'] += 1
                if not gpu.is_allocated():
                    gpu_types[gpu_type]['available'] += 1

        runs_by_status = {}
        for status in RunStatus:
            runs_by_status[status.value] = len(self.get_runs_by_status(status))

        return {
            'nodes': {
                'total': len(self.nodes),
                'healthy': len([n for n in self.nodes.values() if n.status == 'healthy']),
            },
            'gpus': {
                'total': total_gpus,
                'allocated': allocated_gpus,
                'available': available_gpus,
                'by_type': gpu_types,
            },
            'runs': {
                'total': len(self.runs),
                'by_status': runs_by_status,
            }
        }

    def find_available_gpus(
        self,
        count: int,
        gpu_type: Optional[str] = None,
        prefer_same_node: bool = True
    ) -> List[Dict]:
        """
        Find available GPUs for allocation

        Args:
            count: Number of GPUs needed
            gpu_type: Specific GPU type required (optional)
            prefer_same_node: Try to allocate from same node if possible

        Returns:
            List of allocations: [{'node_id': str, 'gpu_ids': List[int]}]
        """
        allocations = []

        if prefer_same_node:
            # Try to find all GPUs on a single node
            for node in self.nodes.values():
                available = [
                    gpu for gpu in node.get_available_gpus()
                    if gpu_type is None or gpu.gpu_type == gpu_type
                ]
                if len(available) >= count:
                    allocations.append({
                        'node_id': node.node_id,
                        'gpu_ids': [gpu.gpu_id for gpu in available[:count]]
                    })
                    return allocations

        # Spread across nodes
        remaining = count
        for node in self.nodes.values():
            if remaining == 0:
                break

            available = [
                gpu for gpu in node.get_available_gpus()
                if gpu_type is None or gpu.gpu_type == gpu_type
            ]

            if available:
                take = min(remaining, len(available))
                allocations.append({
                    'node_id': node.node_id,
                    'gpu_ids': [gpu.gpu_id for gpu in available[:take]]
                })
                remaining -= take

        if remaining > 0:
            raise ValueError(f"Could not find {count} available GPUs" +
                           (f" of type {gpu_type}" if gpu_type else ""))

        return allocations
