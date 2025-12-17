"""
Health Checks & Diagnostics Models
Automated health checks, GPU stress testing, diagnostics, and predictive maintenance
"""

from datetime import datetime
from typing import Dict, List, Optional, Any
from enum import Enum
import uuid


class HealthStatus(str, Enum):
    """Health status levels"""
    HEALTHY = "healthy"
    DEGRADED = "degraded"
    WARNING = "warning"
    CRITICAL = "critical"
    FAILED = "failed"


class TestType(str, Enum):
    """Types of diagnostic tests"""
    HEALTH_CHECK = "health_check"
    STRESS_TEST = "stress_test"
    NETWORK_TEST = "network_test"
    MEMORY_TEST = "memory_test"
    COMPUTE_TEST = "compute_test"
    BANDWIDTH_TEST = "bandwidth_test"


class IssueCategory(str, Enum):
    """Categories of issues"""
    HARDWARE = "hardware"
    SOFTWARE = "software"
    NETWORK = "network"
    THERMAL = "thermal"
    POWER = "power"
    DRIVER = "driver"


class IssueSeverity(str, Enum):
    """Severity levels for issues"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class HealthCheck:
    """Health check result for a node or GPU"""

    def __init__(
        self,
        check_id: str,
        node_id: str,
        gpu_id: Optional[int] = None
    ):
        self.check_id = check_id
        self.node_id = node_id
        self.gpu_id = gpu_id

        # Health status
        self.status: HealthStatus = HealthStatus.HEALTHY
        self.health_score: float = 100.0  # 0-100

        # System checks
        self.cpu_status: HealthStatus = HealthStatus.HEALTHY
        self.memory_status: HealthStatus = HealthStatus.HEALTHY
        self.disk_status: HealthStatus = HealthStatus.HEALTHY
        self.network_status: HealthStatus = HealthStatus.HEALTHY

        # GPU checks (if gpu_id is specified)
        self.gpu_status: Optional[HealthStatus] = None
        self.gpu_temperature: Optional[float] = None
        self.gpu_utilization: Optional[float] = None
        self.gpu_memory_used: Optional[float] = None
        self.gpu_power_draw: Optional[float] = None
        self.gpu_clock_speed: Optional[int] = None

        # Issues found
        self.issues: List[str] = []
        self.warnings: List[str] = []

        # Metrics
        self.response_time_ms: Optional[float] = None
        self.last_boot_time: Optional[datetime] = None
        self.uptime_seconds: Optional[int] = None

        self.timestamp = datetime.now()
        self.duration_seconds: Optional[float] = None

    def add_issue(self, issue: str):
        """Add a critical issue"""
        self.issues.append(issue)
        if self.status == HealthStatus.HEALTHY:
            self.status = HealthStatus.WARNING

    def add_warning(self, warning: str):
        """Add a warning"""
        self.warnings.append(warning)

    def calculate_health_score(self) -> float:
        """Calculate overall health score"""
        score = 100.0

        # Deduct points for issues
        score -= len(self.issues) * 15
        score -= len(self.warnings) * 5

        # Check system status
        if self.cpu_status != HealthStatus.HEALTHY:
            score -= 10
        if self.memory_status != HealthStatus.HEALTHY:
            score -= 10
        if self.disk_status != HealthStatus.HEALTHY:
            score -= 5
        if self.network_status != HealthStatus.HEALTHY:
            score -= 10

        # Check GPU status
        if self.gpu_status and self.gpu_status != HealthStatus.HEALTHY:
            score -= 20

        # Temperature checks
        if self.gpu_temperature:
            if self.gpu_temperature > 85:
                score -= 15
            elif self.gpu_temperature > 80:
                score -= 10
            elif self.gpu_temperature > 75:
                score -= 5

        self.health_score = max(0.0, min(100.0, score))
        return self.health_score

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "check_id": self.check_id,
            "node_id": self.node_id,
            "gpu_id": self.gpu_id,
            "status": self.status,
            "health_score": self.health_score,
            "cpu_status": self.cpu_status,
            "memory_status": self.memory_status,
            "disk_status": self.disk_status,
            "network_status": self.network_status,
            "gpu_status": self.gpu_status,
            "gpu_temperature": self.gpu_temperature,
            "gpu_utilization": self.gpu_utilization,
            "gpu_memory_used": self.gpu_memory_used,
            "gpu_power_draw": self.gpu_power_draw,
            "gpu_clock_speed": self.gpu_clock_speed,
            "issues": self.issues,
            "warnings": self.warnings,
            "response_time_ms": self.response_time_ms,
            "uptime_seconds": self.uptime_seconds,
            "timestamp": self.timestamp.isoformat(),
            "duration_seconds": self.duration_seconds
        }


class StressTest:
    """GPU stress test"""

    def __init__(
        self,
        test_id: str,
        node_id: str,
        gpu_id: int,
        duration_seconds: int = 60
    ):
        self.test_id = test_id
        self.node_id = node_id
        self.gpu_id = gpu_id
        self.duration_seconds = duration_seconds

        # Test configuration
        self.workload_type: str = "compute"  # compute, memory, mixed
        self.intensity: float = 1.0  # 0.0 to 1.0

        # Test status
        self.status: str = "pending"  # pending, running, completed, failed
        self.progress: float = 0.0  # 0.0 to 1.0

        # Results
        self.passed: bool = False
        self.max_temperature: Optional[float] = None
        self.avg_temperature: Optional[float] = None
        self.max_power_draw: Optional[float] = None
        self.avg_power_draw: Optional[float] = None
        self.max_utilization: Optional[float] = None
        self.avg_utilization: Optional[float] = None
        self.memory_errors: int = 0
        self.throttling_events: int = 0

        # Performance metrics
        self.compute_throughput_gflops: Optional[float] = None
        self.memory_bandwidth_gbps: Optional[float] = None

        # Issues detected
        self.issues: List[str] = []

        self.started_at: Optional[datetime] = None
        self.completed_at: Optional[datetime] = None
        self.created_at = datetime.now()

    def start(self):
        """Mark test as started"""
        self.status = "running"
        self.started_at = datetime.now()

    def complete(self, passed: bool):
        """Mark test as completed"""
        self.status = "completed"
        self.completed_at = datetime.now()
        self.passed = passed
        self.progress = 1.0

    def fail(self, reason: str):
        """Mark test as failed"""
        self.status = "failed"
        self.completed_at = datetime.now()
        self.passed = False
        self.issues.append(reason)

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "test_id": self.test_id,
            "node_id": self.node_id,
            "gpu_id": self.gpu_id,
            "duration_seconds": self.duration_seconds,
            "workload_type": self.workload_type,
            "intensity": self.intensity,
            "status": self.status,
            "progress": self.progress,
            "passed": self.passed,
            "max_temperature": self.max_temperature,
            "avg_temperature": self.avg_temperature,
            "max_power_draw": self.max_power_draw,
            "avg_power_draw": self.avg_power_draw,
            "max_utilization": self.max_utilization,
            "avg_utilization": self.avg_utilization,
            "memory_errors": self.memory_errors,
            "throttling_events": self.throttling_events,
            "compute_throughput_gflops": self.compute_throughput_gflops,
            "memory_bandwidth_gbps": self.memory_bandwidth_gbps,
            "issues": self.issues,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "created_at": self.created_at.isoformat()
        }


class NetworkTest:
    """Network connectivity and bandwidth test"""

    def __init__(
        self,
        test_id: str,
        source_node_id: str,
        target_node_id: str
    ):
        self.test_id = test_id
        self.source_node_id = source_node_id
        self.target_node_id = target_node_id

        # Test status
        self.status: str = "pending"  # pending, running, completed, failed

        # Connectivity results
        self.reachable: bool = False
        self.latency_ms: Optional[float] = None
        self.packet_loss_percent: Optional[float] = None

        # Bandwidth results
        self.bandwidth_mbps: Optional[float] = None
        self.upload_mbps: Optional[float] = None
        self.download_mbps: Optional[float] = None

        # Issues
        self.issues: List[str] = []

        self.started_at: Optional[datetime] = None
        self.completed_at: Optional[datetime] = None
        self.created_at = datetime.now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "test_id": self.test_id,
            "source_node_id": self.source_node_id,
            "target_node_id": self.target_node_id,
            "status": self.status,
            "reachable": self.reachable,
            "latency_ms": self.latency_ms,
            "packet_loss_percent": self.packet_loss_percent,
            "bandwidth_mbps": self.bandwidth_mbps,
            "upload_mbps": self.upload_mbps,
            "download_mbps": self.download_mbps,
            "issues": self.issues,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "created_at": self.created_at.isoformat()
        }


class DiagnosticReport:
    """Comprehensive diagnostic report for a node or GPU"""

    def __init__(
        self,
        report_id: str,
        node_id: str,
        gpu_id: Optional[int] = None
    ):
        self.report_id = report_id
        self.node_id = node_id
        self.gpu_id = gpu_id

        # Report metadata
        self.title: str = "Diagnostic Report"
        self.generated_by: str = "system"

        # Health summary
        self.overall_status: HealthStatus = HealthStatus.HEALTHY
        self.health_score: float = 100.0

        # Test results
        self.health_checks: List[str] = []  # List of health check IDs
        self.stress_tests: List[str] = []   # List of stress test IDs
        self.network_tests: List[str] = []  # List of network test IDs

        # Issues found
        self.critical_issues: List[Dict[str, Any]] = []
        self.warnings: List[Dict[str, Any]] = []
        self.recommendations: List[str] = []

        # Hardware info
        self.hardware_info: Dict[str, Any] = {}
        self.driver_version: Optional[str] = None
        self.firmware_version: Optional[str] = None

        # Metrics history
        self.temperature_history: List[float] = []
        self.utilization_history: List[float] = []
        self.error_count: int = 0

        self.created_at = datetime.now()
        self.updated_at = datetime.now()

    def add_critical_issue(
        self,
        category: IssueCategory,
        severity: IssueSeverity,
        description: str,
        recommendation: str
    ):
        """Add a critical issue to the report"""
        self.critical_issues.append({
            "category": category,
            "severity": severity,
            "description": description,
            "recommendation": recommendation,
            "detected_at": datetime.now().isoformat()
        })
        self.updated_at = datetime.now()

    def add_warning(
        self,
        category: IssueCategory,
        description: str
    ):
        """Add a warning to the report"""
        self.warnings.append({
            "category": category,
            "description": description,
            "detected_at": datetime.now().isoformat()
        })
        self.updated_at = datetime.now()

    def add_recommendation(self, recommendation: str):
        """Add a recommendation"""
        if recommendation not in self.recommendations:
            self.recommendations.append(recommendation)
            self.updated_at = datetime.now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "report_id": self.report_id,
            "node_id": self.node_id,
            "gpu_id": self.gpu_id,
            "title": self.title,
            "generated_by": self.generated_by,
            "overall_status": self.overall_status,
            "health_score": self.health_score,
            "health_checks": self.health_checks,
            "stress_tests": self.stress_tests,
            "network_tests": self.network_tests,
            "critical_issues": self.critical_issues,
            "critical_issues_count": len(self.critical_issues),
            "warnings": self.warnings,
            "warnings_count": len(self.warnings),
            "recommendations": self.recommendations,
            "hardware_info": self.hardware_info,
            "driver_version": self.driver_version,
            "firmware_version": self.firmware_version,
            "error_count": self.error_count,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        }


class PredictiveMaintenanceAlert:
    """Predictive maintenance alert for potential failures"""

    def __init__(
        self,
        alert_id: str,
        node_id: str,
        gpu_id: Optional[int] = None
    ):
        self.alert_id = alert_id
        self.node_id = node_id
        self.gpu_id = gpu_id

        # Prediction
        self.failure_type: str = "unknown"  # thermal, memory, compute, power
        self.failure_probability: float = 0.0  # 0.0 to 1.0
        self.estimated_time_to_failure_hours: Optional[float] = None

        # Evidence
        self.indicators: List[Dict[str, Any]] = []
        self.trend_analysis: Dict[str, Any] = {}

        # Recommendations
        self.recommended_actions: List[str] = []
        self.urgency: IssueSeverity = IssueSeverity.LOW

        # Status
        self.acknowledged: bool = False
        self.resolved: bool = False

        self.created_at = datetime.now()
        self.updated_at = datetime.now()

    def add_indicator(
        self,
        metric: str,
        current_value: float,
        threshold: float,
        trend: str
    ):
        """Add an indicator for potential failure"""
        self.indicators.append({
            "metric": metric,
            "current_value": current_value,
            "threshold": threshold,
            "trend": trend,  # increasing, decreasing, stable
            "severity": self._calculate_indicator_severity(current_value, threshold)
        })
        self.updated_at = datetime.now()

    def _calculate_indicator_severity(
        self,
        current_value: float,
        threshold: float
    ) -> str:
        """Calculate severity based on how far from threshold"""
        ratio = current_value / threshold if threshold > 0 else 0
        if ratio >= 0.9:
            return "critical"
        elif ratio >= 0.75:
            return "high"
        elif ratio >= 0.5:
            return "medium"
        else:
            return "low"

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "alert_id": self.alert_id,
            "node_id": self.node_id,
            "gpu_id": self.gpu_id,
            "failure_type": self.failure_type,
            "failure_probability": self.failure_probability,
            "estimated_time_to_failure_hours": self.estimated_time_to_failure_hours,
            "indicators": self.indicators,
            "indicator_count": len(self.indicators),
            "trend_analysis": self.trend_analysis,
            "recommended_actions": self.recommended_actions,
            "urgency": self.urgency,
            "acknowledged": self.acknowledged,
            "resolved": self.resolved,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        }
