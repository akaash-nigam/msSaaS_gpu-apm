"""
Health Checker Service
Automated health checks, stress tests, network tests, and predictive maintenance
"""

from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
import uuid
import random
from models.diagnostics import (
    HealthCheck, HealthStatus, StressTest, NetworkTest,
    DiagnosticReport, PredictiveMaintenanceAlert,
    IssueCategory, IssueSeverity
)


class HealthChecker:
    """Service for health checks and diagnostics"""

    def __init__(self):
        self.health_checks: Dict[str, HealthCheck] = {}
        self.stress_tests: Dict[str, StressTest] = {}
        self.network_tests: Dict[str, NetworkTest] = {}
        self.diagnostic_reports: Dict[str, DiagnosticReport] = {}
        self.maintenance_alerts: Dict[str, PredictiveMaintenanceAlert] = {}

        # Monitoring thresholds
        self.temperature_warning_threshold = 75.0
        self.temperature_critical_threshold = 85.0
        self.memory_warning_threshold = 90.0
        self.error_rate_threshold = 0.01

    # ============================================
    # HEALTH CHECKS
    # ============================================

    def run_health_check(
        self,
        node_id: str,
        gpu_id: Optional[int] = None,
        node_data: Optional[Dict] = None
    ) -> HealthCheck:
        """
        Run comprehensive health check on a node or specific GPU
        """
        check_id = str(uuid.uuid4())
        check = HealthCheck(check_id, node_id, gpu_id)

        start_time = datetime.now()

        if not node_data:
            # Node not available
            check.status = HealthStatus.FAILED
            check.add_issue("Node not reachable")
            check.health_score = 0.0
            self.health_checks[check_id] = check
            return check

        # Check system resources
        self._check_system_resources(check, node_data)

        # Check GPU if specified
        if gpu_id is not None and 'gpus' in node_data:
            if gpu_id < len(node_data['gpus']):
                self._check_gpu_health(check, node_data['gpus'][gpu_id])
            else:
                check.add_issue(f"GPU {gpu_id} not found")

        # Calculate metrics
        check.response_time_ms = (datetime.now() - start_time).total_seconds() * 1000
        check.duration_seconds = (datetime.now() - start_time).total_seconds()

        # Calculate overall health score
        check.calculate_health_score()

        # Update overall status based on health score
        if check.health_score >= 90:
            check.status = HealthStatus.HEALTHY
        elif check.health_score >= 70:
            check.status = HealthStatus.DEGRADED
        elif check.health_score >= 50:
            check.status = HealthStatus.WARNING
        else:
            check.status = HealthStatus.CRITICAL

        self.health_checks[check_id] = check
        return check

    def _check_system_resources(
        self,
        check: HealthCheck,
        node_data: Dict
    ):
        """Check system-level resources"""
        # CPU check
        cpu_usage = node_data.get('cpu_usage', 0)
        if cpu_usage > 95:
            check.cpu_status = HealthStatus.CRITICAL
            check.add_issue(f"CPU usage critically high: {cpu_usage}%")
        elif cpu_usage > 85:
            check.cpu_status = HealthStatus.WARNING
            check.add_warning(f"CPU usage high: {cpu_usage}%")

        # Memory check
        memory_used = node_data.get('memory_used_gb', 0)
        memory_total = node_data.get('memory_total_gb', 1)
        memory_percent = (memory_used / memory_total) * 100 if memory_total > 0 else 0

        if memory_percent > 95:
            check.memory_status = HealthStatus.CRITICAL
            check.add_issue(f"Memory usage critically high: {memory_percent:.1f}%")
        elif memory_percent > 85:
            check.memory_status = HealthStatus.WARNING
            check.add_warning(f"Memory usage high: {memory_percent:.1f}%")

        # Disk check
        disk_used = node_data.get('disk_used_gb', 0)
        disk_total = node_data.get('disk_total_gb', 1)
        disk_percent = (disk_used / disk_total) * 100 if disk_total > 0 else 0

        if disk_percent > 95:
            check.disk_status = HealthStatus.CRITICAL
            check.add_issue(f"Disk space critically low: {disk_percent:.1f}% used")
        elif disk_percent > 85:
            check.disk_status = HealthStatus.WARNING
            check.add_warning(f"Disk space low: {disk_percent:.1f}% used")

        # Network check (placeholder)
        network_status = node_data.get('network_status', 'healthy')
        if network_status != 'healthy':
            check.network_status = HealthStatus.WARNING
            check.add_warning("Network issues detected")

        # Uptime
        check.uptime_seconds = node_data.get('uptime_seconds', 0)

    def _check_gpu_health(
        self,
        check: HealthCheck,
        gpu_data: Dict
    ):
        """Check GPU-specific health"""
        check.gpu_status = HealthStatus.HEALTHY

        # Temperature
        temp = gpu_data.get('temperature', 0)
        check.gpu_temperature = temp
        if temp > self.temperature_critical_threshold:
            check.gpu_status = HealthStatus.CRITICAL
            check.add_issue(f"GPU temperature critically high: {temp}°C")
        elif temp > self.temperature_warning_threshold:
            check.gpu_status = HealthStatus.WARNING
            check.add_warning(f"GPU temperature high: {temp}°C")

        # Utilization
        util = gpu_data.get('utilization', 0)
        check.gpu_utilization = util

        # Memory
        mem_used = gpu_data.get('memory_used_mb', 0)
        mem_total = gpu_data.get('memory_total_mb', 1)
        mem_percent = (mem_used / mem_total) * 100 if mem_total > 0 else 0
        check.gpu_memory_used = mem_percent

        if mem_percent > self.memory_warning_threshold:
            check.add_warning(f"GPU memory usage high: {mem_percent:.1f}%")

        # Power
        check.gpu_power_draw = gpu_data.get('power_draw', 0)

        # Clock speed
        check.gpu_clock_speed = gpu_data.get('clock_speed', 0)

        # Error rate
        error_rate = gpu_data.get('error_rate', 0)
        if error_rate > self.error_rate_threshold:
            check.gpu_status = HealthStatus.WARNING
            check.add_warning(f"GPU error rate elevated: {error_rate}")

    def get_health_check(self, check_id: str) -> Optional[HealthCheck]:
        """Get health check by ID"""
        return self.health_checks.get(check_id)

    def get_recent_health_checks(
        self,
        node_id: Optional[str] = None,
        limit: int = 50
    ) -> List[HealthCheck]:
        """Get recent health checks, optionally filtered by node"""
        checks = list(self.health_checks.values())

        if node_id:
            checks = [c for c in checks if c.node_id == node_id]

        # Sort by timestamp descending
        checks.sort(key=lambda x: x.timestamp, reverse=True)

        return checks[:limit]

    # ============================================
    # STRESS TESTS
    # ============================================

    def start_stress_test(
        self,
        node_id: str,
        gpu_id: int,
        duration_seconds: int = 60,
        workload_type: str = "compute",
        intensity: float = 1.0
    ) -> StressTest:
        """Start a GPU stress test"""
        test_id = str(uuid.uuid4())
        test = StressTest(test_id, node_id, gpu_id, duration_seconds)
        test.workload_type = workload_type
        test.intensity = intensity
        test.start()

        self.stress_tests[test_id] = test

        # In a real implementation, this would launch an actual stress test
        # For now, we'll simulate completion
        return test

    def simulate_stress_test_completion(self, test_id: str, passed: bool = True):
        """Simulate stress test completion (for testing)"""
        test = self.stress_tests.get(test_id)
        if not test:
            return

        # Simulate results
        test.max_temperature = random.uniform(70, 90)
        test.avg_temperature = random.uniform(65, 85)
        test.max_power_draw = random.uniform(200, 350)
        test.avg_power_draw = random.uniform(180, 320)
        test.max_utilization = random.uniform(95, 100)
        test.avg_utilization = random.uniform(90, 98)
        test.compute_throughput_gflops = random.uniform(15, 25)
        test.memory_bandwidth_gbps = random.uniform(500, 900)

        # Check for failures
        if test.max_temperature > 90:
            test.issues.append("Temperature exceeded safe limits")
            passed = False

        if random.random() < 0.1:  # 10% chance of memory errors
            test.memory_errors = random.randint(1, 5)
            test.issues.append(f"Memory errors detected: {test.memory_errors}")
            passed = False

        test.complete(passed)

    def get_stress_test(self, test_id: str) -> Optional[StressTest]:
        """Get stress test by ID"""
        return self.stress_tests.get(test_id)

    def get_stress_tests(
        self,
        node_id: Optional[str] = None,
        gpu_id: Optional[int] = None,
        status: Optional[str] = None,
        limit: int = 50
    ) -> List[StressTest]:
        """Get stress tests with optional filters"""
        tests = list(self.stress_tests.values())

        if node_id:
            tests = [t for t in tests if t.node_id == node_id]
        if gpu_id is not None:
            tests = [t for t in tests if t.gpu_id == gpu_id]
        if status:
            tests = [t for t in tests if t.status == status]

        tests.sort(key=lambda x: x.created_at, reverse=True)
        return tests[:limit]

    # ============================================
    # NETWORK TESTS
    # ============================================

    def run_network_test(
        self,
        source_node_id: str,
        target_node_id: str
    ) -> NetworkTest:
        """Run network connectivity and bandwidth test"""
        test_id = str(uuid.uuid4())
        test = NetworkTest(test_id, source_node_id, target_node_id)
        test.status = "running"
        test.started_at = datetime.now()

        # Simulate test execution
        # In real implementation, this would use ping, iperf, etc.
        test.reachable = random.random() > 0.05  # 95% success rate
        test.latency_ms = random.uniform(0.5, 5.0) if test.reachable else None
        test.packet_loss_percent = random.uniform(0, 2.0) if test.reachable else 100.0
        test.bandwidth_mbps = random.uniform(800, 10000) if test.reachable else None
        test.upload_mbps = random.uniform(800, 10000) if test.reachable else None
        test.download_mbps = random.uniform(800, 10000) if test.reachable else None

        if not test.reachable:
            test.issues.append("Target node unreachable")
        elif test.latency_ms and test.latency_ms > 10:
            test.issues.append(f"High latency: {test.latency_ms:.2f}ms")
        elif test.packet_loss_percent and test.packet_loss_percent > 1:
            test.issues.append(f"Packet loss: {test.packet_loss_percent:.2f}%")

        test.status = "completed"
        test.completed_at = datetime.now()

        self.network_tests[test_id] = test
        return test

    def get_network_test(self, test_id: str) -> Optional[NetworkTest]:
        """Get network test by ID"""
        return self.network_tests.get(test_id)

    def get_network_tests(
        self,
        node_id: Optional[str] = None,
        limit: int = 50
    ) -> List[NetworkTest]:
        """Get network tests"""
        tests = list(self.network_tests.values())

        if node_id:
            tests = [t for t in tests if t.source_node_id == node_id or t.target_node_id == node_id]

        tests.sort(key=lambda x: x.created_at, reverse=True)
        return tests[:limit]

    # ============================================
    # DIAGNOSTIC REPORTS
    # ============================================

    def generate_diagnostic_report(
        self,
        node_id: str,
        gpu_id: Optional[int] = None,
        node_data: Optional[Dict] = None
    ) -> DiagnosticReport:
        """Generate comprehensive diagnostic report"""
        report_id = str(uuid.uuid4())
        report = DiagnosticReport(report_id, node_id, gpu_id)

        if gpu_id is not None:
            report.title = f"Diagnostic Report: Node {node_id} GPU {gpu_id}"
        else:
            report.title = f"Diagnostic Report: Node {node_id}"

        # Run health check
        health_check = self.run_health_check(node_id, gpu_id, node_data)
        report.health_checks.append(health_check.check_id)
        report.overall_status = health_check.status
        report.health_score = health_check.health_score

        # Add issues and warnings from health check
        for issue in health_check.issues:
            report.add_critical_issue(
                IssueCategory.HARDWARE,
                IssueSeverity.HIGH,
                issue,
                "Investigate and resolve the issue immediately"
            )

        for warning in health_check.warnings:
            report.add_warning(IssueCategory.HARDWARE, warning)

        # Hardware info
        if node_data:
            report.hardware_info = {
                "cpu_cores": node_data.get("cpu_cores", 0),
                "memory_total_gb": node_data.get("memory_total_gb", 0),
                "disk_total_gb": node_data.get("disk_total_gb", 0),
                "gpu_count": len(node_data.get("gpus", []))
            }

            if gpu_id is not None and 'gpus' in node_data and gpu_id < len(node_data['gpus']):
                gpu = node_data['gpus'][gpu_id]
                report.hardware_info["gpu_model"] = gpu.get("model", "Unknown")
                report.hardware_info["gpu_memory_mb"] = gpu.get("memory_total_mb", 0)
                report.driver_version = gpu.get("driver_version", "Unknown")

        # Add recommendations
        if report.health_score < 70:
            report.add_recommendation("Schedule maintenance window to address issues")
        if report.health_score < 50:
            report.add_recommendation("Consider taking node offline for repairs")

        self.diagnostic_reports[report_id] = report
        return report

    def get_diagnostic_report(self, report_id: str) -> Optional[DiagnosticReport]:
        """Get diagnostic report by ID"""
        return self.diagnostic_reports.get(report_id)

    def get_diagnostic_reports(
        self,
        node_id: Optional[str] = None,
        limit: int = 50
    ) -> List[DiagnosticReport]:
        """Get diagnostic reports"""
        reports = list(self.diagnostic_reports.values())

        if node_id:
            reports = [r for r in reports if r.node_id == node_id]

        reports.sort(key=lambda x: x.created_at, reverse=True)
        return reports[:limit]

    # ============================================
    # PREDICTIVE MAINTENANCE
    # ============================================

    def analyze_predictive_maintenance(
        self,
        node_id: str,
        gpu_id: Optional[int] = None,
        historical_data: Optional[List[Dict]] = None
    ) -> Optional[PredictiveMaintenanceAlert]:
        """
        Analyze trends and predict potential failures
        """
        alert_id = str(uuid.uuid4())
        alert = PredictiveMaintenanceAlert(alert_id, node_id, gpu_id)

        if not historical_data or len(historical_data) < 10:
            # Not enough data for prediction
            return None

        # Analyze temperature trends
        temps = [d.get('temperature', 0) for d in historical_data[-20:]]
        if len(temps) >= 10:
            avg_temp = sum(temps) / len(temps)
            temp_trend = (temps[-1] - temps[0]) / len(temps)  # Temperature change per sample

            if avg_temp > 80 and temp_trend > 0.5:
                alert.failure_type = "thermal"
                alert.failure_probability = min(0.8, (avg_temp - 70) / 20)
                alert.estimated_time_to_failure_hours = 48.0
                alert.add_indicator("temperature", avg_temp, 85.0, "increasing")
                alert.urgency = IssueSeverity.HIGH
                alert.recommended_actions.append("Inspect cooling system")
                alert.recommended_actions.append("Clean dust from fans and heatsinks")

        # Analyze memory errors
        error_counts = [d.get('error_count', 0) for d in historical_data[-20:]]
        if len(error_counts) >= 10:
            recent_errors = sum(error_counts[-5:])
            if recent_errors > 5:
                alert.failure_type = "memory"
                alert.failure_probability = min(0.7, recent_errors / 20)
                alert.estimated_time_to_failure_hours = 72.0
                alert.add_indicator("memory_errors", recent_errors, 10, "increasing")
                alert.urgency = IssueSeverity.MEDIUM
                alert.recommended_actions.append("Run memory diagnostics")
                alert.recommended_actions.append("Consider GPU replacement if errors persist")

        # Analyze power consumption
        power_draws = [d.get('power_draw', 0) for d in historical_data[-20:]]
        if len(power_draws) >= 10:
            avg_power = sum(power_draws) / len(power_draws)
            if avg_power > 300:  # High power draw threshold
                alert.add_indicator("power_draw", avg_power, 350, "stable")

        # Only create alert if we detected something
        if alert.failure_probability > 0.3:
            self.maintenance_alerts[alert_id] = alert
            return alert

        return None

    def get_maintenance_alert(self, alert_id: str) -> Optional[PredictiveMaintenanceAlert]:
        """Get maintenance alert by ID"""
        return self.maintenance_alerts.get(alert_id)

    def get_maintenance_alerts(
        self,
        node_id: Optional[str] = None,
        resolved: bool = False,
        limit: int = 50
    ) -> List[PredictiveMaintenanceAlert]:
        """Get maintenance alerts"""
        alerts = list(self.maintenance_alerts.values())

        if node_id:
            alerts = [a for a in alerts if a.node_id == node_id]

        alerts = [a for a in alerts if a.resolved == resolved]

        alerts.sort(key=lambda x: x.failure_probability, reverse=True)
        return alerts[:limit]

    def acknowledge_maintenance_alert(self, alert_id: str) -> bool:
        """Acknowledge a maintenance alert"""
        alert = self.maintenance_alerts.get(alert_id)
        if alert:
            alert.acknowledged = True
            alert.updated_at = datetime.now()
            return True
        return False

    def resolve_maintenance_alert(self, alert_id: str) -> bool:
        """Resolve a maintenance alert"""
        alert = self.maintenance_alerts.get(alert_id)
        if alert:
            alert.resolved = True
            alert.updated_at = datetime.now()
            return True
        return False

    # ============================================
    # STATISTICS
    # ============================================

    def get_health_statistics(self) -> Dict[str, Any]:
        """Get overall health statistics"""
        recent_checks = self.get_recent_health_checks(limit=100)

        if not recent_checks:
            return {
                "total_checks": 0,
                "avg_health_score": 0,
                "healthy_nodes": 0,
                "warning_nodes": 0,
                "critical_nodes": 0
            }

        total_checks = len(recent_checks)
        avg_score = sum(c.health_score for c in recent_checks) / total_checks

        healthy = sum(1 for c in recent_checks if c.status == HealthStatus.HEALTHY)
        warning = sum(1 for c in recent_checks if c.status in [HealthStatus.WARNING, HealthStatus.DEGRADED])
        critical = sum(1 for c in recent_checks if c.status in [HealthStatus.CRITICAL, HealthStatus.FAILED])

        return {
            "total_checks": total_checks,
            "avg_health_score": round(avg_score, 2),
            "healthy_nodes": healthy,
            "warning_nodes": warning,
            "critical_nodes": critical
        }
