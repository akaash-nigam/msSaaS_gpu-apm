"""
Enhanced Monitoring Models
Custom dashboards, alerts, and real-time monitoring
"""

from datetime import datetime
from typing import Dict, List, Optional, Any
from enum import Enum
import uuid


class MetricType(str, Enum):
    """Types of metrics to monitor"""
    GPU_UTILIZATION = "gpu_utilization"
    GPU_MEMORY = "gpu_memory"
    GPU_TEMPERATURE = "gpu_temperature"
    GPU_POWER = "gpu_power"
    CPU_UTILIZATION = "cpu_utilization"
    RAM_USAGE = "ram_usage"
    NETWORK_IO = "network_io"
    DISK_IO = "disk_io"
    TRAINING_LOSS = "training_loss"
    TRAINING_ACCURACY = "training_accuracy"
    THROUGHPUT = "throughput"
    COST_BURN_RATE = "cost_burn_rate"


class AlertSeverity(str, Enum):
    """Alert severity levels"""
    INFO = "info"
    WARNING = "warning"
    ERROR = "error"
    CRITICAL = "critical"


class AlertStatus(str, Enum):
    """Alert status"""
    ACTIVE = "active"
    ACKNOWLEDGED = "acknowledged"
    RESOLVED = "resolved"


class WidgetType(str, Enum):
    """Dashboard widget types"""
    LINE_CHART = "line_chart"
    BAR_CHART = "bar_chart"
    GAUGE = "gauge"
    NUMBER = "number"
    TABLE = "table"
    HEATMAP = "heatmap"
    LOG_STREAM = "log_stream"


class DashboardWidget:
    """Widget for custom dashboard"""

    def __init__(
        self,
        widget_id: str,
        title: str,
        widget_type: WidgetType,
        metric_type: MetricType,
        position: Dict[str, int]  # {x, y, width, height}
    ):
        self.widget_id = widget_id
        self.title = title
        self.widget_type = widget_type
        self.metric_type = metric_type
        self.position = position

        # Widget configuration
        self.refresh_interval_seconds: int = 5
        self.time_range_hours: int = 1
        self.filters: Dict[str, Any] = {}

        # Visualization options
        self.options: Dict[str, Any] = {
            "show_legend": True,
            "show_grid": True,
            "color_scheme": "default"
        }

        self.created_at = datetime.now()
        self.updated_at = datetime.now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "widget_id": self.widget_id,
            "title": self.title,
            "widget_type": self.widget_type,
            "metric_type": self.metric_type,
            "position": self.position,
            "refresh_interval_seconds": self.refresh_interval_seconds,
            "time_range_hours": self.time_range_hours,
            "filters": self.filters,
            "options": self.options,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        }


class CustomDashboard:
    """Custom monitoring dashboard"""

    def __init__(
        self,
        dashboard_id: str,
        name: str,
        created_by: Optional[str] = None,
        description: Optional[str] = None
    ):
        self.dashboard_id = dashboard_id
        self.name = name
        self.created_by = created_by
        self.description = description

        self.widgets: List[DashboardWidget] = []
        self.is_default: bool = False
        self.is_public: bool = False

        self.created_at = datetime.now()
        self.updated_at = datetime.now()

    def add_widget(self, widget: DashboardWidget):
        """Add widget to dashboard"""
        self.widgets.append(widget)
        self.updated_at = datetime.now()

    def remove_widget(self, widget_id: str) -> bool:
        """Remove widget from dashboard"""
        original_length = len(self.widgets)
        self.widgets = [w for w in self.widgets if w.widget_id != widget_id]
        if len(self.widgets) < original_length:
            self.updated_at = datetime.now()
            return True
        return False

    def get_widget(self, widget_id: str) -> Optional[DashboardWidget]:
        """Get widget by ID"""
        for widget in self.widgets:
            if widget.widget_id == widget_id:
                return widget
        return None

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "dashboard_id": self.dashboard_id,
            "name": self.name,
            "created_by": self.created_by,
            "description": self.description,
            "widgets": [w.to_dict() for w in self.widgets],
            "is_default": self.is_default,
            "is_public": self.is_public,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "widget_count": len(self.widgets)
        }


class AlertRule:
    """Alert rule for monitoring"""

    def __init__(
        self,
        rule_id: str,
        name: str,
        metric_type: MetricType,
        condition: str,  # e.g., "greater_than", "less_than", "equals"
        threshold: float,
        severity: AlertSeverity = AlertSeverity.WARNING
    ):
        self.rule_id = rule_id
        self.name = name
        self.metric_type = metric_type
        self.condition = condition
        self.threshold = threshold
        self.severity = severity

        # Rule configuration
        self.enabled: bool = True
        self.duration_minutes: int = 5  # Alert if condition persists for this long
        self.cooldown_minutes: int = 15  # Don't re-alert within this period

        # Notification settings
        self.notify_email: bool = False
        self.notify_slack: bool = False
        self.notify_webhook: bool = False
        self.notification_urls: List[str] = []

        # Scope
        self.node_ids: List[str] = []  # Empty = all nodes
        self.run_ids: List[str] = []   # Empty = all runs

        # Tracking
        self.last_triggered_at: Optional[datetime] = None
        self.trigger_count: int = 0

        self.created_at = datetime.now()
        self.updated_at = datetime.now()

    def should_trigger(self, value: float) -> bool:
        """Check if alert should trigger based on condition"""
        if not self.enabled:
            return False

        if self.condition == "greater_than":
            return value > self.threshold
        elif self.condition == "less_than":
            return value < self.threshold
        elif self.condition == "equals":
            return abs(value - self.threshold) < 0.001
        elif self.condition == "greater_than_or_equal":
            return value >= self.threshold
        elif self.condition == "less_than_or_equal":
            return value <= self.threshold

        return False

    def is_in_cooldown(self) -> bool:
        """Check if rule is in cooldown period"""
        if not self.last_triggered_at:
            return False

        minutes_since_trigger = (datetime.now() - self.last_triggered_at).seconds / 60
        return minutes_since_trigger < self.cooldown_minutes

    def trigger(self):
        """Mark rule as triggered"""
        self.last_triggered_at = datetime.now()
        self.trigger_count += 1

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "rule_id": self.rule_id,
            "name": self.name,
            "metric_type": self.metric_type,
            "condition": self.condition,
            "threshold": self.threshold,
            "severity": self.severity,
            "enabled": self.enabled,
            "duration_minutes": self.duration_minutes,
            "cooldown_minutes": self.cooldown_minutes,
            "notify_email": self.notify_email,
            "notify_slack": self.notify_slack,
            "notify_webhook": self.notify_webhook,
            "notification_urls": self.notification_urls,
            "node_ids": self.node_ids,
            "run_ids": self.run_ids,
            "last_triggered_at": self.last_triggered_at.isoformat() if self.last_triggered_at else None,
            "trigger_count": self.trigger_count,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        }


class Alert:
    """Active alert instance"""

    def __init__(
        self,
        alert_id: str,
        rule_id: str,
        rule_name: str,
        severity: AlertSeverity,
        message: str
    ):
        self.alert_id = alert_id
        self.rule_id = rule_id
        self.rule_name = rule_name
        self.severity = severity
        self.message = message

        # Context
        self.node_id: Optional[str] = None
        self.run_id: Optional[str] = None
        self.metric_value: Optional[float] = None

        # Status tracking
        self.status: AlertStatus = AlertStatus.ACTIVE
        self.acknowledged_by: Optional[str] = None
        self.acknowledged_at: Optional[datetime] = None
        self.resolved_at: Optional[datetime] = None
        self.resolution_notes: Optional[str] = None

        self.created_at = datetime.now()

    def acknowledge(self, user_id: str):
        """Acknowledge the alert"""
        self.status = AlertStatus.ACKNOWLEDGED
        self.acknowledged_by = user_id
        self.acknowledged_at = datetime.now()

    def resolve(self, notes: Optional[str] = None):
        """Resolve the alert"""
        self.status = AlertStatus.RESOLVED
        self.resolved_at = datetime.now()
        self.resolution_notes = notes

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "alert_id": self.alert_id,
            "rule_id": self.rule_id,
            "rule_name": self.rule_name,
            "severity": self.severity,
            "message": self.message,
            "node_id": self.node_id,
            "run_id": self.run_id,
            "metric_value": self.metric_value,
            "status": self.status,
            "acknowledged_by": self.acknowledged_by,
            "acknowledged_at": self.acknowledged_at.isoformat() if self.acknowledged_at else None,
            "resolved_at": self.resolved_at.isoformat() if self.resolved_at else None,
            "resolution_notes": self.resolution_notes,
            "created_at": self.created_at.isoformat()
        }


class LogEntry:
    """Log entry for streaming"""

    def __init__(
        self,
        log_id: str,
        source_type: str,  # "node", "run", "system"
        source_id: str,
        level: str,  # "debug", "info", "warning", "error"
        message: str
    ):
        self.log_id = log_id
        self.source_type = source_type
        self.source_id = source_id
        self.level = level
        self.message = message

        self.timestamp = datetime.now()
        self.metadata: Dict[str, Any] = {}

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "log_id": self.log_id,
            "source_type": self.source_type,
            "source_id": self.source_id,
            "level": self.level,
            "message": self.message,
            "timestamp": self.timestamp.isoformat(),
            "metadata": self.metadata
        }
