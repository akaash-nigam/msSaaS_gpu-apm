/**
 * Collaboration JavaScript
 * Handles sharing, comments, tags, bookmarks, reports, and activity feeds
 */

// Global collaboration state
let collaborationData = {
    shares: [],
    comments: [],
    tags: [],
    bookmarks: [],
    reports: [],
    activities: []
};

// Initialize collaboration features
function initCollaboration() {
    console.log('Collaboration features initialized');
    // Collaboration features are integrated throughout the app, not in a dedicated tab
}

// ============================================
// SHARING
// ============================================

async function shareResource(resourceType, resourceId) {
    const shareWith = prompt('Enter user ID or team ID to share with:');
    if (!shareWith) return;

    const permission = prompt('Permission level (view, comment, edit, admin):', 'view');
    if (!permission) return;

    try {
        const response = await fetch(`${API_BASE}/share`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                resource_type: resourceType,
                resource_id: resourceId,
                shared_with: shareWith,
                permission: permission,
                shared_by: currentUser?.user_id || 'system'
            })
        });

        if (!response.ok) {
            throw new Error('Sharing endpoint not available');
        }

        const share = await response.json();
        alert(`Resource shared successfully with ${shareWith}!`);
        return share;
    } catch (error) {
        console.error('Error sharing resource:', error);
        alert('Sharing not available yet. Backend endpoint needs to be implemented.');
    }
}

async function getSharedResources(resourceType, resourceId) {
    try {
        const response = await fetch(`${API_BASE}/share/${resourceType}/${resourceId}`);
        if (!response.ok) {
            return [];
        }
        return await response.json();
    } catch (error) {
        console.error('Error getting shared resources:', error);
        return [];
    }
}

async function removeShare(shareId) {
    if (!confirm('Are you sure you want to revoke this share?')) return;

    try {
        const response = await fetch(`${API_BASE}/share/${shareId}`, {
            method: 'DELETE'
        });
        if (response.ok) {
            alert('Share revoked successfully');
        }
    } catch (error) {
        console.error('Error removing share:', error);
    }
}

function showShareModal(resourceType, resourceId) {
    // Create modal HTML
    const modalHtml = `
        <div class="modal" id="share-modal" style="display: flex;">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Share ${resourceType}</h2>
                    <button class="modal-close" onclick="closeShareModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label>Share with (User ID or Team ID)</label>
                        <input type="text" id="share-with" class="form-input" placeholder="user-id or team-id">
                    </div>
                    <div class="form-group">
                        <label>Permission Level</label>
                        <select id="share-permission" class="form-select">
                            <option value="view">View Only</option>
                            <option value="comment">View & Comment</option>
                            <option value="edit">Edit</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Message (optional)</label>
                        <textarea id="share-message" class="form-input" rows="3" placeholder="Add a message..."></textarea>
                    </div>
                    <div class="form-group">
                        <label>
                            <input type="checkbox" id="share-is-team"> Share with entire team
                        </label>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" onclick="closeShareModal()">Cancel</button>
                    <button class="btn-primary" onclick="submitShare('${resourceType}', '${resourceId}')">Share</button>
                </div>
            </div>
        </div>
    `;

    // Add to page if not exists
    if (!document.getElementById('share-modal')) {
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    } else {
        document.getElementById('share-modal').style.display = 'flex';
    }
}

function closeShareModal() {
    const modal = document.getElementById('share-modal');
    if (modal) {
        modal.style.display = 'none';
    }
}

async function submitShare(resourceType, resourceId) {
    const shareWith = document.getElementById('share-with')?.value;
    const permission = document.getElementById('share-permission')?.value;
    const message = document.getElementById('share-message')?.value;
    const isTeam = document.getElementById('share-is-team')?.checked;

    if (!shareWith) {
        alert('Please enter a user ID or team ID');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/share`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                resource_type: resourceType,
                resource_id: resourceId,
                shared_with: shareWith,
                permission: permission,
                shared_by: currentUser?.user_id || 'system',
                message: message,
                is_team_share: isTeam
            })
        });

        if (!response.ok) {
            throw new Error('Sharing failed');
        }

        alert('Resource shared successfully!');
        closeShareModal();
    } catch (error) {
        console.error('Error sharing:', error);
        alert('Sharing not available yet. Backend endpoint needs to be implemented.');
    }
}

// ============================================
// COMMENTS
// ============================================

async function loadComments(resourceType, resourceId) {
    try {
        const response = await fetch(`${API_BASE}/comments/${resourceType}/${resourceId}`);
        if (!response.ok) {
            return [];
        }
        return await response.json();
    } catch (error) {
        console.error('Error loading comments:', error);
        return [];
    }
}

async function addComment(resourceType, resourceId, content, commentType = 'general') {
    try {
        const response = await fetch(`${API_BASE}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                resource_type: resourceType,
                resource_id: resourceId,
                user_id: currentUser?.user_id || 'system',
                content: content,
                comment_type: commentType
            })
        });

        if (!response.ok) {
            throw new Error('Comment endpoint not available');
        }

        return await response.json();
    } catch (error) {
        console.error('Error adding comment:', error);
        alert('Comments not available yet. Backend endpoint needs to be implemented.');
    }
}

async function replyToComment(commentId, content) {
    try {
        const response = await fetch(`${API_BASE}/comments/${commentId}/reply`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: currentUser?.user_id || 'system',
                content: content
            })
        });

        if (response.ok) {
            return await response.json();
        }
    } catch (error) {
        console.error('Error replying to comment:', error);
    }
}

async function resolveComment(commentId) {
    try {
        const response = await fetch(`${API_BASE}/comments/${commentId}/resolve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: currentUser?.user_id || 'system'
            })
        });

        if (response.ok) {
            alert('Comment resolved');
        }
    } catch (error) {
        console.error('Error resolving comment:', error);
    }
}

function showCommentsPanel(resourceType, resourceId) {
    const panelHtml = `
        <div class="comments-panel" id="comments-panel-${resourceId}">
            <div class="comments-header">
                <h3>Comments</h3>
                <button class="btn-close" onclick="closeCommentsPanel('${resourceId}')">&times;</button>
            </div>
            <div class="comments-list" id="comments-list-${resourceId}">
                Loading comments...
            </div>
            <div class="comments-input">
                <select id="comment-type-${resourceId}" class="form-select">
                    <option value="general">General</option>
                    <option value="question">Question</option>
                    <option value="issue">Issue</option>
                    <option value="suggestion">Suggestion</option>
                </select>
                <textarea id="comment-input-${resourceId}" class="form-input" placeholder="Add a comment..." rows="3"></textarea>
                <button class="btn-primary" onclick="submitComment('${resourceType}', '${resourceId}')">Post Comment</button>
            </div>
        </div>
    `;

    // Add panel if not exists
    if (!document.getElementById(`comments-panel-${resourceId}`)) {
        document.body.insertAdjacentHTML('beforeend', panelHtml);
    }

    // Load comments
    loadAndRenderComments(resourceType, resourceId);
}

function closeCommentsPanel(resourceId) {
    const panel = document.getElementById(`comments-panel-${resourceId}`);
    if (panel) {
        panel.remove();
    }
}

async function loadAndRenderComments(resourceType, resourceId) {
    const comments = await loadComments(resourceType, resourceId);
    const list = document.getElementById(`comments-list-${resourceId}`);
    if (!list) return;

    if (comments.length === 0) {
        list.innerHTML = '<p class="empty-state">No comments yet</p>';
        return;
    }

    list.innerHTML = comments.map(comment => `
        <div class="comment ${comment.is_resolved ? 'resolved' : ''}">
            <div class="comment-header">
                <span class="comment-author">${comment.user_id}</span>
                <span class="comment-type">${comment.comment_type}</span>
                <span class="comment-time">${new Date(comment.created_at).toLocaleString()}</span>
            </div>
            <div class="comment-content">${comment.content}</div>
            <div class="comment-actions">
                <button class="btn-link" onclick="replyToComment('${comment.comment_id}', prompt('Reply:'))">Reply</button>
                ${!comment.is_resolved ? `
                    <button class="btn-link" onclick="resolveComment('${comment.comment_id}')">Resolve</button>
                ` : ''}
            </div>
            ${comment.replies && comment.replies.length > 0 ? `
                <div class="comment-replies">
                    ${comment.reply_count} replies
                </div>
            ` : ''}
        </div>
    `).join('');
}

async function submitComment(resourceType, resourceId) {
    const content = document.getElementById(`comment-input-${resourceId}`)?.value;
    const commentType = document.getElementById(`comment-type-${resourceId}`)?.value;

    if (!content || !content.trim()) {
        alert('Please enter a comment');
        return;
    }

    const comment = await addComment(resourceType, resourceId, content, commentType);
    if (comment) {
        document.getElementById(`comment-input-${resourceId}`).value = '';
        await loadAndRenderComments(resourceType, resourceId);
    }
}

// ============================================
// TAGS
// ============================================

async function loadTags() {
    try {
        const response = await fetch(`${API_BASE}/tags`);
        if (!response.ok) {
            return [];
        }
        return await response.json();
    } catch (error) {
        console.error('Error loading tags:', error);
        return [];
    }
}

async function createTag(name, color, category) {
    try {
        const response = await fetch(`${API_BASE}/tags`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: name,
                color: color,
                category: category,
                created_by: currentUser?.user_id || 'system'
            })
        });

        if (!response.ok) {
            throw new Error('Tag creation failed');
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating tag:', error);
        alert('Tags not available yet. Backend endpoint needs to be implemented.');
    }
}

async function tagResource(resourceType, resourceId, tagId) {
    try {
        const response = await fetch(`${API_BASE}/tags/resource`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                resource_type: resourceType,
                resource_id: resourceId,
                tag_id: tagId,
                tagged_by: currentUser?.user_id || 'system'
            })
        });

        if (response.ok) {
            alert('Tag added successfully');
        }
    } catch (error) {
        console.error('Error tagging resource:', error);
    }
}

async function untagResource(resourceType, resourceId, tagId) {
    try {
        const response = await fetch(`${API_BASE}/tags/resource`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                resource_type: resourceType,
                resource_id: resourceId,
                tag_id: tagId
            })
        });

        if (response.ok) {
            alert('Tag removed successfully');
        }
    } catch (error) {
        console.error('Error removing tag:', error);
    }
}

// ============================================
// BOOKMARKS
// ============================================

async function bookmarkResource(resourceType, resourceId) {
    try {
        const response = await fetch(`${API_BASE}/bookmarks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: currentUser?.user_id || 'system',
                resource_type: resourceType,
                resource_id: resourceId
            })
        });

        if (!response.ok) {
            throw new Error('Bookmark failed');
        }

        alert('Bookmarked successfully!');
        return await response.json();
    } catch (error) {
        console.error('Error bookmarking:', error);
        alert('Bookmarks not available yet. Backend endpoint needs to be implemented.');
    }
}

async function removeBookmark(bookmarkId) {
    try {
        const response = await fetch(`${API_BASE}/bookmarks/${bookmarkId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            alert('Bookmark removed');
        }
    } catch (error) {
        console.error('Error removing bookmark:', error);
    }
}

async function getBookmarks() {
    try {
        const response = await fetch(`${API_BASE}/bookmarks?user_id=${currentUser?.user_id || 'system'}`);
        if (!response.ok) {
            return [];
        }
        return await response.json();
    } catch (error) {
        console.error('Error getting bookmarks:', error);
        return [];
    }
}

// ============================================
// REPORTS
// ============================================

async function generateReport(reportType, format, timeRange, filters) {
    try {
        const response = await fetch(`${API_BASE}/reports/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: `${reportType} Report`,
                report_type: reportType,
                format: format,
                created_by: currentUser?.user_id || 'system',
                time_range_start: timeRange?.start,
                time_range_end: timeRange?.end,
                filters: filters || {}
            })
        });

        if (!response.ok) {
            throw new Error('Report generation failed');
        }

        const report = await response.json();
        alert(`Report generated successfully! File: ${report.file_path}`);
        return report;
    } catch (error) {
        console.error('Error generating report:', error);
        alert('Report generation not available yet. Backend endpoint needs to be implemented.');
    }
}

async function downloadReport(reportId) {
    try {
        const response = await fetch(`${API_BASE}/reports/${reportId}/download`);
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `report-${reportId}`;
            a.click();
        }
    } catch (error) {
        console.error('Error downloading report:', error);
    }
}

// ============================================
// ACTIVITY FEED
// ============================================

async function getActivityFeed(limit = 50) {
    try {
        const response = await fetch(`${API_BASE}/activity?limit=${limit}`);
        if (!response.ok) {
            return [];
        }
        return await response.json();
    } catch (error) {
        console.error('Error loading activity feed:', error);
        return [];
    }
}

function renderActivityFeed(activities, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (activities.length === 0) {
        container.innerHTML = '<p class="empty-state">No recent activity</p>';
        return;
    }

    container.innerHTML = activities.map(activity => `
        <div class="activity-item">
            <span class="activity-user">${activity.user_id}</span>
            <span class="activity-action">${activity.action}</span>
            <span class="activity-resource">${activity.resource_type}</span>
            <span class="activity-time">${new Date(activity.timestamp).toLocaleString()}</span>
        </div>
    `).join('');
}

// ============================================
// UTILITY: ADD COLLABORATION BUTTONS TO CARDS
// ============================================

function addCollaborationButtons(resourceType, resourceId, containerElement) {
    const buttonsHtml = `
        <div class="collaboration-buttons">
            <button class="btn-icon" onclick="shareResource('${resourceType}', '${resourceId}')" title="Share">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M13.5 1a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM11 2.5a2.5 2.5 0 1 1 .603 1.628l-6.718 3.12a2.499 2.499 0 0 1 0 1.504l6.718 3.12a2.5 2.5 0 1 1-.488.876l-6.718-3.12a2.5 2.5 0 1 1 0-3.256l6.718-3.12A2.5 2.5 0 0 1 11 2.5z"/>
                </svg>
            </button>
            <button class="btn-icon" onclick="showCommentsPanel('${resourceType}', '${resourceId}')" title="Comments">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M2.678 11.894a1 1 0 0 1 .287.801 10.97 10.97 0 0 1-.398 2c1.395-.323 2.247-.697 2.634-.893a1 1 0 0 1 .71-.074A8.06 8.06 0 0 0 8 14c3.996 0 7-2.807 7-6 0-3.192-3.004-6-7-6S1 4.808 1 8c0 1.468.617 2.83 1.678 3.894z"/>
                </svg>
            </button>
            <button class="btn-icon" onclick="bookmarkResource('${resourceType}', '${resourceId}')" title="Bookmark">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M2 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v13.5a.5.5 0 0 1-.777.416L8 13.101l-5.223 2.815A.5.5 0 0 1 2 15.5V2z"/>
                </svg>
            </button>
        </div>
    `;

    if (containerElement) {
        containerElement.insertAdjacentHTML('beforeend', buttonsHtml);
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', initCollaboration);

// Export functions for use in other files
window.collaborationAPI = {
    shareResource,
    addComment,
    tagResource,
    bookmarkResource,
    generateReport,
    getActivityFeed,
    addCollaborationButtons
};
