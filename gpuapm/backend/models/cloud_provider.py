"""
Cloud Provider Integration Models
Supports multiple cloud providers for auto-scaling GPU nodes
"""

from enum import Enum
from typing import Dict, List, Optional, Any
from datetime import datetime
from pydantic import BaseModel


class CloudProviderType(str, Enum):
    """Supported cloud providers"""
    AWS = "aws"
    GCP = "gcp"
    AZURE = "azure"
    MODAL = "modal"
    LAMBDA_LABS = "lambda_labs"
    VAST_AI = "vast_ai"
    RUNPOD = "runpod"
    PAPERSPACE = "paperspace"


class GPUType(str, Enum):
    """Common GPU types across providers"""
    # NVIDIA GPUs
    A100_40GB = "a100_40gb"
    A100_80GB = "a100_80gb"
    H100 = "h100"
    V100 = "v100"
    T4 = "t4"
    A10 = "a10"
    L4 = "l4"
    RTX_4090 = "rtx_4090"
    RTX_3090 = "rtx_3090"

    # AMD GPUs
    MI250 = "mi250"
    MI210 = "mi210"


class ProviderConfig(BaseModel):
    """Configuration for a cloud provider"""
    provider: CloudProviderType
    display_name: str
    api_key: Optional[str] = None
    api_secret: Optional[str] = None
    region: Optional[str] = None
    project_id: Optional[str] = None
    enabled: bool = True

    # Pricing information (USD per hour)
    pricing: Dict[str, float] = {}  # GPU type -> price per hour

    # Provider-specific settings
    max_nodes: int = 10
    default_image: Optional[str] = None
    ssh_key: Optional[str] = None

    created_at: datetime = None
    updated_at: datetime = None

    def __init__(self, **data):
        super().__init__(**data)
        if self.created_at is None:
            self.created_at = datetime.now()
        if self.updated_at is None:
            self.updated_at = datetime.now()

    def get_price(self, gpu_type: str) -> Optional[float]:
        """Get hourly price for a GPU type"""
        return self.pricing.get(gpu_type)

    def update_pricing(self, gpu_type: str, price: float):
        """Update pricing for a GPU type"""
        self.pricing[gpu_type] = price
        self.updated_at = datetime.now()


class NodeTemplate(BaseModel):
    """Template for provisioning a node"""
    template_id: str
    name: str
    description: Optional[str] = None

    # Hardware specs
    gpu_type: str
    gpu_count: int = 1
    cpu_cores: int = 8
    ram_gb: int = 32
    disk_gb: int = 100

    # Software specs
    image: Optional[str] = None  # Docker image or VM image
    python_version: Optional[str] = "3.10"
    cuda_version: Optional[str] = "12.1"

    # Setup commands
    setup_commands: List[str] = []

    # Preferred providers (in order of preference)
    preferred_providers: List[CloudProviderType] = []

    created_at: datetime = None

    def __init__(self, **data):
        super().__init__(**data)
        if self.created_at is None:
            self.created_at = datetime.now()


class ProvisionRequest(BaseModel):
    """Request to provision new nodes"""
    request_id: str
    template_id: str

    # Number of nodes to provision
    node_count: int = 1

    # Target provider (optional, will auto-select if not specified)
    target_provider: Optional[CloudProviderType] = None

    # Auto-scaling policy (optional)
    auto_scale_policy_id: Optional[str] = None

    # Max cost per hour (optional budget constraint)
    max_cost_per_hour: Optional[float] = None

    # Priority (higher = provision faster)
    priority: int = 5

    # Status tracking
    status: str = "pending"  # pending, provisioning, active, failed
    created_at: datetime = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    # Provisioned node IDs
    provisioned_nodes: List[str] = []

    # Error information
    error_message: Optional[str] = None

    def __init__(self, **data):
        super().__init__(**data)
        if self.created_at is None:
            self.created_at = datetime.now()

    def start_provisioning(self):
        """Mark request as started"""
        self.status = "provisioning"
        self.started_at = datetime.now()

    def complete(self, node_ids: List[str]):
        """Mark request as completed"""
        self.status = "active"
        self.provisioned_nodes = node_ids
        self.completed_at = datetime.now()

    def fail(self, error: str):
        """Mark request as failed"""
        self.status = "failed"
        self.error_message = error
        self.completed_at = datetime.now()


class CloudProvider:
    """Manages cloud provider connections and operations"""

    def __init__(self, config: ProviderConfig):
        self.config = config
        self.active_nodes: Dict[str, Dict[str, Any]] = {}

    async def provision_node(self, template: NodeTemplate) -> Optional[str]:
        """
        Provision a new node using this provider
        Returns node_id if successful, None otherwise

        This is a placeholder - actual implementation would call provider APIs
        """
        # TODO: Implement actual provider API calls
        # For AWS: boto3 EC2 instances
        # For GCP: google-cloud-compute
        # For Modal: modal.com API
        # For Lambda Labs: lambda labs API

        node_id = f"{self.config.provider.value}-node-{len(self.active_nodes) + 1}"

        self.active_nodes[node_id] = {
            "template": template.dict(),
            "provider": self.config.provider,
            "status": "provisioning",
            "created_at": datetime.now().isoformat()
        }

        return node_id

    async def shutdown_node(self, node_id: str) -> bool:
        """
        Shutdown a provisioned node
        Returns True if successful
        """
        if node_id in self.active_nodes:
            # TODO: Implement actual provider API calls to terminate instance
            self.active_nodes[node_id]["status"] = "terminated"
            return True
        return False

    async def get_node_status(self, node_id: str) -> Optional[Dict[str, Any]]:
        """Get current status of a provisioned node"""
        return self.active_nodes.get(node_id)

    async def list_available_gpus(self) -> List[Dict[str, Any]]:
        """
        List currently available GPU types from this provider

        Returns list of available GPU configurations with pricing
        """
        # TODO: Implement actual provider API calls to check availability
        available = []

        for gpu_type, price in self.config.pricing.items():
            available.append({
                "gpu_type": gpu_type,
                "price_per_hour": price,
                "available": True,  # Would check actual availability
                "provider": self.config.provider
            })

        return available

    def calculate_cost(self, gpu_type: str, hours: float) -> Optional[float]:
        """Calculate cost for running a GPU for specified hours"""
        price_per_hour = self.config.get_price(gpu_type)
        if price_per_hour:
            return price_per_hour * hours
        return None


class CloudProviderManager:
    """Manages multiple cloud provider configurations"""

    def __init__(self):
        self.providers: Dict[CloudProviderType, CloudProvider] = {}
        self.provider_configs: Dict[CloudProviderType, ProviderConfig] = {}
        self.templates: Dict[str, NodeTemplate] = {}
        self.provision_requests: Dict[str, ProvisionRequest] = {}

    def add_provider(self, config: ProviderConfig):
        """Add or update a cloud provider configuration"""
        provider = CloudProvider(config)
        self.providers[config.provider] = provider
        self.provider_configs[config.provider] = config

    def remove_provider(self, provider_type: CloudProviderType):
        """Remove a cloud provider"""
        if provider_type in self.providers:
            del self.providers[provider_type]
            del self.provider_configs[provider_type]

    def get_provider(self, provider_type: CloudProviderType) -> Optional[CloudProvider]:
        """Get a cloud provider instance"""
        return self.providers.get(provider_type)

    def list_providers(self) -> List[ProviderConfig]:
        """List all configured providers"""
        return list(self.provider_configs.values())

    def add_template(self, template: NodeTemplate):
        """Add a node template"""
        self.templates[template.template_id] = template

    def get_template(self, template_id: str) -> Optional[NodeTemplate]:
        """Get a node template by ID"""
        return self.templates.get(template_id)

    def list_templates(self) -> List[NodeTemplate]:
        """List all node templates"""
        return list(self.templates.values())

    async def create_provision_request(
        self,
        template_id: str,
        node_count: int = 1,
        target_provider: Optional[CloudProviderType] = None,
        max_cost_per_hour: Optional[float] = None
    ) -> Optional[ProvisionRequest]:
        """Create a new provision request"""
        template = self.get_template(template_id)
        if not template:
            return None

        request_id = f"req-{len(self.provision_requests) + 1}"
        request = ProvisionRequest(
            request_id=request_id,
            template_id=template_id,
            node_count=node_count,
            target_provider=target_provider,
            max_cost_per_hour=max_cost_per_hour
        )

        self.provision_requests[request_id] = request
        return request

    async def find_best_provider(
        self,
        template: NodeTemplate,
        max_cost: Optional[float] = None
    ) -> Optional[CloudProviderType]:
        """
        Find the best provider for a template based on cost and availability
        """
        best_provider = None
        best_price = float('inf')

        # Check preferred providers first
        providers_to_check = template.preferred_providers if template.preferred_providers else list(self.providers.keys())

        for provider_type in providers_to_check:
            provider = self.get_provider(provider_type)
            if not provider or not provider.config.enabled:
                continue

            price = provider.config.get_price(template.gpu_type)
            if price is None:
                continue

            # Check budget constraint
            if max_cost and price > max_cost:
                continue

            # Find cheapest provider
            if price < best_price:
                best_price = price
                best_provider = provider_type

        return best_provider

    async def get_all_available_gpus(self) -> List[Dict[str, Any]]:
        """Get all available GPUs across all providers"""
        all_gpus = []

        for provider in self.providers.values():
            if provider.config.enabled:
                gpus = await provider.list_available_gpus()
                all_gpus.extend(gpus)

        # Sort by price
        all_gpus.sort(key=lambda x: x.get('price_per_hour', float('inf')))

        return all_gpus
