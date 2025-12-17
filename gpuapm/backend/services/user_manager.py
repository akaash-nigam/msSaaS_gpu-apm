"""
User Management Service
Handles users, organizations, teams, roles, and run approvals
"""
from typing import Dict, List, Optional
from datetime import datetime
import hashlib
import secrets
import logging

from models.user import (
    User, Organization, Team, RunApproval,
    UserRole, RunApprovalStatus
)

logger = logging.getLogger(__name__)


class UserManager:
    """Manages users, organizations, teams, and permissions"""

    def __init__(self):
        self.users: Dict[str, User] = {}
        self.organizations: Dict[str, Organization] = {}
        self.teams: Dict[str, Team] = {}
        self.run_approvals: Dict[str, RunApproval] = {}

        # Simple session management (in production, use JWT or similar)
        self.sessions: Dict[str, str] = {}  # session_token -> user_id

    # ========== Organization Management ==========

    def create_organization(
        self,
        org_id: str,
        name: str,
        plan: str = "standard",
        monthly_budget: Optional[float] = None
    ) -> Organization:
        """Create a new organization"""
        if org_id in self.organizations:
            raise ValueError(f"Organization {org_id} already exists")

        org = Organization(org_id, name, plan, monthly_budget)
        self.organizations[org_id] = org

        logger.info(f"Created organization: {org_id} ({name})")
        return org

    def get_organization(self, org_id: str) -> Optional[Organization]:
        """Get organization by ID"""
        return self.organizations.get(org_id)

    def get_all_organizations(self) -> List[Organization]:
        """Get all organizations"""
        return list(self.organizations.values())

    def update_organization_settings(
        self,
        org_id: str,
        require_run_approval: Optional[bool] = None,
        auto_approve_threshold: Optional[int] = None,
        monthly_budget: Optional[float] = None
    ):
        """Update organization settings"""
        org = self.get_organization(org_id)
        if not org:
            raise ValueError(f"Organization {org_id} not found")

        if require_run_approval is not None:
            org.require_run_approval = require_run_approval
        if auto_approve_threshold is not None:
            org.auto_approve_threshold = auto_approve_threshold
        if monthly_budget is not None:
            org.monthly_budget = monthly_budget

    # ========== Team Management ==========

    def create_team(
        self,
        team_id: str,
        name: str,
        organization_id: str,
        lead_user_id: Optional[str] = None,
        monthly_gpu_hours_quota: Optional[float] = None,
        monthly_budget: Optional[float] = None
    ) -> Team:
        """Create a new team"""
        if team_id in self.teams:
            raise ValueError(f"Team {team_id} already exists")

        if organization_id not in self.organizations:
            raise ValueError(f"Organization {organization_id} not found")

        team = Team(
            team_id, name, organization_id,
            lead_user_id, monthly_gpu_hours_quota, monthly_budget
        )
        self.teams[team_id] = team

        logger.info(f"Created team: {team_id} ({name}) in org {organization_id}")
        return team

    def get_team(self, team_id: str) -> Optional[Team]:
        """Get team by ID"""
        return self.teams.get(team_id)

    def get_teams_by_organization(self, org_id: str) -> List[Team]:
        """Get all teams in an organization"""
        return [t for t in self.teams.values() if t.organization_id == org_id]

    def get_user_teams(self, user_id: str) -> List[Team]:
        """Get all teams a user belongs to"""
        user = self.get_user(user_id)
        if not user:
            return []
        return [self.teams[tid] for tid in user.team_ids if tid in self.teams]

    # ========== User Management ==========

    def create_user(
        self,
        user_id: str,
        email: str,
        name: str,
        organization_id: str,
        password: str,
        role: UserRole = UserRole.MEMBER,
        team_ids: List[str] = None
    ) -> User:
        """Create a new user"""
        if user_id in self.users:
            raise ValueError(f"User {user_id} already exists")

        if organization_id not in self.organizations:
            raise ValueError(f"Organization {organization_id} not found")

        # Hash password (simple hash for demo - use bcrypt/argon2 in production)
        password_hash = hashlib.sha256(password.encode()).hexdigest()

        user = User(
            user_id, email, name, organization_id,
            role, team_ids, password_hash
        )
        self.users[user_id] = user

        logger.info(f"Created user: {user_id} ({email}) in org {organization_id}")
        return user

    def get_user(self, user_id: str) -> Optional[User]:
        """Get user by ID"""
        return self.users.get(user_id)

    def get_user_by_email(self, email: str) -> Optional[User]:
        """Get user by email"""
        for user in self.users.values():
            if user.email == email:
                return user
        return None

    def get_users_by_organization(self, org_id: str) -> List[User]:
        """Get all users in an organization"""
        return [u for u in self.users.values() if u.organization_id == org_id]

    def get_users_by_team(self, team_id: str) -> List[User]:
        """Get all users in a team"""
        return [u for u in self.users.values() if team_id in u.team_ids]

    def add_user_to_team(self, user_id: str, team_id: str):
        """Add user to a team"""
        user = self.get_user(user_id)
        if not user:
            raise ValueError(f"User {user_id} not found")

        team = self.get_team(team_id)
        if not team:
            raise ValueError(f"Team {team_id} not found")

        if team.organization_id != user.organization_id:
            raise ValueError("User and team must be in the same organization")

        if team_id not in user.team_ids:
            user.team_ids.append(team_id)

    def remove_user_from_team(self, user_id: str, team_id: str):
        """Remove user from a team"""
        user = self.get_user(user_id)
        if not user:
            raise ValueError(f"User {user_id} not found")

        if team_id in user.team_ids:
            user.team_ids.remove(team_id)

    def update_user_role(self, user_id: str, new_role: UserRole):
        """Update user's role"""
        user = self.get_user(user_id)
        if not user:
            raise ValueError(f"User {user_id} not found")

        user.role = new_role
        logger.info(f"Updated user {user_id} role to {new_role.value}")

    # ========== Authentication ==========

    def authenticate(self, email: str, password: str) -> Optional[str]:
        """Authenticate user and return session token"""
        user = self.get_user_by_email(email)
        if not user or not user.is_active:
            return None

        # Check password
        password_hash = hashlib.sha256(password.encode()).hexdigest()
        if password_hash != user.password_hash:
            return None

        # Create session
        session_token = secrets.token_urlsafe(32)
        self.sessions[session_token] = user.user_id
        user.last_login = datetime.now()

        logger.info(f"User {user.user_id} logged in")
        return session_token

    def logout(self, session_token: str):
        """Logout user"""
        if session_token in self.sessions:
            del self.sessions[session_token]

    def get_user_by_session(self, session_token: str) -> Optional[User]:
        """Get user from session token"""
        user_id = self.sessions.get(session_token)
        if user_id:
            return self.get_user(user_id)
        return None

    def check_permission(
        self,
        session_token: str,
        required_role: UserRole
    ) -> bool:
        """Check if session has required permission level"""
        user = self.get_user_by_session(session_token)
        if not user:
            return False
        return user.has_permission(required_role)

    # ========== Run Approval System ==========

    def create_run_approval(
        self,
        approval_id: str,
        run_id: str,
        requested_by: str,
        gpu_count: int,
        gpu_type: Optional[str] = None,
        estimated_duration_hours: Optional[float] = None,
        justification: Optional[str] = None
    ) -> RunApproval:
        """Create a run approval request"""
        user = self.get_user(requested_by)
        if not user:
            raise ValueError(f"User {requested_by} not found")

        org = self.get_organization(user.organization_id)
        if not org:
            raise ValueError(f"Organization {user.organization_id} not found")

        approval = RunApproval(
            approval_id, run_id, requested_by,
            gpu_count, gpu_type, estimated_duration_hours, justification
        )

        # Auto-approve if enabled and under threshold
        if org.auto_approve_threshold and gpu_count <= org.auto_approve_threshold:
            approval.status = RunApprovalStatus.AUTO_APPROVED
            approval.reviewed_at = datetime.now()
            logger.info(f"Run {run_id} auto-approved (under threshold)")

        self.run_approvals[approval_id] = approval
        logger.info(f"Created run approval request: {approval_id} for run {run_id}")
        return approval

    def approve_run(
        self,
        approval_id: str,
        reviewer_id: str,
        notes: Optional[str] = None
    ):
        """Approve a run request"""
        approval = self.run_approvals.get(approval_id)
        if not approval:
            raise ValueError(f"Approval {approval_id} not found")

        reviewer = self.get_user(reviewer_id)
        if not reviewer or not reviewer.can_approve_runs():
            raise ValueError("User does not have permission to approve runs")

        approval.approve(reviewer_id, notes)
        logger.info(f"Run {approval.run_id} approved by {reviewer_id}")

    def reject_run(
        self,
        approval_id: str,
        reviewer_id: str,
        reason: str
    ):
        """Reject a run request"""
        approval = self.run_approvals.get(approval_id)
        if not approval:
            raise ValueError(f"Approval {approval_id} not found")

        reviewer = self.get_user(reviewer_id)
        if not reviewer or not reviewer.can_approve_runs():
            raise ValueError("User does not have permission to reject runs")

        approval.reject(reviewer_id, reason)
        logger.info(f"Run {approval.run_id} rejected by {reviewer_id}")

    def get_pending_approvals(
        self,
        organization_id: Optional[str] = None
    ) -> List[RunApproval]:
        """Get pending approval requests"""
        approvals = [
            a for a in self.run_approvals.values()
            if a.status == RunApprovalStatus.PENDING_APPROVAL
        ]

        if organization_id:
            # Filter by organization
            org_users = self.get_users_by_organization(organization_id)
            org_user_ids = {u.user_id for u in org_users}
            approvals = [a for a in approvals if a.requested_by in org_user_ids]

        return sorted(approvals, key=lambda a: a.requested_at, reverse=True)

    def get_user_approvals(self, user_id: str) -> List[RunApproval]:
        """Get all approval requests by a user"""
        return [
            a for a in self.run_approvals.values()
            if a.requested_by == user_id
        ]

    # ========== Cost Tracking ==========

    def track_run_cost(
        self,
        user_id: str,
        team_id: Optional[str],
        cost: float,
        gpu_hours: float
    ):
        """Track cost for user, team, and organization"""
        user = self.get_user(user_id)
        if not user:
            return

        # Update user cost
        user.update_cost(cost, gpu_hours)

        # Update organization cost
        org = self.get_organization(user.organization_id)
        if org:
            org.update_cost(cost, gpu_hours)

        # Update team cost
        if team_id:
            team = self.get_team(team_id)
            if team:
                team.update_usage(cost, gpu_hours)

    def get_organization_billing_summary(self, org_id: str) -> Dict:
        """Get billing summary for an organization"""
        org = self.get_organization(org_id)
        if not org:
            raise ValueError(f"Organization {org_id} not found")

        teams = self.get_teams_by_organization(org_id)
        users = self.get_users_by_organization(org_id)

        return {
            'organization': org.to_dict(),
            'teams': [
                {
                    **team.to_dict(),
                    'member_count': len(self.get_users_by_team(team.team_id))
                }
                for team in teams
            ],
            'users': [
                {
                    'user_id': u.user_id,
                    'name': u.name,
                    'email': u.email,
                    'cost': u.current_month_cost,
                    'gpu_hours': u.current_month_gpu_hours
                }
                for u in users
            ],
            'summary': {
                'total_users': len(users),
                'total_teams': len(teams),
                'current_month_cost': org.current_month_cost,
                'budget_remaining': (org.monthly_budget - org.current_month_cost)
                    if org.monthly_budget else None
            }
        }
