"""Time-series metrics storage models for historical analytics"""
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from collections import defaultdict
import statistics


class MetricSnapshot:
    """A single snapshot of metrics at a point in time"""
    def __init__(self, timestamp: datetime, data: Dict[str, Any]):
        self.timestamp = timestamp
        self.data = data


class TimeSeriesMetrics:
    """Store and query time-series metrics data"""
    def __init__(self, max_retention_hours: int = 720):  # 30 days default
        self.max_retention_hours = max_retention_hours
        self.snapshots: List[MetricSnapshot] = []

    def add_snapshot(self, data: Dict[str, Any], timestamp: Optional[datetime] = None):
        """Add a new metric snapshot"""
        if timestamp is None:
            timestamp = datetime.now()

        snapshot = MetricSnapshot(timestamp, data)
        self.snapshots.append(snapshot)

        # Clean up old snapshots
        self._cleanup_old_snapshots()

    def _cleanup_old_snapshots(self):
        """Remove snapshots older than max retention"""
        cutoff_time = datetime.now() - timedelta(hours=self.max_retention_hours)
        self.snapshots = [s for s in self.snapshots if s.timestamp >= cutoff_time]

    def get_range(self, start_time: datetime, end_time: datetime) -> List[MetricSnapshot]:
        """Get snapshots within a time range"""
        return [s for s in self.snapshots if start_time <= s.timestamp <= end_time]

    def get_recent(self, hours: int) -> List[MetricSnapshot]:
        """Get snapshots from the last N hours"""
        start_time = datetime.now() - timedelta(hours=hours)
        return [s for s in self.snapshots if s.timestamp >= start_time]

    def get_aggregated(self, hours: int, field_path: str) -> Dict[str, float]:
        """Get aggregated stats for a specific field over time"""
        snapshots = self.get_recent(hours)
        values = []

        for snapshot in snapshots:
            value = self._get_nested_field(snapshot.data, field_path)
            if value is not None and isinstance(value, (int, float)):
                values.append(value)

        if not values:
            return {"count": 0, "min": 0, "max": 0, "avg": 0, "latest": 0}

        return {
            "count": len(values),
            "min": min(values),
            "max": max(values),
            "avg": statistics.mean(values),
            "latest": values[-1] if values else 0
        }

    def _get_nested_field(self, data: Dict, field_path: str) -> Any:
        """Get a nested field value using dot notation (e.g., 'gpu.utilization')"""
        keys = field_path.split('.')
        value = data
        for key in keys:
            if isinstance(value, dict) and key in value:
                value = value[key]
            else:
                return None
        return value


class NodeMetricsHistory:
    """Historical metrics for a compute node"""
    def __init__(self, node_id: str):
        self.node_id = node_id
        self.system_metrics = TimeSeriesMetrics()
        self.gpu_metrics: Dict[str, TimeSeriesMetrics] = {}  # gpu_id -> metrics

    def record_system_metrics(self, metrics: Dict[str, Any], timestamp: Optional[datetime] = None):
        """Record system-level metrics (CPU, RAM, network, etc.)"""
        self.system_metrics.add_snapshot(metrics, timestamp)

    def record_gpu_metrics(self, gpu_id: str, metrics: Dict[str, Any], timestamp: Optional[datetime] = None):
        """Record GPU-specific metrics"""
        if gpu_id not in self.gpu_metrics:
            self.gpu_metrics[gpu_id] = TimeSeriesMetrics()
        self.gpu_metrics[gpu_id].add_snapshot(metrics, timestamp)

    def get_gpu_utilization_trend(self, gpu_id: str, hours: int = 24) -> List[Dict]:
        """Get GPU utilization trend over time"""
        if gpu_id not in self.gpu_metrics:
            return []

        snapshots = self.gpu_metrics[gpu_id].get_recent(hours)
        return [
            {
                "timestamp": s.timestamp.isoformat(),
                "utilization": s.data.get("utilization", 0),
                "memory_used": s.data.get("memory_used_mb", 0),
                "temperature": s.data.get("temperature_c", 0),
                "power_watts": s.data.get("power_watts", 0)
            }
            for s in snapshots
        ]

    def get_system_resource_trend(self, hours: int = 24) -> List[Dict]:
        """Get system resource trend over time"""
        snapshots = self.system_metrics.get_recent(hours)
        return [
            {
                "timestamp": s.timestamp.isoformat(),
                "cpu_percent": s.data.get("cpu_percent", 0),
                "ram_used_gb": s.data.get("ram_used_gb", 0),
                "network_rx_mbps": s.data.get("network_rx_mbps", 0),
                "network_tx_mbps": s.data.get("network_tx_mbps", 0)
            }
            for s in snapshots
        ]


class RunMetricsHistory:
    """Historical metrics for a training run"""
    def __init__(self, run_id: str):
        self.run_id = run_id
        self.training_metrics = TimeSeriesMetrics()
        self.resource_metrics = TimeSeriesMetrics()
        self.cost_history = TimeSeriesMetrics()

    def record_training_metrics(self, metrics: Dict[str, Any], timestamp: Optional[datetime] = None):
        """Record training metrics (loss, accuracy, etc.)"""
        self.training_metrics.add_snapshot(metrics, timestamp)

    def record_resource_metrics(self, metrics: Dict[str, Any], timestamp: Optional[datetime] = None):
        """Record resource usage metrics"""
        self.resource_metrics.add_snapshot(metrics, timestamp)

    def record_cost(self, cost_data: Dict[str, Any], timestamp: Optional[datetime] = None):
        """Record cost snapshot"""
        self.cost_history.add_snapshot(cost_data, timestamp)

    def get_training_curve(self, metric_name: str = "loss") -> List[Dict]:
        """Get training curve for a specific metric"""
        snapshots = self.training_metrics.snapshots
        return [
            {
                "timestamp": s.timestamp.isoformat(),
                "epoch": s.data.get("epoch", 0),
                "step": s.data.get("step", 0),
                "value": s.data.get(metric_name, 0)
            }
            for s in snapshots
            if metric_name in s.data
        ]

    def get_resource_utilization(self, hours: Optional[int] = None) -> List[Dict]:
        """Get resource utilization over time"""
        if hours:
            snapshots = self.resource_metrics.get_recent(hours)
        else:
            snapshots = self.resource_metrics.snapshots

        return [
            {
                "timestamp": s.timestamp.isoformat(),
                "avg_gpu_util": s.data.get("avg_gpu_util", 0),
                "avg_gpu_memory": s.data.get("avg_gpu_memory", 0),
                "total_power_watts": s.data.get("total_power_watts", 0)
            }
            for s in snapshots
        ]

    def get_efficiency_score(self) -> Dict[str, Any]:
        """Calculate overall efficiency metrics for the run"""
        resource_snapshots = self.resource_metrics.snapshots

        if not resource_snapshots:
            return {
                "avg_gpu_utilization": 0,
                "avg_memory_utilization": 0,
                "efficiency_score": 0,
                "idle_time_percent": 0
            }

        gpu_utils = [s.data.get("avg_gpu_util", 0) for s in resource_snapshots]
        mem_utils = [s.data.get("avg_gpu_memory", 0) for s in resource_snapshots]

        avg_gpu_util = statistics.mean(gpu_utils) if gpu_utils else 0
        avg_mem_util = statistics.mean(mem_utils) if mem_utils else 0

        # Efficiency score: weighted average of GPU and memory utilization
        efficiency_score = (avg_gpu_util * 0.7 + avg_mem_util * 0.3)

        # Calculate idle time (GPU util < 10%)
        idle_count = sum(1 for util in gpu_utils if util < 10)
        idle_time_percent = (idle_count / len(gpu_utils) * 100) if gpu_utils else 0

        return {
            "avg_gpu_utilization": round(avg_gpu_util, 2),
            "avg_memory_utilization": round(avg_mem_util, 2),
            "efficiency_score": round(efficiency_score, 2),
            "idle_time_percent": round(idle_time_percent, 2)
        }


class MetricsHistoryManager:
    """Manages all historical metrics across the cluster"""
    def __init__(self):
        self.node_histories: Dict[str, NodeMetricsHistory] = {}
        self.run_histories: Dict[str, RunMetricsHistory] = {}

    # Node metrics methods
    def record_node_system_metrics(self, node_id: str, metrics: Dict[str, Any]):
        """Record system metrics for a node"""
        if node_id not in self.node_histories:
            self.node_histories[node_id] = NodeMetricsHistory(node_id)
        self.node_histories[node_id].record_system_metrics(metrics)

    def record_node_gpu_metrics(self, node_id: str, gpu_id: str, metrics: Dict[str, Any]):
        """Record GPU metrics for a node"""
        if node_id not in self.node_histories:
            self.node_histories[node_id] = NodeMetricsHistory(node_id)
        self.node_histories[node_id].record_gpu_metrics(gpu_id, metrics)

    def get_node_history(self, node_id: str) -> Optional[NodeMetricsHistory]:
        """Get historical metrics for a node"""
        return self.node_histories.get(node_id)

    # Run metrics methods
    def record_run_training_metrics(self, run_id: str, metrics: Dict[str, Any]):
        """Record training metrics for a run"""
        if run_id not in self.run_histories:
            self.run_histories[run_id] = RunMetricsHistory(run_id)
        self.run_histories[run_id].record_training_metrics(metrics)

    def record_run_resource_metrics(self, run_id: str, metrics: Dict[str, Any]):
        """Record resource metrics for a run"""
        if run_id not in self.run_histories:
            self.run_histories[run_id] = RunMetricsHistory(run_id)
        self.run_histories[run_id].record_resource_metrics(metrics)

    def record_run_cost(self, run_id: str, cost_data: Dict[str, Any]):
        """Record cost data for a run"""
        if run_id not in self.run_histories:
            self.run_histories[run_id] = RunMetricsHistory(run_id)
        self.run_histories[run_id].record_cost(cost_data)

    def get_run_history(self, run_id: str) -> Optional[RunMetricsHistory]:
        """Get historical metrics for a run"""
        return self.run_histories.get(run_id)

    # Analytics methods
    def compare_runs(self, run_ids: List[str], metric_name: str = "loss") -> Dict[str, List[Dict]]:
        """Compare training curves across multiple runs"""
        comparison = {}
        for run_id in run_ids:
            if run_id in self.run_histories:
                comparison[run_id] = self.run_histories[run_id].get_training_curve(metric_name)
        return comparison

    def get_cluster_efficiency_report(self, hours: int = 24) -> Dict[str, Any]:
        """Generate cluster-wide efficiency report"""
        total_nodes = len(self.node_histories)
        gpu_count = 0
        gpu_utils = []

        for node_history in self.node_histories.values():
            for gpu_id, gpu_metrics in node_history.gpu_metrics.items():
                gpu_count += 1
                recent = gpu_metrics.get_recent(hours)
                if recent:
                    utils = [s.data.get("utilization", 0) for s in recent]
                    if utils:
                        gpu_utils.append(statistics.mean(utils))

        avg_cluster_util = statistics.mean(gpu_utils) if gpu_utils else 0

        # Get run efficiencies
        run_efficiencies = []
        for run_history in self.run_histories.values():
            eff = run_history.get_efficiency_score()
            if eff["efficiency_score"] > 0:
                run_efficiencies.append(eff["efficiency_score"])

        avg_run_efficiency = statistics.mean(run_efficiencies) if run_efficiencies else 0

        return {
            "period_hours": hours,
            "total_nodes": total_nodes,
            "total_gpus": gpu_count,
            "avg_cluster_utilization": round(avg_cluster_util, 2),
            "avg_run_efficiency": round(avg_run_efficiency, 2),
            "active_runs": len(self.run_histories),
            "timestamp": datetime.now().isoformat()
        }

    def get_node_performance_trends(self, hours: int = 24) -> List[Dict[str, Any]]:
        """Get performance trends for all nodes"""
        trends = []

        for node_id, node_history in self.node_histories.items():
            # Calculate average GPU utilization for this node
            gpu_utils = []
            for gpu_metrics in node_history.gpu_metrics.values():
                recent = gpu_metrics.get_recent(hours)
                if recent:
                    utils = [s.data.get("utilization", 0) for s in recent]
                    if utils:
                        gpu_utils.append(statistics.mean(utils))

            avg_util = statistics.mean(gpu_utils) if gpu_utils else 0

            # Get system metrics
            system_snapshots = node_history.system_metrics.get_recent(hours)
            avg_cpu = 0
            avg_ram = 0

            if system_snapshots:
                cpu_vals = [s.data.get("cpu_percent", 0) for s in system_snapshots]
                ram_vals = [s.data.get("ram_used_gb", 0) for s in system_snapshots]
                avg_cpu = statistics.mean(cpu_vals) if cpu_vals else 0
                avg_ram = statistics.mean(ram_vals) if ram_vals else 0

            trends.append({
                "node_id": node_id,
                "avg_gpu_utilization": round(avg_util, 2),
                "avg_cpu_percent": round(avg_cpu, 2),
                "avg_ram_used_gb": round(avg_ram, 2),
                "gpu_count": len(node_history.gpu_metrics)
            })

        return trends
