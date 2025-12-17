# Development Guide

Guide for contributing to GPU Cluster Manager.

## Table of Contents

- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Code Style](#code-style)
- [Testing](#testing)
- [Contributing](#contributing)
- [Architecture Decisions](#architecture-decisions)

---

## Development Setup

### Prerequisites

- Python 3.8+
- Git
- Code editor (VS Code, PyCharm, etc.)
- Modern browser

### Initial Setup

```bash
# Clone repository
git clone https://github.com/yourusername/gpu-cluster-manager.git
cd gpu-cluster-manager

# Create virtual environment
cd backend
python -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Install development dependencies
pip install -r requirements-dev.txt
```

### Running Development Server

**Backend:**
```bash
cd backend
source venv/bin/activate
python main.py
```

**Frontend:**
```bash
cd frontend
python -m http.server 8000
# or
open index.html
```

---

## Project Structure

```
gpu-cluster-manager/
├── backend/
│   ├── models/              # Data models
│   │   ├── cluster.py       # Node, GPU, SystemMetrics
│   │   ├── runs.py          # Run, GPUAllocation
│   │   ├── scheduler.py     # QueueItem, SchedulerConfig
│   │   ├── users.py         # User, Team, Organization
│   │   ├── diagnostics.py   # HealthCheck, StressTest
│   │   └── templates.py     # RunTemplate
│   │
│   ├── services/            # Business logic
│   │   ├── cluster_manager.py   # Node & GPU management
│   │   ├── scheduler.py         # Job scheduling
│   │   ├── monitoring.py        # Metrics collection
│   │   ├── cost_analyzer.py     # Cost tracking
│   │   ├── health_checker.py    # Health checks
│   │   ├── autoscaler.py        # Auto-scaling
│   │   └── analytics.py         # Analytics engine
│   │
│   ├── routes/              # API endpoints
│   │   ├── cluster.py
│   │   ├── runs.py
│   │   ├── scheduler.py
│   │   ├── health.py
│   │   ├── cost.py
│   │   ├── users.py
│   │   ├── analytics.py
│   │   └── templates.py
│   │
│   ├── main.py             # Flask app
│   ├── requirements.txt
│   └── requirements-dev.txt
│
├── frontend/
│   ├── index.html          # Main HTML
│   ├── app.js              # Core app logic
│   ├── styles.css          # Styles
│   ├── monitoring.js       # Monitoring features
│   ├── diagnostics.js      # Health checks
│   ├── collaboration.js    # Team features
│   └── analytics.js        # Analytics
│
├── docs/                   # Documentation
│   ├── ARCHITECTURE.md
│   ├── API.md
│   ├── FEATURES.md
│   ├── DEPLOYMENT.md
│   ├── USER_GUIDE.md
│   └── DEVELOPMENT.md
│
├── tests/                  # Tests
│   ├── test_cluster_manager.py
│   ├── test_scheduler.py
│   └── test_api.py
│
└── README.md
```

---

## Code Style

### Python

Follow **PEP 8** style guide.

**Tools:**
```bash
# Install tools
pip install black flake8 pylint mypy

# Format code
black backend/

# Lint
flake8 backend/
pylint backend/

# Type checking
mypy backend/
```

**Example:**
```python
from typing import List, Optional
from datetime import datetime


class Run:
    """Training run model.

    Attributes:
        run_id: Unique identifier
        name: Human-readable name
        status: Current status
    """

    def __init__(self, run_id: str, name: str):
        self.run_id = run_id
        self.name = name
        self.status = "pending"
        self.created_at = datetime.now()

    def to_dict(self) -> dict:
        """Convert to dictionary for JSON serialization."""
        return {
            "run_id": self.run_id,
            "name": self.name,
            "status": self.status,
            "created_at": self.created_at.isoformat()
        }
```

### JavaScript

Follow **Airbnb JavaScript Style Guide**.

**Tools:**
```bash
# Install ESLint
npm install -g eslint

# Lint
eslint frontend/*.js
```

**Example:**
```javascript
/**
 * Fetch and update cluster data
 * @async
 * @returns {Promise<void>}
 */
async function fetchAndUpdate() {
  try {
    const response = await fetch(`${API_BASE}/cluster/stats`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const stats = await response.json();
    updateDashboard(stats);
  } catch (error) {
    showError(`Failed to fetch data: ${error.message}`);
  }
}
```

### Documentation

**Docstrings (Python):**
```python
def allocate_gpus(self, run_id: str, gpu_type: str, num_gpus: int) -> List[GPUAllocation]:
    """Allocate GPUs for a training run.

    Args:
        run_id: Unique run identifier
        gpu_type: Type of GPU requested (e.g., 'A100')
        num_gpus: Number of GPUs needed

    Returns:
        List of GPU allocations made

    Raises:
        ValueError: If insufficient GPUs available
        TypeError: If invalid parameters provided
    """
```

**JSDoc (JavaScript):**
```javascript
/**
 * Switch to a different tab
 * @param {string} tabName - Name of tab to switch to
 * @returns {void}
 */
function switchTab(tabName) {
  // Implementation
}
```

---

## Testing

### Backend Tests

```bash
# Install pytest
pip install pytest pytest-cov

# Run tests
pytest tests/

# With coverage
pytest --cov=backend tests/

# Specific test
pytest tests/test_scheduler.py
```

**Example Test:**
```python
import pytest
from services.scheduler import Scheduler
from models.runs import Run


def test_add_to_queue():
    """Test adding run to scheduler queue."""
    scheduler = Scheduler()
    run = Run(run_id="run_1", name="Test Run")

    scheduler.add_to_queue(run)

    assert len(scheduler.queue) == 1
    assert scheduler.queue[0].run_id == "run_1"


def test_schedule_priority():
    """Test priority-based scheduling."""
    scheduler = Scheduler()

    low_priority = Run("run_1", "Low", priority=3)
    high_priority = Run("run_2", "High", priority=8)

    scheduler.add_to_queue(low_priority)
    scheduler.add_to_queue(high_priority)

    # High priority should be first
    assert scheduler.queue[0].run_id == "run_2"
    assert scheduler.queue[1].run_id == "run_1"
```

### Frontend Tests

```bash
# Install Jest
npm install --save-dev jest

# Run tests
npm test
```

**Example Test:**
```javascript
describe('Tab Management', () => {
  test('switchTab changes active tab', () => {
    switchTab('nodes');

    const activeTab = document.querySelector('.tab-btn.active');
    expect(activeTab.dataset.tab).toBe('nodes');
  });
});
```

---

## Contributing

### Workflow

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Make your changes**
4. **Test your changes**
   ```bash
   pytest tests/
   ```
5. **Commit your changes**
   ```bash
   git commit -m "Add amazing feature"
   ```
6. **Push to your fork**
   ```bash
   git push origin feature/amazing-feature
   ```
7. **Open a Pull Request**

### Pull Request Guidelines

**PR Title Format:**
```
[Type] Brief description

Types: feat, fix, docs, style, refactor, test, chore
```

**Examples:**
- `[feat] Add cost optimization recommendations`
- `[fix] Fix scheduler priority bug`
- `[docs] Update API documentation`

**PR Description:**
```markdown
## Description
Brief description of changes

## Changes Made
- Change 1
- Change 2
- Change 3

## Testing
- [ ] Unit tests added/updated
- [ ] Manual testing completed
- [ ] Documentation updated

## Screenshots (if applicable)
Add screenshots of UI changes
```

### Code Review Process

1. Automated checks must pass (linting, tests)
2. At least one approval required
3. No merge conflicts
4. Documentation updated
5. Tests added for new features

---

## Architecture Decisions

### Why Flask?

**Pros:**
- Lightweight and fast
- Excellent for REST APIs
- Minimal boilerplate
- Large ecosystem
- Easy to deploy

**Cons:**
- Not async by default
- Requires extensions for complex features

**Decision:** Flask is ideal for our use case of a REST API backend. For production scaling, we can add async support via `flask-async` or migrate to FastAPI if needed.

### Why Vanilla JavaScript?

**Pros:**
- No build step
- Fast load times
- Maximum compatibility
- Reduced complexity
- No framework lock-in

**Cons:**
- More boilerplate
- Manual state management
- No component reusability

**Decision:** For this project's scope, vanilla JS provides the best balance of simplicity and performance. For future scaling, consider React/Vue migration.

### In-Memory vs Database

**Current:** In-memory storage with Python objects

**Pros:**
- Simple development
- Fast access
- No external dependencies
- Easy testing

**Cons:**
- Data loss on restart
- Limited to single instance
- No persistence

**Future:** Migrate to PostgreSQL for:
- Data persistence
- Multi-instance support
- Complex queries
- Historical data

### Polling vs WebSockets

**Current:** HTTP polling (2s interval)

**Pros:**
- Simple implementation
- Works with any server
- No connection management
- Firewall-friendly

**Cons:**
- Higher latency
- More bandwidth
- Server load

**Future:** Add WebSocket support for:
- Real-time updates
- Lower latency
- Reduced bandwidth
- Better UX

---

## Adding New Features

### 1. New Model

```python
# backend/models/your_model.py
from datetime import datetime
from typing import Dict, Any


class YourModel:
    """Description of your model."""

    def __init__(self, id: str, name: str):
        self.id = id
        self.name = name
        self.created_at = datetime.now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary."""
        return {
            "id": self.id,
            "name": self.name,
            "created_at": self.created_at.isoformat()
        }
```

### 2. New Service

```python
# backend/services/your_service.py
from models.your_model import YourModel


class YourService:
    """Service for managing your feature."""

    def __init__(self):
        self.items = []

    def create(self, name: str) -> YourModel:
        """Create new item."""
        item = YourModel(id=generate_id(), name=name)
        self.items.append(item)
        return item

    def list(self):
        """List all items."""
        return self.items
```

### 3. New API Route

```python
# backend/routes/your_routes.py
from flask import Blueprint, jsonify, request
from services.your_service import YourService

your_bp = Blueprint('your', __name__, url_prefix='/api/your')
your_service = YourService()


@your_bp.route('/', methods=['GET'])
def list_items():
    """List all items."""
    items = your_service.list()
    return jsonify([item.to_dict() for item in items])


@your_bp.route('/', methods=['POST'])
def create_item():
    """Create new item."""
    data = request.json
    item = your_service.create(name=data['name'])
    return jsonify(item.to_dict()), 201
```

### 4. Register Blueprint

```python
# backend/main.py
from routes.your_routes import your_bp

app.register_blueprint(your_bp)
```

### 5. Add Frontend UI

```javascript
// frontend/your_feature.js

async function loadYourFeature() {
  const response = await fetch(`${API_BASE}/your`);
  const items = await response.json();
  renderYourFeature(items);
}

function renderYourFeature(items) {
  const container = document.getElementById('your-feature');
  container.innerHTML = items.map(item => `
    <div class="item-card">
      <h3>${item.name}</h3>
      <p>${item.created_at}</p>
    </div>
  `).join('');
}
```

### 6. Add Tests

```python
# tests/test_your_service.py
import pytest
from services.your_service import YourService


def test_create_item():
    service = YourService()
    item = service.create("Test Item")

    assert item.name == "Test Item"
    assert len(service.items) == 1
```

---

## Release Process

### Versioning

Follow **Semantic Versioning** (SemVer):
- MAJOR.MINOR.PATCH (e.g., 1.2.3)
- MAJOR: Breaking changes
- MINOR: New features (backwards-compatible)
- PATCH: Bug fixes

### Release Steps

1. **Update version**
   ```python
   # backend/version.py
   __version__ = "1.2.0"
   ```

2. **Update CHANGELOG.md**
   ```markdown
   ## [1.2.0] - 2024-01-15

   ### Added
   - Predictive maintenance alerts
   - Cost optimization recommendations

   ### Fixed
   - Scheduler priority bug
   - Memory leak in monitoring service
   ```

3. **Create git tag**
   ```bash
   git tag -a v1.2.0 -m "Release v1.2.0"
   git push origin v1.2.0
   ```

4. **Build and deploy**
   ```bash
   docker build -t gpu-cluster:1.2.0 .
   docker push gpu-cluster:1.2.0
   ```

---

For deployment instructions, see [DEPLOYMENT.md](DEPLOYMENT.md).
