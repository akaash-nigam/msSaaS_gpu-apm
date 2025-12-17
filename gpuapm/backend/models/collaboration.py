"""
Collaboration Models
Sharing, comments, tags, and team collaboration features
"""

from datetime import datetime
from typing import Dict, List, Optional, Any
from enum import Enum
import uuid


class SharePermission(str, Enum):
    """Permission levels for sharing"""
    VIEW = "view"
    COMMENT = "comment"
    EDIT = "edit"
    ADMIN = "admin"


class ResourceType(str, Enum):
    """Types of resources that can be shared"""
    RUN = "run"
    DASHBOARD = "dashboard"
    TEMPLATE = "template"
    EXPERIMENT = "experiment"
    REPORT = "report"


class CommentType(str, Enum):
    """Types of comments"""
    GENERAL = "general"
    QUESTION = "question"
    ISSUE = "issue"
    SUGGESTION = "suggestion"


class ReportFormat(str, Enum):
    """Report export formats"""
    PDF = "pdf"
    CSV = "csv"
    JSON = "json"
    HTML = "html"


class Share:
    """Share a resource with users or teams"""

    def __init__(
        self,
        share_id: str,
        resource_type: ResourceType,
        resource_id: str,
        shared_by: str,
        shared_with: str,  # user_id or team_id
        permission: SharePermission
    ):
        self.share_id = share_id
        self.resource_type = resource_type
        self.resource_id = resource_id
        self.shared_by = shared_by
        self.shared_with = shared_with
        self.permission = permission

        # Sharing options
        self.is_team_share: bool = False  # True if shared_with is a team
        self.expiration_date: Optional[datetime] = None
        self.message: Optional[str] = None

        # Tracking
        self.accessed_count: int = 0
        self.last_accessed_at: Optional[datetime] = None

        self.created_at = datetime.now()
        self.updated_at = datetime.now()

    def has_permission(self, required_permission: SharePermission) -> bool:
        """Check if share has required permission level"""
        permission_hierarchy = {
            SharePermission.VIEW: 1,
            SharePermission.COMMENT: 2,
            SharePermission.EDIT: 3,
            SharePermission.ADMIN: 4
        }

        current_level = permission_hierarchy.get(self.permission, 0)
        required_level = permission_hierarchy.get(required_permission, 0)

        return current_level >= required_level

    def is_expired(self) -> bool:
        """Check if share has expired"""
        if not self.expiration_date:
            return False
        return datetime.now() > self.expiration_date

    def record_access(self):
        """Record an access to this share"""
        self.accessed_count += 1
        self.last_accessed_at = datetime.now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "share_id": self.share_id,
            "resource_type": self.resource_type,
            "resource_id": self.resource_id,
            "shared_by": self.shared_by,
            "shared_with": self.shared_with,
            "permission": self.permission,
            "is_team_share": self.is_team_share,
            "expiration_date": self.expiration_date.isoformat() if self.expiration_date else None,
            "message": self.message,
            "accessed_count": self.accessed_count,
            "last_accessed_at": self.last_accessed_at.isoformat() if self.last_accessed_at else None,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "is_expired": self.is_expired()
        }


class Comment:
    """Comment on a resource"""

    def __init__(
        self,
        comment_id: str,
        resource_type: ResourceType,
        resource_id: str,
        user_id: str,
        content: str,
        comment_type: CommentType = CommentType.GENERAL
    ):
        self.comment_id = comment_id
        self.resource_type = resource_type
        self.resource_id = resource_id
        self.user_id = user_id
        self.content = content
        self.comment_type = comment_type

        # Threading
        self.parent_comment_id: Optional[str] = None
        self.replies: List[str] = []  # List of reply comment IDs

        # Status
        self.is_resolved: bool = False
        self.resolved_by: Optional[str] = None
        self.resolved_at: Optional[datetime] = None

        # Reactions
        self.reactions: Dict[str, int] = {}  # {emoji: count}

        # Mentions
        self.mentioned_users: List[str] = []

        # Metadata
        self.is_edited: bool = False
        self.edited_at: Optional[datetime] = None

        self.created_at = datetime.now()
        self.updated_at = datetime.now()

    def add_reply(self, reply_comment_id: str):
        """Add a reply to this comment"""
        if reply_comment_id not in self.replies:
            self.replies.append(reply_comment_id)

    def add_reaction(self, emoji: str):
        """Add a reaction to the comment"""
        self.reactions[emoji] = self.reactions.get(emoji, 0) + 1

    def resolve(self, user_id: str):
        """Mark comment as resolved"""
        self.is_resolved = True
        self.resolved_by = user_id
        self.resolved_at = datetime.now()

    def edit(self, new_content: str):
        """Edit comment content"""
        self.content = new_content
        self.is_edited = True
        self.edited_at = datetime.now()
        self.updated_at = datetime.now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "comment_id": self.comment_id,
            "resource_type": self.resource_type,
            "resource_id": self.resource_id,
            "user_id": self.user_id,
            "content": self.content,
            "comment_type": self.comment_type,
            "parent_comment_id": self.parent_comment_id,
            "replies": self.replies,
            "reply_count": len(self.replies),
            "is_resolved": self.is_resolved,
            "resolved_by": self.resolved_by,
            "resolved_at": self.resolved_at.isoformat() if self.resolved_at else None,
            "reactions": self.reactions,
            "mentioned_users": self.mentioned_users,
            "is_edited": self.is_edited,
            "edited_at": self.edited_at.isoformat() if self.edited_at else None,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        }


class Tag:
    """Tag for organizing resources"""

    def __init__(
        self,
        tag_id: str,
        name: str,
        color: str = "#3498db",
        created_by: Optional[str] = None
    ):
        self.tag_id = tag_id
        self.name = name
        self.color = color
        self.created_by = created_by

        # Tag metadata
        self.description: Optional[str] = None
        self.category: Optional[str] = None  # e.g., "project", "priority", "status"

        # Usage tracking
        self.usage_count: int = 0

        self.created_at = datetime.now()

    def increment_usage(self):
        """Increment usage count"""
        self.usage_count += 1

    def decrement_usage(self):
        """Decrement usage count"""
        if self.usage_count > 0:
            self.usage_count -= 1

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "tag_id": self.tag_id,
            "name": self.name,
            "color": self.color,
            "created_by": self.created_by,
            "description": self.description,
            "category": self.category,
            "usage_count": self.usage_count,
            "created_at": self.created_at.isoformat()
        }


class ResourceTag:
    """Association between a resource and a tag"""

    def __init__(
        self,
        resource_type: ResourceType,
        resource_id: str,
        tag_id: str,
        tagged_by: str
    ):
        self.resource_type = resource_type
        self.resource_id = resource_id
        self.tag_id = tag_id
        self.tagged_by = tagged_by
        self.tagged_at = datetime.now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "resource_type": self.resource_type,
            "resource_id": self.resource_id,
            "tag_id": self.tag_id,
            "tagged_by": self.tagged_by,
            "tagged_at": self.tagged_at.isoformat()
        }


class Bookmark:
    """Bookmark a resource for quick access"""

    def __init__(
        self,
        bookmark_id: str,
        user_id: str,
        resource_type: ResourceType,
        resource_id: str
    ):
        self.bookmark_id = bookmark_id
        self.user_id = user_id
        self.resource_type = resource_type
        self.resource_id = resource_id

        # Organization
        self.folder: Optional[str] = None
        self.notes: Optional[str] = None

        self.created_at = datetime.now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "bookmark_id": self.bookmark_id,
            "user_id": self.user_id,
            "resource_type": self.resource_type,
            "resource_id": self.resource_id,
            "folder": self.folder,
            "notes": self.notes,
            "created_at": self.created_at.isoformat()
        }


class Report:
    """Generated report"""

    def __init__(
        self,
        report_id: str,
        name: str,
        report_type: str,  # e.g., "run_summary", "cluster_health", "cost_analysis"
        format: ReportFormat,
        created_by: str
    ):
        self.report_id = report_id
        self.name = name
        self.report_type = report_type
        self.format = format
        self.created_by = created_by

        # Report configuration
        self.time_range_start: Optional[datetime] = None
        self.time_range_end: Optional[datetime] = None
        self.filters: Dict[str, Any] = {}

        # Report content
        self.data: Dict[str, Any] = {}
        self.file_path: Optional[str] = None
        self.file_size_bytes: Optional[int] = None

        # Scheduling
        self.is_scheduled: bool = False
        self.schedule_cron: Optional[str] = None  # Cron expression

        # Sharing
        self.is_public: bool = False
        self.shared_with: List[str] = []  # List of user/team IDs

        self.created_at = datetime.now()
        self.generated_at: Optional[datetime] = None

    def mark_generated(self, file_path: str, file_size: int):
        """Mark report as generated"""
        self.file_path = file_path
        self.file_size_bytes = file_size
        self.generated_at = datetime.now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "report_id": self.report_id,
            "name": self.name,
            "report_type": self.report_type,
            "format": self.format,
            "created_by": self.created_by,
            "time_range_start": self.time_range_start.isoformat() if self.time_range_start else None,
            "time_range_end": self.time_range_end.isoformat() if self.time_range_end else None,
            "filters": self.filters,
            "file_path": self.file_path,
            "file_size_bytes": self.file_size_bytes,
            "file_size_mb": round(self.file_size_bytes / 1024 / 1024, 2) if self.file_size_bytes else None,
            "is_scheduled": self.is_scheduled,
            "schedule_cron": self.schedule_cron,
            "is_public": self.is_public,
            "shared_with": self.shared_with,
            "created_at": self.created_at.isoformat(),
            "generated_at": self.generated_at.isoformat() if self.generated_at else None
        }


class Activity:
    """Activity feed entry"""

    def __init__(
        self,
        activity_id: str,
        user_id: str,
        action: str,  # e.g., "created", "shared", "commented", "tagged"
        resource_type: ResourceType,
        resource_id: str
    ):
        self.activity_id = activity_id
        self.user_id = user_id
        self.action = action
        self.resource_type = resource_type
        self.resource_id = resource_id

        # Context
        self.details: Dict[str, Any] = {}
        self.target_user_id: Optional[str] = None  # For "shared with" actions

        self.timestamp = datetime.now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "activity_id": self.activity_id,
            "user_id": self.user_id,
            "action": self.action,
            "resource_type": self.resource_type,
            "resource_id": self.resource_id,
            "details": self.details,
            "target_user_id": self.target_user_id,
            "timestamp": self.timestamp.isoformat()
        }
