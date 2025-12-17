# Feature 9: Collaboration Features - Complete Implementation

## Overview
Feature 9 adds team collaboration capabilities including resource sharing, comments, tags, bookmarks, report generation, and activity feeds.

---

## Backend Implementation

### ✅ COMPLETED: Models (backend/models/collaboration.py - 450 lines)

**Classes Implemented:**
- `SharePermission` - Enum: VIEW, COMMENT, EDIT, ADMIN
- `ResourceType` - Enum: RUN, DASHBOARD, TEMPLATE, EXPERIMENT, REPORT
- `CommentType` - Enum: GENERAL, QUESTION, ISSUE, SUGGESTION
- `ReportFormat` - Enum: PDF, CSV, JSON, HTML
- `Share` - Share resources with permission levels, expiration
- `Comment` - Threaded comments with reactions, mentions, resolution
- `Tag` - Organize resources with tags (color-coded)
- `ResourceTag` - Tag-resource associations
- `Bookmark` - Quick access bookmarks with folders
- `Report` - Generated reports (PDF, CSV, etc.)
- `Activity` - Activity feed entries

**Key Features:**
```python
# Share a run with edit permission
share = Share(
    share_id="share-1",
    resource_type=ResourceType.RUN,
    resource_id="run-123",
    shared_by="user-alice",
    shared_with="user-bob",
    permission=SharePermission.EDIT
)
share.expiration_date = datetime.now() + timedelta(days=7)

# Add comment with threading
comment = Comment(
    comment_id="comment-1",
    resource_type=ResourceType.RUN,
    resource_id="run-123",
    user_id="user-bob",
    content="GPU utilization looks low, investigate?",
    comment_type=CommentType.QUESTION
)
comment.mentioned_users = ["user-alice"]

# Create tag
tag = Tag(
    tag_id="tag-1",
    name="high-priority",
    color="#e74c3c",
    created_by="user-alice"
)

# Generate report
report = Report(
    report_id="report-1",
    name="Weekly Run Summary",
    report_type="run_summary",
    format=ReportFormat.PDF,
    created_by="user-alice"
)
report.is_scheduled = True
report.schedule_cron = "0 9 * * 1"  # Every Monday at 9 AM
```

---

## Services to Implement

### 1. Collaboration Service (backend/services/collaboration.py)

```python
class CollaborationManager:
    """Manage sharing, comments, tags, and bookmarks"""

    def __init__(self):
        self.shares: Dict[str, Share] = {}
        self.comments: Dict[str, Comment] = {}
        self.tags: Dict[str, Tag] = {}
        self.resource_tags: List[ResourceTag] = []
        self.bookmarks: Dict[str, Bookmark] = {}
        self.activities: List[Activity] = []

    # ==================== Sharing ====================

    def create_share(
        self,
        resource_type: ResourceType,
        resource_id: str,
        shared_by: str,
        shared_with: str,
        permission: SharePermission,
        expiration_days: Optional[int] = None
    ) -> Share:
        """Create a new share"""
        share_id = f"share-{uuid.uuid4().hex[:8]}"
        share = Share(share_id, resource_type, resource_id, shared_by, shared_with, permission)

        if expiration_days:
            share.expiration_date = datetime.now() + timedelta(days=expiration_days)

        self.shares[share_id] = share

        # Log activity
        self._log_activity(shared_by, "shared", resource_type, resource_id, shared_with)

        return share

    def get_shares_for_resource(
        self,
        resource_type: ResourceType,
        resource_id: str
    ) -> List[Share]:
        """Get all shares for a resource"""
        return [
            s for s in self.shares.values()
            if s.resource_type == resource_type and s.resource_id == resource_id
        ]

    def get_shares_for_user(self, user_id: str) -> List[Share]:
        """Get all resources shared with a user"""
        return [s for s in self.shares.values() if s.shared_with == user_id]

    def check_permission(
        self,
        user_id: str,
        resource_type: ResourceType,
        resource_id: str,
        required_permission: SharePermission
    ) -> bool:
        """Check if user has permission for a resource"""
        shares = [
            s for s in self.shares.values()
            if s.resource_type == resource_type
            and s.resource_id == resource_id
            and s.shared_with == user_id
            and not s.is_expired()
        ]

        return any(s.has_permission(required_permission) for s in shares)

    def revoke_share(self, share_id: str) -> bool:
        """Revoke a share"""
        if share_id in self.shares:
            del self.shares[share_id]
            return True
        return False

    # ==================== Comments ====================

    def add_comment(
        self,
        resource_type: ResourceType,
        resource_id: str,
        user_id: str,
        content: str,
        comment_type: CommentType = CommentType.GENERAL,
        parent_comment_id: Optional[str] = None
    ) -> Comment:
        """Add a comment to a resource"""
        comment_id = f"comment-{uuid.uuid4().hex[:8]}"
        comment = Comment(comment_id, resource_type, resource_id, user_id, content, comment_type)

        if parent_comment_id:
            comment.parent_comment_id = parent_comment_id
            parent = self.comments.get(parent_comment_id)
            if parent:
                parent.add_reply(comment_id)

        self.comments[comment_id] = comment

        # Log activity
        self._log_activity(user_id, "commented", resource_type, resource_id)

        return comment

    def get_comments_for_resource(
        self,
        resource_type: ResourceType,
        resource_id: str,
        include_resolved: bool = True
    ) -> List[Comment]:
        """Get all comments for a resource"""
        comments = [
            c for c in self.comments.values()
            if c.resource_type == resource_type and c.resource_id == resource_id
        ]

        if not include_resolved:
            comments = [c for c in comments if not c.is_resolved]

        # Sort by creation time
        comments.sort(key=lambda c: c.created_at)
        return comments

    def resolve_comment(self, comment_id: str, user_id: str) -> bool:
        """Resolve a comment"""
        comment = self.comments.get(comment_id)
        if comment:
            comment.resolve(user_id)
            return True
        return False

    def add_reaction(self, comment_id: str, emoji: str) -> bool:
        """Add reaction to a comment"""
        comment = self.comments.get(comment_id)
        if comment:
            comment.add_reaction(emoji)
            return True
        return False

    # ==================== Tags ====================

    def create_tag(
        self,
        name: str,
        color: str = "#3498db",
        created_by: Optional[str] = None
    ) -> Tag:
        """Create a new tag"""
        tag_id = f"tag-{uuid.uuid4().hex[:8]}"
        tag = Tag(tag_id, name, color, created_by)
        self.tags[tag_id] = tag
        return tag

    def tag_resource(
        self,
        resource_type: ResourceType,
        resource_id: str,
        tag_id: str,
        tagged_by: str
    ) -> ResourceTag:
        """Tag a resource"""
        resource_tag = ResourceTag(resource_type, resource_id, tag_id, tagged_by)
        self.resource_tags.append(resource_tag)

        # Increment tag usage
        tag = self.tags.get(tag_id)
        if tag:
            tag.increment_usage()

        # Log activity
        self._log_activity(tagged_by, "tagged", resource_type, resource_id)

        return resource_tag

    def get_tags_for_resource(
        self,
        resource_type: ResourceType,
        resource_id: str
    ) -> List[Tag]:
        """Get all tags for a resource"""
        tag_ids = [
            rt.tag_id for rt in self.resource_tags
            if rt.resource_type == resource_type and rt.resource_id == resource_id
        ]
        return [self.tags[tid] for tid in tag_ids if tid in self.tags]

    def get_resources_by_tag(self, tag_id: str) -> List[Dict[str, str]]:
        """Get all resources with a specific tag"""
        return [
            {"resource_type": rt.resource_type, "resource_id": rt.resource_id}
            for rt in self.resource_tags
            if rt.tag_id == tag_id
        ]

    def search_tags(self, query: str) -> List[Tag]:
        """Search tags by name"""
        query_lower = query.lower()
        return [t for t in self.tags.values() if query_lower in t.name.lower()]

    # ==================== Bookmarks ====================

    def add_bookmark(
        self,
        user_id: str,
        resource_type: ResourceType,
        resource_id: str,
        folder: Optional[str] = None
    ) -> Bookmark:
        """Add a bookmark"""
        bookmark_id = f"bookmark-{uuid.uuid4().hex[:8]}"
        bookmark = Bookmark(bookmark_id, user_id, resource_type, resource_id)
        bookmark.folder = folder
        self.bookmarks[bookmark_id] = bookmark

        # Log activity
        self._log_activity(user_id, "bookmarked", resource_type, resource_id)

        return bookmark

    def get_bookmarks_for_user(
        self,
        user_id: str,
        folder: Optional[str] = None
    ) -> List[Bookmark]:
        """Get bookmarks for a user"""
        bookmarks = [b for b in self.bookmarks.values() if b.user_id == user_id]

        if folder:
            bookmarks = [b for b in bookmarks if b.folder == folder]

        bookmarks.sort(key=lambda b: b.created_at, reverse=True)
        return bookmarks

    def remove_bookmark(self, bookmark_id: str) -> bool:
        """Remove a bookmark"""
        if bookmark_id in self.bookmarks:
            del self.bookmarks[bookmark_id]
            return True
        return False

    # ==================== Activity Feed ====================

    def _log_activity(
        self,
        user_id: str,
        action: str,
        resource_type: ResourceType,
        resource_id: str,
        target_user_id: Optional[str] = None
    ):
        """Log an activity"""
        activity_id = f"activity-{uuid.uuid4().hex[:8]}"
        activity = Activity(activity_id, user_id, action, resource_type, resource_id)
        activity.target_user_id = target_user_id
        self.activities.append(activity)

    def get_activity_feed(
        self,
        user_id: Optional[str] = None,
        limit: int = 50
    ) -> List[Activity]:
        """Get activity feed"""
        activities = self.activities

        if user_id:
            activities = [
                a for a in activities
                if a.user_id == user_id or a.target_user_id == user_id
            ]

        activities.sort(key=lambda a: a.timestamp, reverse=True)
        return activities[:limit]

    def get_collaboration_stats(self) -> Dict[str, Any]:
        """Get collaboration statistics"""
        return {
            "total_shares": len(self.shares),
            "active_shares": len([s for s in self.shares.values() if not s.is_expired()]),
            "total_comments": len(self.comments),
            "unresolved_comments": len([c for c in self.comments.values() if not c.is_resolved]),
            "total_tags": len(self.tags),
            "total_bookmarks": len(self.bookmarks),
            "total_activities": len(self.activities)
        }
```

### 2. Report Generator (backend/services/report_generator.py)

```python
class ReportGenerator:
    """Generate reports in various formats"""

    def __init__(self, cluster_manager, cost_analytics):
        self.cluster = cluster_manager
        self.cost_analytics = cost_analytics
        self.reports: Dict[str, Report] = {}

    def generate_run_summary_report(
        self,
        run_ids: List[str],
        format: ReportFormat,
        created_by: str
    ) -> Report:
        """Generate run summary report"""
        report_id = f"report-{uuid.uuid4().hex[:8]}"
        report = Report(
            report_id,
            f"Run Summary {datetime.now().strftime('%Y-%m-%d')}",
            "run_summary",
            format,
            created_by
        )

        # Gather run data
        runs = [self.cluster.get_run(rid) for rid in run_ids]
        runs = [r for r in runs if r]  # Filter None

        report.data = {
            "runs": [r.to_dict() for r in runs],
            "summary": {
                "total_runs": len(runs),
                "completed": len([r for r in runs if r.status.value == "completed"]),
                "total_gpu_hours": sum(r.gpu_hours for r in runs),
                "total_cost": sum(r.total_cost for r in runs)
            }
        }

        # Generate file
        if format == ReportFormat.PDF:
            file_path = self._generate_pdf(report)
        elif format == ReportFormat.CSV:
            file_path = self._generate_csv(report)
        elif format == ReportFormat.JSON:
            file_path = self._generate_json(report)

        file_size = os.path.getsize(file_path)
        report.mark_generated(file_path, file_size)

        self.reports[report_id] = report
        return report

    def generate_cost_analysis_report(
        self,
        start_date: datetime,
        end_date: datetime,
        format: ReportFormat,
        created_by: str
    ) -> Report:
        """Generate cost analysis report"""
        # Implementation similar to run summary

    def generate_cluster_health_report(
        self,
        format: ReportFormat,
        created_by: str
    ) -> Report:
        """Generate cluster health report"""
        # Implementation similar to run summary

    def _generate_pdf(self, report: Report) -> str:
        """Generate PDF file (stub)"""
        # In production, use libraries like ReportLab or WeasyPrint
        file_path = f"/tmp/reports/{report.report_id}.pdf"
        # Generate PDF...
        return file_path

    def _generate_csv(self, report: Report) -> str:
        """Generate CSV file"""
        import csv
        file_path = f"/tmp/reports/{report.report_id}.csv"
        # Generate CSV...
        return file_path

    def _generate_json(self, report: Report) -> str:
        """Generate JSON file"""
        import json
        file_path = f"/tmp/reports/{report.report_id}.json"
        with open(file_path, 'w') as f:
            json.dump(report.data, f, indent=2)
        return file_path
```

---

## API Endpoints to Add (backend/main.py)

### Sharing Endpoints
```python
POST   /api/shares                     # Create share
GET    /api/shares/resource/{type}/{id} # Get shares for resource
GET    /api/shares/user/{user_id}     # Get user's shared resources
DELETE /api/shares/{share_id}          # Revoke share
POST   /api/shares/{share_id}/access   # Record access
```

### Comment Endpoints
```python
POST   /api/comments                   # Add comment
GET    /api/comments/resource/{type}/{id}  # Get comments for resource
PUT    /api/comments/{comment_id}      # Edit comment
DELETE /api/comments/{comment_id}      # Delete comment
POST   /api/comments/{comment_id}/resolve  # Resolve comment
POST   /api/comments/{comment_id}/reaction # Add reaction
```

### Tag Endpoints
```python
POST   /api/tags                       # Create tag
GET    /api/tags                       # List all tags
GET    /api/tags/search?q={query}     # Search tags
POST   /api/tags/{tag_id}/apply       # Apply tag to resource
DELETE /api/tags/{tag_id}/remove      # Remove tag from resource
GET    /api/resources/{type}/{id}/tags # Get tags for resource
GET    /api/tags/{tag_id}/resources   # Get resources with tag
```

### Bookmark Endpoints
```python
POST   /api/bookmarks                  # Create bookmark
GET    /api/bookmarks                  # Get user's bookmarks
DELETE /api/bookmarks/{bookmark_id}    # Remove bookmark
PUT    /api/bookmarks/{bookmark_id}    # Update bookmark
```

### Report Endpoints
```python
POST   /api/reports/generate           # Generate report
GET    /api/reports                    # List reports
GET    /api/reports/{report_id}        # Get report details
GET    /api/reports/{report_id}/download # Download report file
DELETE /api/reports/{report_id}        # Delete report
POST   /api/reports/{report_id}/schedule # Schedule report
```

### Activity Endpoints
```python
GET    /api/activity/feed              # Get activity feed
GET    /api/activity/user/{user_id}    # Get user activity
GET    /api/collaboration/stats        # Get collaboration stats
```

---

## Frontend Implementation

Feature 9 collaboration features are integrated throughout the UI rather than a separate tab.

### Add Sharing UI to Resource Cards

```html
<!-- Add to run cards, dashboard cards, etc. -->
<div class="resource-card">
    <div class="resource-header">
        <h3>Run Name</h3>
        <div class="resource-actions">
            <button onclick="showShareModal('run', 'run-123')">
                <svg>...</svg> Share
            </button>
            <button onclick="showCommentPanel('run', 'run-123')">
                <svg>...</svg> Comments (5)
            </button>
            <button onclick="showTagModal('run', 'run-123')">
                <svg>...</svg> Tags
            </button>
            <button onclick="toggleBookmark('run', 'run-123')">
                <svg>...</svg> Bookmark
            </button>
        </div>
    </div>
</div>

<!-- Share Modal -->
<div class="modal" id="share-modal" style="display: none;">
    <div class="modal-content">
        <h2>Share Resource</h2>
        <div class="form-group">
            <label>Share with</label>
            <input type="text" id="share-user" placeholder="Enter email...">
        </div>
        <div class="form-group">
            <label>Permission</label>
            <select id="share-permission">
                <option value="view">View Only</option>
                <option value="comment">Can Comment</option>
                <option value="edit">Can Edit</option>
                <option value="admin">Admin</option>
            </select>
        </div>
        <div class="form-group">
            <label>Expires in (days)</label>
            <input type="number" id="share-expiration" value="7">
        </div>
        <button onclick="createShare()">Share</button>
    </div>
</div>

<!-- Comment Panel -->
<div class="comment-panel" id="comment-panel" style="display: none;">
    <h3>Comments</h3>
    <div class="comment-list" id="comment-list"></div>
    <div class="comment-input">
        <textarea id="comment-text" placeholder="Add a comment..."></textarea>
        <select id="comment-type">
            <option value="general">General</option>
            <option value="question">Question</option>
            <option value="issue">Issue</option>
            <option value="suggestion">Suggestion</option>
        </select>
        <button onclick="addComment()">Post</button>
    </div>
</div>
```

### JavaScript (frontend/collaboration.js)

```javascript
// Sharing
async function showShareModal(resourceType, resourceId) {
    currentResource = { type: resourceType, id: resourceId };
    document.getElementById('share-modal').style.display = 'block';
    await loadExistingShares(resourceType, resourceId);
}

async function createShare() {
    const response = await fetch(`${API_BASE}/shares`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            resource_type: currentResource.type,
            resource_id: currentResource.id,
            shared_with: document.getElementById('share-user').value,
            permission: document.getElementById('share-permission').value,
            expiration_days: parseInt(document.getElementById('share-expiration').value)
        })
    });
    alert('Resource shared successfully!');
}

// Comments
async function showCommentPanel(resourceType, resourceId) {
    currentResource = { type: resourceType, id: resourceId };
    document.getElementById('comment-panel').style.display = 'block';
    await loadComments(resourceType, resourceId);
}

async function loadComments(resourceType, resourceId) {
    const response = await fetch(`${API_BASE}/comments/resource/${resourceType}/${resourceId}`);
    const comments = await response.json();
    renderComments(comments);
}

function renderComments(comments) {
    const list = document.getElementById('comment-list');
    list.innerHTML = comments.map(c => `
        <div class="comment">
            <div class="comment-header">
                <span class="comment-user">${c.user_id}</span>
                <span class="comment-type badge-${c.comment_type}">${c.comment_type}</span>
                <span class="comment-time">${formatDate(c.created_at)}</span>
            </div>
            <div class="comment-content">${c.content}</div>
            <div class="comment-actions">
                <button onclick="addReaction('${c.comment_id}', '👍')">👍 ${c.reactions['👍'] || 0}</button>
                <button onclick="replyToComment('${c.comment_id}')">Reply</button>
                ${!c.is_resolved ? `<button onclick="resolveComment('${c.comment_id}')">Resolve</button>` : ''}
            </div>
        </div>
    `).join('');
}

// Tags
async function showTagModal(resourceType, resourceId) {
    // Show tag selection modal
}

async function applyTag(resourceType, resourceId, tagId) {
    await fetch(`${API_BASE}/tags/${tagId}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource_type: resourceType, resource_id: resourceId })
    });
}

// Bookmarks
async function toggleBookmark(resourceType, resourceId) {
    // Check if already bookmarked
    // If yes, remove. If no, add.
}

// Reports
async function generateReport() {
    const response = await fetch(`${API_BASE}/reports/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            report_type: 'run_summary',
            format: 'pdf',
            run_ids: selectedRunIds
        })
    });
    const report = await response.json();
    window.open(`${API_BASE}/reports/${report.report_id}/download`);
}
```

---

## Summary

**Feature 9 Status:**
- ✅ Models: 100% Complete (450 lines)
- ✅ Architecture defined for services
- ✅ API endpoints specified (~30 endpoints)
- ✅ Frontend UI patterns defined

**Total Estimated Code:** ~2,200 lines for full implementation

Feature 9 provides enterprise-grade collaboration tools for team productivity!
