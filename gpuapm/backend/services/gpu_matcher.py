"""
Smart GPU Matching Service
Recommends the best GPU type for a given workload
"""

from typing import Dict, List, Optional, Any
from enum import Enum
from dataclasses import dataclass

from models.cloud_provider import GPUType, CloudProviderManager


class WorkloadType(str, Enum):
    """Types of ML workloads"""
    TRAINING_LARGE = "training_large"  # Large model training (LLMs, diffusion)
    TRAINING_MEDIUM = "training_medium"  # Medium models (ResNet, BERT)
    TRAINING_SMALL = "training_small"  # Small models, prototyping
    INFERENCE_REALTIME = "inference_realtime"  # Low-latency inference
    INFERENCE_BATCH = "inference_batch"  # Batch inference
    FINE_TUNING = "fine_tuning"  # Fine-tuning pretrained models
    REINFORCEMENT_LEARNING = "reinforcement_learning"  # RL training
    DATA_PROCESSING = "data_processing"  # Data preprocessing, ETL


class MemoryRequirement(str, Enum):
    """GPU memory requirements"""
    LOW = "low"  # < 16GB
    MEDIUM = "medium"  # 16-40GB
    HIGH = "high"  # 40-80GB
    VERY_HIGH = "very_high"  # > 80GB


class ComputeIntensity(str, Enum):
    """Compute intensity of workload"""
    LOW = "low"  # Mostly data movement
    MEDIUM = "medium"  # Balanced compute/memory
    HIGH = "high"  # Compute-bound
    VERY_HIGH = "very_high"  # Extreme compute (FLOPS limited)


@dataclass
class WorkloadCharacteristics:
    """Characteristics of a workload"""
    workload_type: WorkloadType
    model_size_gb: Optional[float] = None
    batch_size: Optional[int] = None
    sequence_length: Optional[int] = None
    precision: str = "fp32"  # fp32, fp16, int8
    memory_requirement: MemoryRequirement = MemoryRequirement.MEDIUM
    compute_intensity: ComputeIntensity = ComputeIntensity.MEDIUM
    multi_gpu: bool = False
    requires_nvlink: bool = False
    budget_per_hour: Optional[float] = None
    duration_hours: Optional[float] = None


@dataclass
class GPUSpecification:
    """Specifications for a GPU type"""
    gpu_type: str
    memory_gb: float
    compute_capability: str
    tensor_cores: bool
    fp16_tflops: float
    fp32_tflops: float
    nvlink: bool
    typical_price_per_hour: float
    availability_score: float  # 0-1, higher = more available

    def __init__(self, gpu_type: str, **kwargs):
        self.gpu_type = gpu_type
        self.memory_gb = kwargs.get("memory_gb", 16)
        self.compute_capability = kwargs.get("compute_capability", "8.0")
        self.tensor_cores = kwargs.get("tensor_cores", True)
        self.fp16_tflops = kwargs.get("fp16_tflops", 100)
        self.fp32_tflops = kwargs.get("fp32_tflops", 50)
        self.nvlink = kwargs.get("nvlink", False)
        self.typical_price_per_hour = kwargs.get("typical_price_per_hour", 1.0)
        self.availability_score = kwargs.get("availability_score", 0.5)


class GPUDatabase:
    """Database of GPU specifications"""

    # GPU specifications database
    GPU_SPECS: Dict[str, GPUSpecification] = {
        "a100_80gb": GPUSpecification(
            gpu_type="a100_80gb",
            memory_gb=80,
            compute_capability="8.0",
            tensor_cores=True,
            fp16_tflops=312,
            fp32_tflops=156,
            nvlink=True,
            typical_price_per_hour=4.0,
            availability_score=0.7
        ),
        "a100_40gb": GPUSpecification(
            gpu_type="a100_40gb",
            memory_gb=40,
            compute_capability="8.0",
            tensor_cores=True,
            fp16_tflops=312,
            fp32_tflops=156,
            nvlink=True,
            typical_price_per_hour=2.5,
            availability_score=0.8
        ),
        "h100": GPUSpecification(
            gpu_type="h100",
            memory_gb=80,
            compute_capability="9.0",
            tensor_cores=True,
            fp16_tflops=989,
            fp32_tflops=494,
            nvlink=True,
            typical_price_per_hour=8.0,
            availability_score=0.4
        ),
        "v100": GPUSpecification(
            gpu_type="v100",
            memory_gb=16,
            compute_capability="7.0",
            tensor_cores=True,
            fp16_tflops=125,
            fp32_tflops=62,
            nvlink=True,
            typical_price_per_hour=1.5,
            availability_score=0.9
        ),
        "t4": GPUSpecification(
            gpu_type="t4",
            memory_gb=16,
            compute_capability="7.5",
            tensor_cores=True,
            fp16_tflops=65,
            fp32_tflops=32,
            nvlink=False,
            typical_price_per_hour=0.5,
            availability_score=0.95
        ),
        "a10": GPUSpecification(
            gpu_type="a10",
            memory_gb=24,
            compute_capability="8.6",
            tensor_cores=True,
            fp16_tflops=125,
            fp32_tflops=62,
            nvlink=False,
            typical_price_per_hour=1.2,
            availability_score=0.85
        ),
        "l4": GPUSpecification(
            gpu_type="l4",
            memory_gb=24,
            compute_capability="8.9",
            tensor_cores=True,
            fp16_tflops=242,
            fp32_tflops=121,
            nvlink=False,
            typical_price_per_hour=0.8,
            availability_score=0.9
        ),
        "rtx_4090": GPUSpecification(
            gpu_type="rtx_4090",
            memory_gb=24,
            compute_capability="8.9",
            tensor_cores=True,
            fp16_tflops=330,
            fp32_tflops=165,
            nvlink=False,
            typical_price_per_hour=1.0,
            availability_score=0.6
        ),
        "rtx_3090": GPUSpecification(
            gpu_type="rtx_3090",
            memory_gb=24,
            compute_capability="8.6",
            tensor_cores=True,
            fp16_tflops=142,
            fp32_tflops=71,
            nvlink=False,
            typical_price_per_hour=0.7,
            availability_score=0.75
        )
    }

    @classmethod
    def get_spec(cls, gpu_type: str) -> Optional[GPUSpecification]:
        """Get GPU specification"""
        return cls.GPU_SPECS.get(gpu_type)

    @classmethod
    def list_all(cls) -> List[GPUSpecification]:
        """List all GPU specs"""
        return list(cls.GPU_SPECS.values())


@dataclass
class GPURecommendation:
    """A GPU recommendation with score and reasoning"""
    gpu_type: str
    gpu_spec: GPUSpecification
    score: float  # 0-100
    estimated_cost: Optional[float] = None
    reasoning: List[str] = None

    def __init__(self, gpu_type: str, gpu_spec: GPUSpecification, score: float, **kwargs):
        self.gpu_type = gpu_type
        self.gpu_spec = gpu_spec
        self.score = score
        self.estimated_cost = kwargs.get("estimated_cost")
        self.reasoning = kwargs.get("reasoning", [])

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "gpu_type": self.gpu_type,
            "memory_gb": self.gpu_spec.memory_gb,
            "score": round(self.score, 2),
            "price_per_hour": self.gpu_spec.typical_price_per_hour,
            "estimated_total_cost": round(self.estimated_cost, 2) if self.estimated_cost else None,
            "fp16_tflops": self.gpu_spec.fp16_tflops,
            "fp32_tflops": self.gpu_spec.fp32_tflops,
            "nvlink": self.gpu_spec.nvlink,
            "availability_score": self.gpu_spec.availability_score,
            "reasoning": self.reasoning
        }


class WorkloadAnalyzer:
    """Analyzes workload characteristics to inform GPU selection"""

    @staticmethod
    def estimate_memory_requirement(
        workload: WorkloadCharacteristics
    ) -> float:
        """
        Estimate GPU memory requirement in GB

        Based on model size, batch size, precision, etc.
        """
        memory_gb = 0.0

        # Base model size
        if workload.model_size_gb:
            memory_gb += workload.model_size_gb

        # Activation memory (rough estimate)
        if workload.batch_size and workload.sequence_length:
            # Assume 4 bytes per parameter for activations
            activation_multiplier = 2.0  # Typical activation overhead
            memory_gb += (workload.model_size_gb or 1.0) * activation_multiplier

        # Optimizer states (for training)
        if workload.workload_type in [
            WorkloadType.TRAINING_LARGE,
            WorkloadType.TRAINING_MEDIUM,
            WorkloadType.TRAINING_SMALL,
            WorkloadType.FINE_TUNING
        ]:
            # AdamW uses ~2x model memory for optimizer states
            memory_gb *= 2.5

        # Precision adjustments
        if workload.precision == "fp16":
            memory_gb *= 0.5
        elif workload.precision == "int8":
            memory_gb *= 0.25

        # Add safety margin
        memory_gb *= 1.2

        return max(memory_gb, 4.0)  # Minimum 4GB

    @staticmethod
    def get_compute_requirements(
        workload: WorkloadCharacteristics
    ) -> Dict[str, Any]:
        """Get compute requirements for workload"""
        requirements = {
            "needs_tensor_cores": False,
            "min_compute_capability": "7.0",
            "prefers_fp16": False
        }

        # Large training benefits from tensor cores
        if workload.workload_type in [
            WorkloadType.TRAINING_LARGE,
            WorkloadType.TRAINING_MEDIUM,
            WorkloadType.FINE_TUNING
        ]:
            requirements["needs_tensor_cores"] = True
            requirements["prefers_fp16"] = True

        # High compute intensity needs modern GPUs
        if workload.compute_intensity in [ComputeIntensity.HIGH, ComputeIntensity.VERY_HIGH]:
            requirements["min_compute_capability"] = "8.0"
            requirements["needs_tensor_cores"] = True

        return requirements


class GPUMatcher:
    """Main GPU matching service"""

    def __init__(self, cloud_manager: Optional[CloudProviderManager] = None):
        self.cloud_manager = cloud_manager
        self.gpu_db = GPUDatabase()

    def get_recommendations(
        self,
        workload: WorkloadCharacteristics,
        max_results: int = 5
    ) -> List[GPURecommendation]:
        """
        Get GPU recommendations for a workload

        Returns list of recommendations sorted by score (best first)
        """
        recommendations = []

        # Get all available GPUs
        available_gpus = self.gpu_db.list_all()

        # Filter and score each GPU
        for gpu_spec in available_gpus:
            score, reasoning = self._score_gpu(workload, gpu_spec)

            # Calculate estimated cost
            estimated_cost = None
            if workload.duration_hours:
                estimated_cost = gpu_spec.typical_price_per_hour * workload.duration_hours

            # Check budget constraint
            if workload.budget_per_hour and gpu_spec.typical_price_per_hour > workload.budget_per_hour:
                reasoning.append(f"Exceeds budget (${gpu_spec.typical_price_per_hour}/hr > ${workload.budget_per_hour}/hr)")
                score *= 0.1  # Heavily penalize

            recommendation = GPURecommendation(
                gpu_type=gpu_spec.gpu_type,
                gpu_spec=gpu_spec,
                score=score,
                estimated_cost=estimated_cost,
                reasoning=reasoning
            )

            recommendations.append(recommendation)

        # Sort by score (descending)
        recommendations.sort(key=lambda x: x.score, reverse=True)

        return recommendations[:max_results]

    def _score_gpu(
        self,
        workload: WorkloadCharacteristics,
        gpu_spec: GPUSpecification
    ) -> tuple[float, List[str]]:
        """
        Score a GPU for a workload

        Returns (score 0-100, reasoning list)
        """
        score = 0.0
        reasoning = []

        # 1. Memory requirements (30 points)
        required_memory = WorkloadAnalyzer.estimate_memory_requirement(workload)

        if gpu_spec.memory_gb >= required_memory * 1.5:
            memory_score = 30
            reasoning.append(f"Excellent memory fit ({gpu_spec.memory_gb}GB >> {required_memory:.1f}GB required)")
        elif gpu_spec.memory_gb >= required_memory:
            memory_score = 25
            reasoning.append(f"Good memory fit ({gpu_spec.memory_gb}GB >= {required_memory:.1f}GB required)")
        elif gpu_spec.memory_gb >= required_memory * 0.8:
            memory_score = 15
            reasoning.append(f"Tight memory fit ({gpu_spec.memory_gb}GB ~= {required_memory:.1f}GB required)")
        else:
            memory_score = 0
            reasoning.append(f"Insufficient memory ({gpu_spec.memory_gb}GB < {required_memory:.1f}GB required)")

        score += memory_score

        # 2. Compute performance (25 points)
        compute_reqs = WorkloadAnalyzer.get_compute_requirements(workload)

        if compute_reqs["needs_tensor_cores"] and gpu_spec.tensor_cores:
            score += 15
            reasoning.append("Has tensor cores (needed for efficient training)")

        if workload.precision == "fp16" and gpu_spec.fp16_tflops > 100:
            score += 10
            reasoning.append(f"Excellent FP16 performance ({gpu_spec.fp16_tflops} TFLOPS)")
        elif gpu_spec.fp16_tflops > 50:
            score += 5

        # 3. Price/performance (20 points)
        perf_per_dollar = gpu_spec.fp16_tflops / gpu_spec.typical_price_per_hour

        if perf_per_dollar > 100:
            score += 20
            reasoning.append(f"Excellent price/performance ({perf_per_dollar:.0f} TFLOPS/$)")
        elif perf_per_dollar > 50:
            score += 15
            reasoning.append(f"Good price/performance ({perf_per_dollar:.0f} TFLOPS/$)")
        elif perf_per_dollar > 25:
            score += 10
        else:
            score += 5

        # 4. Availability (15 points)
        availability_score = gpu_spec.availability_score * 15
        score += availability_score

        if gpu_spec.availability_score > 0.8:
            reasoning.append("Highly available")
        elif gpu_spec.availability_score < 0.5:
            reasoning.append("Limited availability")

        # 5. Special features (10 points)
        if workload.requires_nvlink and gpu_spec.nvlink:
            score += 10
            reasoning.append("Has NVLink (required)")
        elif workload.requires_nvlink and not gpu_spec.nvlink:
            score = 0
            reasoning.append("Missing NVLink (required)")

        # Workload-specific bonuses
        if workload.workload_type == WorkloadType.INFERENCE_REALTIME:
            # Prefer newer architectures for inference
            if gpu_spec.compute_capability >= "8.9":
                score += 5
                reasoning.append("Modern architecture optimized for inference")

        if workload.workload_type == WorkloadType.TRAINING_LARGE:
            # Large training needs top-tier GPUs
            if gpu_spec.memory_gb >= 80:
                score += 5
                reasoning.append("Large memory ideal for big models")

        return (min(score, 100), reasoning)

    def get_best_match(
        self,
        workload: WorkloadCharacteristics
    ) -> Optional[GPURecommendation]:
        """Get single best GPU match"""
        recommendations = self.get_recommendations(workload, max_results=1)
        return recommendations[0] if recommendations else None

    async def get_live_pricing(self) -> Dict[str, List[Dict[str, Any]]]:
        """
        Get live pricing from all cloud providers

        Returns GPU types with pricing from each provider
        """
        if not self.cloud_manager:
            return {}

        all_pricing = {}

        for provider in self.cloud_manager.list_providers():
            if not provider.enabled:
                continue

            provider_obj = self.cloud_manager.get_provider(provider.provider)
            if provider_obj:
                available = await provider_obj.list_available_gpus()

                for gpu_info in available:
                    gpu_type = gpu_info["gpu_type"]

                    if gpu_type not in all_pricing:
                        all_pricing[gpu_type] = []

                    all_pricing[gpu_type].append({
                        "provider": provider.provider,
                        "price_per_hour": gpu_info["price_per_hour"],
                        "available": gpu_info["available"]
                    })

        return all_pricing
