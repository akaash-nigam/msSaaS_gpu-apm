"""
Auto-scaling Service
Monitors demand and automatically provisions/shuts down nodes
"""

import asyncio
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta
from enum import Enum

from models.cloud_provider import (
    CloudProviderManager,
    NodeTemplate,
    CloudProviderType,
    ProvisionRequest
)


class ScalingMetric(str, Enum):
    """Metrics to base scaling decisions on"""
    GPU_UTILIZATION = "gpu_utilization"
    QUEUE_LENGTH = "queue_length"
    PENDING_JOBS = "pending_jobs"
    CUSTOM = "custom"


class ScalingAction(str, Enum):
    """Scaling actions"""
    SCALE_UP = "scale_up"
    SCALE_DOWN = "scale_down"
    NO_ACTION = "no_action"


class AutoScalePolicy:
    """Policy for auto-scaling decisions"""

    def __init__(
        self,
        policy_id: str,
        name: str,
        enabled: bool = True,
        template_id: Optional[str] = None,
        min_nodes: int = 0,
        max_nodes: int = 10,
        target_metric: ScalingMetric = ScalingMetric.GPU_UTILIZATION,
        scale_up_threshold: float = 80.0,
        scale_down_threshold: float = 20.0,
        scale_up_cooldown_minutes: int = 5,
        scale_down_cooldown_minutes: int = 15,
        preferred_providers: Optional[List[CloudProviderType]] = None,
        max_cost_per_hour: Optional[float] = None
    ):
        self.policy_id = policy_id
        self.name = name
        self.enabled = enabled
        self.template_id = template_id

        self.min_nodes = min_nodes
        self.max_nodes = max_nodes

        self.target_metric = target_metric
        self.scale_up_threshold = scale_up_threshold
        self.scale_down_threshold = scale_down_threshold

        self.scale_up_cooldown_minutes = scale_up_cooldown_minutes
        self.scale_down_cooldown_minutes = scale_down_cooldown_minutes

        self.preferred_providers = preferred_providers or []
        self.max_cost_per_hour = max_cost_per_hour

        self.last_scale_up: Optional[datetime] = None
        self.last_scale_down: Optional[datetime] = None

        self.created_at = datetime.now()
        self.updated_at = datetime.now()

    def can_scale_up(self) -> bool:
        """Check if we can scale up (cooldown period passed)"""
        if not self.enabled:
            return False

        if self.last_scale_up is None:
            return True

        cooldown = timedelta(minutes=self.scale_up_cooldown_minutes)
        return (datetime.now() - self.last_scale_up) > cooldown

    def can_scale_down(self) -> bool:
        """Check if we can scale down (cooldown period passed)"""
        if not self.enabled:
            return False

        if self.last_scale_down is None:
            return True

        cooldown = timedelta(minutes=self.scale_down_cooldown_minutes)
        return (datetime.now() - self.last_scale_down) > cooldown

    def record_scale_up(self):
        """Record that we scaled up"""
        self.last_scale_up = datetime.now()

    def record_scale_down(self):
        """Record that we scaled down"""
        self.last_scale_down = datetime.now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "policy_id": self.policy_id,
            "name": self.name,
            "enabled": self.enabled,
            "template_id": self.template_id,
            "min_nodes": self.min_nodes,
            "max_nodes": self.max_nodes,
            "target_metric": self.target_metric,
            "scale_up_threshold": self.scale_up_threshold,
            "scale_down_threshold": self.scale_down_threshold,
            "scale_up_cooldown_minutes": self.scale_up_cooldown_minutes,
            "scale_down_cooldown_minutes": self.scale_down_cooldown_minutes,
            "preferred_providers": self.preferred_providers,
            "max_cost_per_hour": self.max_cost_per_hour,
            "last_scale_up": self.last_scale_up.isoformat() if self.last_scale_up else None,
            "last_scale_down": self.last_scale_down.isoformat() if self.last_scale_down else None,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        }


class DemandAnalyzer:
    """Analyzes cluster demand to inform scaling decisions"""

    def __init__(self):
        self.metric_history: List[Dict[str, Any]] = []

    def record_metrics(self, metrics: Dict[str, Any]):
        """Record current cluster metrics"""
        self.metric_history.append({
            "timestamp": datetime.now(),
            "metrics": metrics
        })

        # Keep only last 24 hours
        cutoff = datetime.now() - timedelta(hours=24)
        self.metric_history = [
            m for m in self.metric_history
            if m["timestamp"] > cutoff
        ]

    def get_average_utilization(self, hours: int = 1) -> float:
        """Get average GPU utilization over past N hours"""
        cutoff = datetime.now() - timedelta(hours=hours)

        recent_metrics = [
            m for m in self.metric_history
            if m["timestamp"] > cutoff
        ]

        if not recent_metrics:
            return 0.0

        total_util = sum(
            m["metrics"].get("avg_gpu_utilization", 0)
            for m in recent_metrics
        )

        return total_util / len(recent_metrics)

    def get_queue_length(self) -> int:
        """Get current job queue length"""
        if not self.metric_history:
            return 0

        latest = self.metric_history[-1]
        return latest["metrics"].get("pending_jobs", 0)

    def predict_demand(self) -> Dict[str, Any]:
        """
        Predict future demand based on historical patterns

        This is a simple implementation - could be enhanced with ML
        """
        if len(self.metric_history) < 10:
            return {"trend": "stable", "confidence": 0.0}

        # Get utilization over last hour
        recent_util = [
            m["metrics"].get("avg_gpu_utilization", 0)
            for m in self.metric_history[-60:]  # Last 60 data points
        ]

        if not recent_util:
            return {"trend": "stable", "confidence": 0.0}

        # Simple trend analysis: compare first half vs second half
        mid = len(recent_util) // 2
        first_half_avg = sum(recent_util[:mid]) / mid
        second_half_avg = sum(recent_util[mid:]) / (len(recent_util) - mid)

        diff = second_half_avg - first_half_avg

        if diff > 10:
            trend = "increasing"
        elif diff < -10:
            trend = "decreasing"
        else:
            trend = "stable"

        confidence = min(abs(diff) / 50.0, 1.0)

        return {
            "trend": trend,
            "confidence": confidence,
            "current_utilization": recent_util[-1] if recent_util else 0,
            "predicted_next_hour": second_half_avg + diff
        }


class IdleDetector:
    """Detects idle nodes that can be shut down"""

    def __init__(self, idle_threshold_minutes: int = 30):
        self.idle_threshold_minutes = idle_threshold_minutes
        self.node_activity: Dict[str, datetime] = {}

    def record_activity(self, node_id: str):
        """Record that a node is active"""
        self.node_activity[node_id] = datetime.now()

    def is_idle(self, node_id: str) -> bool:
        """Check if a node has been idle too long"""
        if node_id not in self.node_activity:
            return False

        last_activity = self.node_activity[node_id]
        idle_time = datetime.now() - last_activity
        threshold = timedelta(minutes=self.idle_threshold_minutes)

        return idle_time > threshold

    def get_idle_nodes(self, all_node_ids: List[str]) -> List[str]:
        """Get list of idle nodes"""
        return [
            node_id for node_id in all_node_ids
            if self.is_idle(node_id)
        ]


class NodeProvisioner:
    """Handles node provisioning logic"""

    def __init__(self, cloud_manager: CloudProviderManager):
        self.cloud_manager = cloud_manager
        self.provisioning_requests: Dict[str, ProvisionRequest] = {}

    async def provision_nodes(
        self,
        template_id: str,
        count: int,
        preferred_provider: Optional[CloudProviderType] = None,
        max_cost: Optional[float] = None
    ) -> List[str]:
        """
        Provision N nodes using specified template

        Returns list of provision request IDs
        """
        request_ids = []

        for i in range(count):
            request = await self.cloud_manager.create_provision_request(
                template_id=template_id,
                node_count=1,
                target_provider=preferred_provider,
                max_cost_per_hour=max_cost
            )

            if request:
                request_ids.append(request.request_id)
                self.provisioning_requests[request.request_id] = request

                # Start provisioning (in real implementation, would call cloud APIs)
                request.start_provisioning()

        return request_ids

    async def shutdown_nodes(self, node_ids: List[str]) -> int:
        """
        Shutdown specified nodes

        Returns count of successfully shut down nodes
        """
        success_count = 0

        for node_id in node_ids:
            # In real implementation, would determine provider and call shutdown API
            # For now, just track the intent
            success_count += 1

        return success_count

    def get_provisioning_status(self) -> List[Dict[str, Any]]:
        """Get status of all provisioning requests"""
        return [
            {
                "request_id": req.request_id,
                "template_id": req.template_id,
                "node_count": req.node_count,
                "status": req.status,
                "created_at": req.created_at.isoformat(),
                "provisioned_nodes": req.provisioned_nodes
            }
            for req in self.provisioning_requests.values()
        ]


class AutoScaler:
    """Main auto-scaling service"""

    def __init__(self, cloud_manager: CloudProviderManager):
        self.cloud_manager = cloud_manager
        self.policies: Dict[str, AutoScalePolicy] = {}
        self.demand_analyzer = DemandAnalyzer()
        self.idle_detector = IdleDetector()
        self.provisioner = NodeProvisioner(cloud_manager)

        self.current_node_count = 0
        self.managed_nodes: List[str] = []

        self.running = False
        self.check_interval_seconds = 60

    def add_policy(self, policy: AutoScalePolicy):
        """Add an auto-scaling policy"""
        self.policies[policy.policy_id] = policy

    def remove_policy(self, policy_id: str):
        """Remove an auto-scaling policy"""
        if policy_id in self.policies:
            del self.policies[policy_id]

    def get_policy(self, policy_id: str) -> Optional[AutoScalePolicy]:
        """Get a policy by ID"""
        return self.policies.get(policy_id)

    def list_policies(self) -> List[Dict[str, Any]]:
        """List all policies"""
        return [policy.to_dict() for policy in self.policies.values()]

    async def evaluate_scaling(
        self,
        policy: AutoScalePolicy,
        current_metrics: Dict[str, Any]
    ) -> ScalingAction:
        """
        Evaluate if scaling is needed based on policy

        Returns recommended scaling action
        """
        if not policy.enabled:
            return ScalingAction.NO_ACTION

        # Get metric value
        metric_value = current_metrics.get(policy.target_metric.value, 0)

        # Check if we need to scale up
        if metric_value > policy.scale_up_threshold:
            if self.current_node_count < policy.max_nodes and policy.can_scale_up():
                return ScalingAction.SCALE_UP

        # Check if we can scale down
        if metric_value < policy.scale_down_threshold:
            if self.current_node_count > policy.min_nodes and policy.can_scale_down():
                return ScalingAction.SCALE_DOWN

        return ScalingAction.NO_ACTION

    async def execute_scaling_action(
        self,
        policy: AutoScalePolicy,
        action: ScalingAction
    ) -> Dict[str, Any]:
        """Execute a scaling action"""
        result = {
            "policy_id": policy.policy_id,
            "action": action,
            "timestamp": datetime.now().isoformat(),
            "success": False
        }

        if action == ScalingAction.SCALE_UP:
            # Provision new nodes
            if not policy.template_id:
                result["error"] = "No template specified"
                return result

            request_ids = await self.provisioner.provision_nodes(
                template_id=policy.template_id,
                count=1,  # Scale up by 1 node at a time
                preferred_provider=policy.preferred_providers[0] if policy.preferred_providers else None,
                max_cost=policy.max_cost_per_hour
            )

            if request_ids:
                self.current_node_count += 1
                policy.record_scale_up()
                result["success"] = True
                result["request_ids"] = request_ids

        elif action == ScalingAction.SCALE_DOWN:
            # Find idle nodes to shut down
            idle_nodes = self.idle_detector.get_idle_nodes(self.managed_nodes)

            if idle_nodes:
                # Shut down one idle node
                await self.provisioner.shutdown_nodes([idle_nodes[0]])
                self.current_node_count -= 1
                self.managed_nodes.remove(idle_nodes[0])
                policy.record_scale_down()
                result["success"] = True
                result["shutdown_node"] = idle_nodes[0]

        return result

    async def run_scaling_loop(self):
        """Main scaling loop - runs continuously"""
        self.running = True

        while self.running:
            try:
                # Collect current metrics
                current_metrics = {
                    "gpu_utilization": self.demand_analyzer.get_average_utilization(hours=1),
                    "queue_length": self.demand_analyzer.get_queue_length(),
                    "pending_jobs": self.demand_analyzer.get_queue_length()
                }

                # Evaluate each policy
                for policy in self.policies.values():
                    action = await self.evaluate_scaling(policy, current_metrics)

                    if action != ScalingAction.NO_ACTION:
                        result = await self.execute_scaling_action(policy, action)
                        # Log the result (in production, would send to monitoring)
                        print(f"Scaling action executed: {result}")

                # Wait before next check
                await asyncio.sleep(self.check_interval_seconds)

            except Exception as e:
                print(f"Error in scaling loop: {e}")
                await asyncio.sleep(self.check_interval_seconds)

    def stop_scaling_loop(self):
        """Stop the scaling loop"""
        self.running = False

    def get_scaling_status(self) -> Dict[str, Any]:
        """Get current scaling status"""
        return {
            "running": self.running,
            "current_node_count": self.current_node_count,
            "managed_nodes": self.managed_nodes,
            "active_policies": len([p for p in self.policies.values() if p.enabled]),
            "total_policies": len(self.policies),
            "demand_prediction": self.demand_analyzer.predict_demand(),
            "provisioning_requests": self.provisioner.get_provisioning_status()
        }
