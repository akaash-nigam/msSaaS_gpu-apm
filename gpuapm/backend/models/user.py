"""
User, Organization, Team, and Role Models
Multi-tenant user management with RBAC
"""
from enum import Enum
from datetime import datetime
from typing import Optional, List, Dict


class UserRole(str, Enum):
    """User roles with hierarchical permissions"""
    SUPER_ADMIN = "super_admin"      # Platform admin (all organizations)
    ORG_ADMIN = "org_admin"          # Organization administrator
    TEAM_LEAD = "team_lead"          # Team leader/manager
    MEMBER = "member"                # Regular team member
    VIEWER = "viewer"                # Read-only access


class RunApprovalStatus(str, Enum):
    """Run approval workflow statuses"""
    PENDING_APPROVAL = "pending_approval"
    APPROVED = "approved"
    REJECTED = "rejected"
    AUTO_APPROVED = "auto_approved"


class User:
    """User with authentication and authorization"""

    def __init__(
        self,
        user_id: str,
        email: str,
        name: str,
        organization_id: str,
        role: UserRole = UserRole.MEMBER,
        team_ids: List[str] = None,
        password_hash: Optional[str] = None,
        is_active: bool = True
    ):
        self.user_id = user_id
        self.email = email
        self.name = name
        self.organization_id = organization_id
        self.role = role
        self.team_ids = team_ids or []
        self.password_hash = password_hash
        self.is_active = is_active
        self.created_at = datetime.now()
        self.last_login = None

        # Cost tracking
        self.total_cost = 0.0
        self.gpu_hours = 0.0
        self.current_month_cost = 0.0
        self.current_month_gpu_hours = 0.0

    def has_permission(self, required_role: UserRole) -> bool:
        """Check if user has required role level"""
        role_hierarchy = {
            UserRole.SUPER_ADMIN: 5,
            UserRole.ORG_ADMIN: 4,
            UserRole.TEAM_LEAD: 3,
            UserRole.MEMBER: 2,
            UserRole.VIEWER: 1
        }
        return role_hierarchy.get(self.role, 0) >= role_hierarchy.get(required_role, 0)

    def can_approve_runs(self) -> bool:
        """Check if user can approve run requests"""
        return self.role in [UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.TEAM_LEAD]

    def update_cost(self, cost: float, gpu_hours: float):
        """Update user's cost tracking"""
        self.total_cost += cost
        self.gpu_hours += gpu_hours
        self.current_month_cost += cost
        self.current_month_gpu_hours += gpu_hours

    def to_dict(self) -> Dict:
        """Convert user to dictionary"""
        return {
            'user_id': self.user_id,
            'email': self.email,
            'name': self.name,
            'organization_id': self.organization_id,
            'role': self.role.value,
            'team_ids': self.team_ids,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat(),
            'last_login': self.last_login.isoformat() if self.last_login else None,
            'cost': {
                'total_cost': self.total_cost,
                'gpu_hours': self.gpu_hours,
                'current_month_cost': self.current_month_cost,
                'current_month_gpu_hours': self.current_month_gpu_hours
            }
        }


class Organization:
    """Organization/Company with multiple teams"""

    def __init__(
        self,
        org_id: str,
        name: str,
        plan: str = "standard",
        monthly_budget: Optional[float] = None
    ):
        self.org_id = org_id
        self.name = name
        self.plan = plan  # free, standard, enterprise
        self.monthly_budget = monthly_budget
        self.created_at = datetime.now()

        # Cost tracking
        self.total_cost = 0.0
        self.current_month_cost = 0.0
        self.gpu_hours = 0.0

        # Settings
        self.require_run_approval = True  # Runs need approval before starting
        self.auto_approve_threshold = None  # Auto-approve runs under N GPUs

    def is_over_budget(self) -> bool:
        """Check if organization is over monthly budget"""
        if self.monthly_budget is None:
            return False
        return self.current_month_cost >= self.monthly_budget

    def update_cost(self, cost: float, gpu_hours: float):
        """Update organization cost tracking"""
        self.total_cost += cost
        self.current_month_cost += cost
        self.gpu_hours += gpu_hours

    def to_dict(self) -> Dict:
        """Convert organization to dictionary"""
        return {
            'org_id': self.org_id,
            'name': self.name,
            'plan': self.plan,
            'monthly_budget': self.monthly_budget,
            'created_at': self.created_at.isoformat(),
            'cost': {
                'total_cost': self.total_cost,
                'current_month_cost': self.current_month_cost,
                'gpu_hours': self.gpu_hours,
                'is_over_budget': self.is_over_budget()
            },
            'settings': {
                'require_run_approval': self.require_run_approval,
                'auto_approve_threshold': self.auto_approve_threshold
            }
        }


class Team:
    """Team within an organization with quotas and budgets"""

    def __init__(
        self,
        team_id: str,
        name: str,
        organization_id: str,
        lead_user_id: Optional[str] = None,
        monthly_gpu_hours_quota: Optional[float] = None,
        monthly_budget: Optional[float] = None
    ):
        self.team_id = team_id
        self.name = name
        self.organization_id = organization_id
        self.lead_user_id = lead_user_id
        self.monthly_gpu_hours_quota = monthly_gpu_hours_quota
        self.monthly_budget = monthly_budget
        self.created_at = datetime.now()

        # Usage tracking
        self.current_month_gpu_hours = 0.0
        self.current_month_cost = 0.0
        self.total_gpu_hours = 0.0
        self.total_cost = 0.0

    def is_over_quota(self) -> bool:
        """Check if team is over GPU hours quota"""
        if self.monthly_gpu_hours_quota is None:
            return False
        return self.current_month_gpu_hours >= self.monthly_gpu_hours_quota

    def is_over_budget(self) -> bool:
        """Check if team is over monthly budget"""
        if self.monthly_budget is None:
            return False
        return self.current_month_cost >= self.monthly_budget

    def get_quota_remaining(self) -> Optional[float]:
        """Get remaining GPU hours quota"""
        if self.monthly_gpu_hours_quota is None:
            return None
        return max(0, self.monthly_gpu_hours_quota - self.current_month_gpu_hours)

    def update_usage(self, cost: float, gpu_hours: float):
        """Update team usage tracking"""
        self.current_month_cost += cost
        self.current_month_gpu_hours += gpu_hours
        self.total_cost += cost
        self.total_gpu_hours += gpu_hours

    def to_dict(self) -> Dict:
        """Convert team to dictionary"""
        return {
            'team_id': self.team_id,
            'name': self.name,
            'organization_id': self.organization_id,
            'lead_user_id': self.lead_user_id,
            'quotas': {
                'monthly_gpu_hours_quota': self.monthly_gpu_hours_quota,
                'monthly_budget': self.monthly_budget,
                'quota_remaining': self.get_quota_remaining(),
                'is_over_quota': self.is_over_quota(),
                'is_over_budget': self.is_over_budget()
            },
            'usage': {
                'current_month_gpu_hours': self.current_month_gpu_hours,
                'current_month_cost': self.current_month_cost,
                'total_gpu_hours': self.total_gpu_hours,
                'total_cost': self.total_cost
            },
            'created_at': self.created_at.isoformat()
        }


class RunApproval:
    """Run approval request and workflow"""

    def __init__(
        self,
        approval_id: str,
        run_id: str,
        requested_by: str,
        gpu_count: int,
        gpu_type: Optional[str] = None,
        estimated_duration_hours: Optional[float] = None,
        justification: Optional[str] = None
    ):
        self.approval_id = approval_id
        self.run_id = run_id
        self.requested_by = requested_by
        self.gpu_count = gpu_count
        self.gpu_type = gpu_type
        self.estimated_duration_hours = estimated_duration_hours
        self.justification = justification

        self.status = RunApprovalStatus.PENDING_APPROVAL
        self.requested_at = datetime.now()
        self.reviewed_by: Optional[str] = None
        self.reviewed_at: Optional[datetime] = None
        self.review_notes: Optional[str] = None

    def approve(self, reviewer_id: str, notes: Optional[str] = None):
        """Approve the run request"""
        self.status = RunApprovalStatus.APPROVED
        self.reviewed_by = reviewer_id
        self.reviewed_at = datetime.now()
        self.review_notes = notes

    def reject(self, reviewer_id: str, reason: str):
        """Reject the run request"""
        self.status = RunApprovalStatus.REJECTED
        self.reviewed_by = reviewer_id
        self.reviewed_at = datetime.now()
        self.review_notes = reason

    def to_dict(self) -> Dict:
        """Convert approval to dictionary"""
        return {
            'approval_id': self.approval_id,
            'run_id': self.run_id,
            'requested_by': self.requested_by,
            'gpu_count': self.gpu_count,
            'gpu_type': self.gpu_type,
            'estimated_duration_hours': self.estimated_duration_hours,
            'justification': self.justification,
            'status': self.status.value,
            'requested_at': self.requested_at.isoformat(),
            'reviewed_by': self.reviewed_by,
            'reviewed_at': self.reviewed_at.isoformat() if self.reviewed_at else None,
            'review_notes': self.review_notes
        }
