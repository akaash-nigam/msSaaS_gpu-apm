"""
Multi-cloud Optimizer Service
Optimizes workload placement across providers for cost and performance
"""

from typing import Dict, List, Optional, Any, Tuple
from dataclasses import dataclass
from enum import Enum
from datetime import datetime

from models.cloud_provider import (
    CloudProviderManager,
    CloudProviderType,
    NodeTemplate,
    GPUType
)


class OptimizationGoal(str, Enum):
    """Optimization objectives"""
    MINIMIZE_COST = "minimize_cost"
    MAXIMIZE_PERFORMANCE = "maximize_performance"
    BALANCE = "balance"
    MINIMIZE_LATENCY = "minimize_latency"
    MAXIMIZE_AVAILABILITY = "maximize_availability"


class PlacementStrategy(str, Enum):
    """Workload placement strategies"""
    CHEAPEST_FIRST = "cheapest_first"
    FASTEST_FIRST = "fastest_first"
    ROUND_ROBIN = "round_robin"
    LOAD_BALANCED = "load_balanced"
    GEOGRAPHIC = "geographic"


@dataclass
class WorkloadRequirements:
    """Requirements for a workload"""
    gpu_type: Optional[str] = None
    gpu_count: int = 1
    min_memory_gb: Optional[float] = None
    max_latency_ms: Optional[int] = None
    preferred_regions: List[str] = None
    duration_hours: Optional[float] = None
    max_cost: Optional[float] = None
    priority: int = 5  # 1-10

    def __post_init__(self):
        if self.preferred_regions is None:
            self.preferred_regions = []


@dataclass
class PlacementOption:
    """A potential placement option"""
    provider: CloudProviderType
    gpu_type: str
    region: Optional[str]
    cost_per_hour: float
    estimated_total_cost: Optional[float]
    estimated_performance_score: float
    availability_score: float
    latency_ms: Optional[int]
    total_score: float
    reasoning: List[str]

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "provider": self.provider,
            "gpu_type": self.gpu_type,
            "region": self.region,
            "cost_per_hour": round(self.cost_per_hour, 3),
            "estimated_total_cost": round(self.estimated_total_cost, 2) if self.estimated_total_cost else None,
            "estimated_performance_score": round(self.estimated_performance_score, 2),
            "availability_score": round(self.availability_score, 2),
            "latency_ms": self.latency_ms,
            "total_score": round(self.total_score, 2),
            "reasoning": self.reasoning
        }


class CostCalculator:
    """Calculates costs for different placement options"""

    @staticmethod
    def calculate_gpu_cost(
        gpu_type: str,
        count: int,
        hours: float,
        price_per_hour: float
    ) -> Dict[str, float]:
        """
        Calculate GPU costs

        Returns dict with breakdown
        """
        gpu_cost = price_per_hour * count * hours

        # Network egress (estimate 10% of GPU cost)
        network_cost = gpu_cost * 0.1

        # Storage (estimate 5% of GPU cost)
        storage_cost = gpu_cost * 0.05

        total_cost = gpu_cost + network_cost + storage_cost

        return {
            "gpu_cost": gpu_cost,
            "network_cost": network_cost,
            "storage_cost": storage_cost,
            "total_cost": total_cost
        }

    @staticmethod
    def calculate_data_transfer_cost(
        data_size_gb: float,
        source_provider: CloudProviderType,
        dest_provider: CloudProviderType
    ) -> float:
        """
        Estimate data transfer costs between providers

        Typical egress pricing: $0.05-$0.12 per GB
        """
        if source_provider == dest_provider:
            return 0.0

        # Estimate based on typical cloud egress pricing
        egress_price_per_gb = 0.08

        return data_size_gb * egress_price_per_gb

    @staticmethod
    def compare_costs(
        options: List[PlacementOption],
        duration_hours: float
    ) -> Dict[str, Any]:
        """Compare costs across multiple options"""
        if not options:
            return {}

        costs = [opt.cost_per_hour * duration_hours for opt in options]

        min_cost = min(costs)
        max_cost = max(costs)
        avg_cost = sum(costs) / len(costs)

        savings_vs_most_expensive = max_cost - min_cost
        savings_percent = (savings_vs_most_expensive / max_cost * 100) if max_cost > 0 else 0

        return {
            "min_cost": round(min_cost, 2),
            "max_cost": round(max_cost, 2),
            "avg_cost": round(avg_cost, 2),
            "potential_savings": round(savings_vs_most_expensive, 2),
            "savings_percent": round(savings_percent, 1)
        }


class CloudOptimizer:
    """Main multi-cloud optimizer"""

    def __init__(self, cloud_manager: CloudProviderManager):
        self.cloud_manager = cloud_manager
        self.cost_calculator = CostCalculator()

        # Performance scores for providers (can be updated based on benchmarks)
        self.provider_performance_scores = {
            CloudProviderType.AWS: 0.85,
            CloudProviderType.GCP: 0.90,
            CloudProviderType.AZURE: 0.80,
            CloudProviderType.MODAL: 0.95,
            CloudProviderType.LAMBDA_LABS: 0.88,
            CloudProviderType.VAST_AI: 0.75,
            CloudProviderType.RUNPOD: 0.82,
            CloudProviderType.PAPERSPACE: 0.78
        }

        # Typical latency by provider (ms, rough estimates)
        self.provider_latency = {
            CloudProviderType.AWS: 15,
            CloudProviderType.GCP: 18,
            CloudProviderType.AZURE: 20,
            CloudProviderType.MODAL: 12,
            CloudProviderType.LAMBDA_LABS: 25,
            CloudProviderType.VAST_AI: 30,
            CloudProviderType.RUNPOD: 22,
            CloudProviderType.PAPERSPACE: 28
        }

    async def find_optimal_placement(
        self,
        requirements: WorkloadRequirements,
        optimization_goal: OptimizationGoal = OptimizationGoal.BALANCE,
        max_options: int = 10
    ) -> List[PlacementOption]:
        """
        Find optimal placement options for a workload

        Returns list of placement options sorted by total score
        """
        options = []

        # Get all available providers
        providers = self.cloud_manager.list_providers()

        for provider_config in providers:
            if not provider_config.enabled:
                continue

            provider = self.cloud_manager.get_provider(provider_config.provider)
            if not provider:
                continue

            # Get available GPUs from this provider
            available_gpus = await provider.list_available_gpus()

            for gpu_info in available_gpus:
                gpu_type = gpu_info["gpu_type"]
                price_per_hour = gpu_info["price_per_hour"]

                # Check if GPU meets requirements
                if requirements.gpu_type and gpu_type != requirements.gpu_type:
                    continue

                # Create placement option
                option = self._create_placement_option(
                    provider_config.provider,
                    gpu_type,
                    price_per_hour,
                    requirements,
                    optimization_goal
                )

                # Filter by constraints
                if requirements.max_cost and option.cost_per_hour > requirements.max_cost:
                    continue

                if requirements.max_latency_ms and option.latency_ms and option.latency_ms > requirements.max_latency_ms:
                    continue

                options.append(option)

        # Sort by total score (descending)
        options.sort(key=lambda x: x.total_score, reverse=True)

        return options[:max_options]

    def _create_placement_option(
        self,
        provider: CloudProviderType,
        gpu_type: str,
        price_per_hour: float,
        requirements: WorkloadRequirements,
        goal: OptimizationGoal
    ) -> PlacementOption:
        """Create a placement option with scoring"""
        reasoning = []

        # Cost calculation
        total_cost = None
        if requirements.duration_hours:
            cost_breakdown = self.cost_calculator.calculate_gpu_cost(
                gpu_type,
                requirements.gpu_count,
                requirements.duration_hours,
                price_per_hour
            )
            total_cost = cost_breakdown["total_cost"]

        # Performance score
        perf_score = self.provider_performance_scores.get(provider, 0.5)

        # Availability score (from provider config)
        availability = 0.7  # Default

        # Latency estimate
        latency = self.provider_latency.get(provider, 25)

        # Calculate total score based on optimization goal
        if goal == OptimizationGoal.MINIMIZE_COST:
            # Lower cost = higher score
            # Normalize price (assume max reasonable price is $10/hr)
            cost_score = max(0, 1 - (price_per_hour / 10.0))
            total_score = (cost_score * 70 + perf_score * 20 + availability * 10) * 100
            reasoning.append(f"Optimized for minimum cost (${price_per_hour:.2f}/hr)")

        elif goal == OptimizationGoal.MAXIMIZE_PERFORMANCE:
            # Higher performance = higher score
            total_score = (perf_score * 70 + availability * 20 + (1 - price_per_hour / 10.0) * 10) * 100
            reasoning.append(f"Optimized for maximum performance (score: {perf_score:.2f})")

        elif goal == OptimizationGoal.MINIMIZE_LATENCY:
            # Lower latency = higher score
            latency_score = max(0, 1 - (latency / 100.0))
            total_score = (latency_score * 70 + perf_score * 20 + availability * 10) * 100
            reasoning.append(f"Optimized for minimum latency ({latency}ms)")

        elif goal == OptimizationGoal.MAXIMIZE_AVAILABILITY:
            # Higher availability = higher score
            total_score = (availability * 70 + perf_score * 20 + (1 - price_per_hour / 10.0) * 10) * 100
            reasoning.append(f"Optimized for maximum availability")

        else:  # BALANCE
            # Balanced scoring
            cost_score = max(0, 1 - (price_per_hour / 10.0))
            total_score = (cost_score * 30 + perf_score * 30 + availability * 20 + (1 - latency / 100.0) * 20) * 100
            reasoning.append("Balanced optimization across cost, performance, and availability")

        # Add reasoning details
        if price_per_hour < 1.0:
            reasoning.append("Very cost-effective pricing")
        elif price_per_hour > 5.0:
            reasoning.append("Premium pricing tier")

        if perf_score > 0.9:
            reasoning.append("Excellent provider performance")

        if latency < 20:
            reasoning.append("Low latency expected")

        return PlacementOption(
            provider=provider,
            gpu_type=gpu_type,
            region=None,  # Could be enhanced with region info
            cost_per_hour=price_per_hour * requirements.gpu_count,
            estimated_total_cost=total_cost,
            estimated_performance_score=perf_score * 100,
            availability_score=availability * 100,
            latency_ms=latency,
            total_score=total_score,
            reasoning=reasoning
        )

    async def optimize_multi_job_placement(
        self,
        jobs: List[WorkloadRequirements],
        strategy: PlacementStrategy = PlacementStrategy.LOAD_BALANCED
    ) -> Dict[str, Any]:
        """
        Optimize placement for multiple jobs across providers

        Returns placement plan with total cost and distribution
        """
        placements = []
        total_cost = 0.0

        if strategy == PlacementStrategy.CHEAPEST_FIRST:
            # Sort jobs by cost sensitivity, place on cheapest providers
            for job in jobs:
                options = await self.find_optimal_placement(
                    job,
                    optimization_goal=OptimizationGoal.MINIMIZE_COST,
                    max_options=1
                )
                if options:
                    placements.append({
                        "job_requirements": job,
                        "placement": options[0].to_dict()
                    })
                    if options[0].estimated_total_cost:
                        total_cost += options[0].estimated_total_cost

        elif strategy == PlacementStrategy.FASTEST_FIRST:
            # Place on fastest providers
            for job in jobs:
                options = await self.find_optimal_placement(
                    job,
                    optimization_goal=OptimizationGoal.MAXIMIZE_PERFORMANCE,
                    max_options=1
                )
                if options:
                    placements.append({
                        "job_requirements": job,
                        "placement": options[0].to_dict()
                    })
                    if options[0].estimated_total_cost:
                        total_cost += options[0].estimated_total_cost

        elif strategy == PlacementStrategy.LOAD_BALANCED:
            # Distribute across providers
            provider_usage = {p: 0 for p in CloudProviderType}

            for job in jobs:
                # Get all options
                options = await self.find_optimal_placement(
                    job,
                    optimization_goal=OptimizationGoal.BALANCE,
                    max_options=5
                )

                # Pick option with least-used provider
                best_option = None
                min_usage = float('inf')

                for option in options:
                    usage = provider_usage[option.provider]
                    if usage < min_usage:
                        min_usage = usage
                        best_option = option

                if best_option:
                    placements.append({
                        "job_requirements": job,
                        "placement": best_option.to_dict()
                    })
                    provider_usage[best_option.provider] += 1
                    if best_option.estimated_total_cost:
                        total_cost += best_option.estimated_total_cost

        # Calculate distribution statistics
        provider_distribution = {}
        for placement in placements:
            provider = placement["placement"]["provider"]
            provider_distribution[provider] = provider_distribution.get(provider, 0) + 1

        return {
            "strategy": strategy,
            "total_jobs": len(jobs),
            "placements": placements,
            "total_estimated_cost": round(total_cost, 2),
            "provider_distribution": provider_distribution
        }

    def get_cost_comparison(
        self,
        requirements: WorkloadRequirements
    ) -> Dict[str, Any]:
        """
        Get cost comparison across all providers for a workload

        Returns comparison report
        """
        # This would be implemented to call find_optimal_placement
        # with different goals and compare results
        pass

    async def recommend_migration(
        self,
        current_provider: CloudProviderType,
        current_gpu_type: str,
        requirements: WorkloadRequirements
    ) -> Dict[str, Any]:
        """
        Recommend if migration to another provider would save money

        Returns migration recommendation with potential savings
        """
        # Find current cost
        current_provider_obj = self.cloud_manager.get_provider(current_provider)
        if not current_provider_obj:
            return {"error": "Current provider not found"}

        current_price = current_provider_obj.config.get_price(current_gpu_type)
        if not current_price:
            return {"error": "Current GPU price not found"}

        current_cost = current_price * requirements.gpu_count
        if requirements.duration_hours:
            current_total = current_cost * requirements.duration_hours
        else:
            current_total = None

        # Find optimal alternatives
        options = await self.find_optimal_placement(
            requirements,
            optimization_goal=OptimizationGoal.MINIMIZE_COST,
            max_options=3
        )

        if not options:
            return {"recommendation": "No better options found"}

        best_option = options[0]

        if best_option.cost_per_hour < current_cost:
            savings_per_hour = current_cost - best_option.cost_per_hour
            savings_percent = (savings_per_hour / current_cost) * 100

            return {
                "recommendation": "Migration recommended",
                "current_provider": current_provider,
                "current_cost_per_hour": round(current_cost, 3),
                "recommended_provider": best_option.provider,
                "recommended_gpu": best_option.gpu_type,
                "new_cost_per_hour": round(best_option.cost_per_hour, 3),
                "savings_per_hour": round(savings_per_hour, 3),
                "savings_percent": round(savings_percent, 1),
                "estimated_total_savings": round(savings_per_hour * requirements.duration_hours, 2) if requirements.duration_hours else None,
                "reasoning": best_option.reasoning
            }
        else:
            return {
                "recommendation": "Stay with current provider",
                "current_provider": current_provider,
                "current_cost_per_hour": round(current_cost, 3),
                "reason": "Current provider already offers competitive pricing"
            }
