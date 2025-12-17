"""Cost Analytics Service"""
from typing import Dict, List
from datetime import datetime
from config.pricing import get_gpu_hourly_rate, compare_providers
from models.run import RunStatus


class CostAnalytics:
    """Provides cost analysis and optimization insights"""

    def __init__(self, cluster_manager):
        self.cluster = cluster_manager

    def get_cluster_cost_summary(self) -> Dict:
        """Get overall cluster cost summary"""
        total_cost = 0.0
        total_gpu_hours = 0.0
        cost_by_provider = {}
        cost_by_owner = {}
        cost_by_status = {}

        # Calculate costs for all runs
        for run in self.cluster.runs.values():
            run_cost = run.total_cost
            run_gpu_hours = run.gpu_hours

            total_cost += run_cost
            total_gpu_hours += run_gpu_hours

            # By status
            status = run.status.value
            if status not in cost_by_status:
                cost_by_status[status] = 0.0
            cost_by_status[status] += run_cost

            # By owner
            if run.owner not in cost_by_owner:
                cost_by_owner[run.owner] = 0.0
            cost_by_owner[run.owner] += run_cost

            # By provider (from allocated GPUs)
            for alloc in run.allocated_gpus:
                node = self.cluster.get_node(alloc['node_id'])
                if node:
                    provider = node.provider
                    if provider not in cost_by_provider:
                        cost_by_provider[provider] = 0.0

                    # Estimate proportional cost
                    gpu_count = len(alloc['gpu_ids'])
                    total_gpus = run.get_total_gpu_count()
                    provider_cost = (run_cost / total_gpus) * gpu_count if total_gpus > 0 else 0
                    cost_by_provider[provider] += provider_cost

        return {
            'total_cost': round(total_cost, 2),
            'total_gpu_hours': round(total_gpu_hours, 2),
            'by_provider': {k: round(v, 2) for k, v in cost_by_provider.items()},
            'by_owner': {k: round(v, 2) for k, v in cost_by_owner.items()},
            'by_status': {k: round(v, 2) for k, v in cost_by_status.items()},
        }

    def get_active_cost_burn_rate(self) -> Dict:
        """Calculate current cost burn rate from running jobs"""
        burn_rate_per_hour = 0.0
        burn_rate_per_day = 0.0
        burn_rate_per_month = 0.0
        active_runs = []

        for run in self.cluster.runs.values():
            if run.status != RunStatus.RUNNING:
                continue

            run_hourly_cost = 0.0

            # Calculate hourly cost for this run
            for alloc in run.allocated_gpus:
                node = self.cluster.get_node(alloc['node_id'])
                if not node:
                    continue

                for gpu_id in alloc['gpu_ids']:
                    gpu = node.get_gpu(gpu_id)
                    if gpu:
                        hourly_rate = get_gpu_hourly_rate(node.provider, gpu.gpu_type)
                        run_hourly_cost += hourly_rate

            burn_rate_per_hour += run_hourly_cost

            active_runs.append({
                'run_id': run.run_id,
                'name': run.name,
                'owner': run.owner,
                'hourly_cost': round(run_hourly_cost, 2),
                'gpu_count': run.get_total_gpu_count()
            })

        burn_rate_per_day = burn_rate_per_hour * 24
        burn_rate_per_month = burn_rate_per_day * 30

        return {
            'hourly': round(burn_rate_per_hour, 2),
            'daily': round(burn_rate_per_day, 2),
            'monthly': round(burn_rate_per_month, 2),
            'active_runs': active_runs,
            'active_run_count': len(active_runs)
        }

    def detect_idle_gpu_waste(self, utilization_threshold: float = 20.0) -> Dict:
        """
        Detect idle or underutilized GPUs that are wasting money

        Args:
            utilization_threshold: GPUs below this utilization % are considered idle

        Returns:
            Dict with idle GPU information and cost waste
        """
        idle_gpus = []
        total_waste_per_hour = 0.0

        for node in self.cluster.nodes.values():
            for gpu in node.gpus.values():
                if not gpu.is_allocated():
                    continue

                metrics = gpu.metrics or {}
                utilization = metrics.get('utilization', 0)

                if utilization < utilization_threshold:
                    hourly_rate = get_gpu_hourly_rate(node.provider, gpu.gpu_type)
                    # Waste is proportional to how underutilized it is
                    waste_factor = (utilization_threshold - utilization) / 100
                    waste_per_hour = hourly_rate * waste_factor

                    total_waste_per_hour += waste_per_hour

                    idle_gpus.append({
                        'node_id': node.node_id,
                        'gpu_id': gpu.gpu_id,
                        'gpu_type': gpu.gpu_type,
                        'provider': node.provider,
                        'allocated_to': gpu.allocated_to,
                        'utilization': round(utilization, 1),
                        'hourly_rate': round(hourly_rate, 2),
                        'waste_per_hour': round(waste_per_hour, 2)
                    })

        return {
            'idle_gpus': idle_gpus,
            'idle_gpu_count': len(idle_gpus),
            'waste_per_hour': round(total_waste_per_hour, 2),
            'waste_per_day': round(total_waste_per_hour * 24, 2),
            'waste_per_month': round(total_waste_per_hour * 24 * 30, 2),
        }

    def get_provider_comparison(self) -> List[Dict]:
        """
        Compare costs across providers for available GPU types

        Returns:
            List of GPU types with provider pricing comparison
        """
        # Get all unique GPU types in the cluster
        gpu_types = set()
        for node in self.cluster.nodes.values():
            for gpu in node.gpus.values():
                gpu_types.add(gpu.gpu_type)

        comparisons = []
        for gpu_type in sorted(gpu_types):
            provider_rates = compare_providers(gpu_type)

            if provider_rates:
                cheapest = min(provider_rates.items(), key=lambda x: x[1])
                most_expensive = max(provider_rates.items(), key=lambda x: x[1])

                savings = most_expensive[1] - cheapest[1]
                savings_percent = (savings / most_expensive[1]) * 100 if most_expensive[1] > 0 else 0

                comparisons.append({
                    'gpu_type': gpu_type,
                    'providers': provider_rates,
                    'cheapest': {
                        'provider': cheapest[0],
                        'rate': round(cheapest[1], 2)
                    },
                    'most_expensive': {
                        'provider': most_expensive[0],
                        'rate': round(most_expensive[1], 2)
                    },
                    'max_savings_per_hour': round(savings, 2),
                    'max_savings_percent': round(savings_percent, 1)
                })

        return comparisons

    def get_optimization_recommendations(self) -> List[Dict]:
        """Generate cost optimization recommendations"""
        recommendations = []

        # Check for idle GPU waste
        idle_waste = self.detect_idle_gpu_waste()
        if idle_waste['waste_per_month'] > 100:
            recommendations.append({
                'type': 'idle_waste',
                'severity': 'high' if idle_waste['waste_per_month'] > 1000 else 'medium',
                'title': f"${idle_waste['waste_per_month']:.0f}/month wasted on idle GPUs",
                'description': f"{idle_waste['idle_gpu_count']} GPUs are underutilized (<20% usage)",
                'action': 'Consider stopping or reallocating these GPUs',
                'potential_savings': idle_waste['waste_per_month']
            })

        # Check for expensive provider usage
        comparisons = self.get_provider_comparison()
        for comp in comparisons:
            if comp['max_savings_percent'] > 30:
                # Check if we're using expensive providers
                for node in self.cluster.nodes.values():
                    node_gpu_types = [gpu.gpu_type for gpu in node.gpus.values()]
                    if comp['gpu_type'] in node_gpu_types:
                        if node.provider == comp['most_expensive']['provider']:
                            gpu_count = sum(1 for gpu in node.gpus.values() if gpu.gpu_type == comp['gpu_type'])
                            potential_savings = comp['max_savings_per_hour'] * gpu_count * 730  # per month

                            recommendations.append({
                                'type': 'provider_cost',
                                'severity': 'medium',
                                'title': f"Switch {comp['gpu_type']} from {node.provider} to {comp['cheapest']['provider']}",
                                'description': f"Save {comp['max_savings_percent']:.0f}% on GPU costs",
                                'action': f"Use {comp['cheapest']['provider']} instead of {node.provider}",
                                'potential_savings': round(potential_savings, 2)
                            })

        return recommendations
