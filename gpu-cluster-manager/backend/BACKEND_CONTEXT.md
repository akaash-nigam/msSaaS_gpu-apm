# GPU Cluster Manager v2.0 - Backend Context

**Date:** 2025-10-16
**Status:** ✅ Running on http://localhost:5001
**Framework:** FastAPI + SQLAlchemy + SQLite
**Python Version:** 3.13

---

## 🎯 Overview

This is the backend API for GPU Cluster Manager v2.0, a multi-dashboard platform for managing GPU clusters. The API provides authentication, authorization, and CRUD operations for all 5 dashboards.

---

## ✅ Current Status

- ✅ **Server Running**: http://localhost:5001
- ✅ **API Docs**: http://localhost:5001/docs (Swagger UI)
- ✅ **Database**: cluster.db (SQLite with demo data)
- ✅ **Authentication**: JWT + bcrypt working
- ✅ **CORS**: Configured for http://localhost:3000
- ✅ **Auto-reload**: Enabled for development

---

## 📁 File Structure

```
backend/
├── main.py              # ✅ FastAPI application (500+ lines, 30+ endpoints)
├── auth.py              # ✅ JWT authentication and permissions
├── models.py            # ✅ SQLAlchemy database models
├── database.py          # ✅ Database connection configuration
├── init_db.py           # ✅ Database initialization script
├── cluster.db           # ✅ SQLite database with demo data
├── requirements.txt     # ✅ Python dependencies
└── venv/                # ✅ Python 3.13 virtual environment
```

---

## 🔧 Setup & Installation

### Already Installed ✅
All dependencies are installed in the virtual environment.

### To Reinstall (if needed)
```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### Dependencies
```
fastapi==0.115.0           # Web framework
uvicorn[standard]==0.32.0  # ASGI server
sqlalchemy==2.0.36         # ORM
pydantic==2.10.0           # Data validation
pydantic-settings==2.6.0   # Settings management
python-jose[cryptography]==3.3.0  # JWT tokens
bcrypt==4.1.2              # Password hashing
python-multipart==0.0.9    # Form data
alembic==1.14.0            # Database migrations (not used yet)
python-dotenv==1.0.1       # Environment variables
```

---

## 🚀 Running the Server

### Start Server
```bash
cd backend
source venv/bin/activate
python main.py
```

**Server Info**:
- Host: 0.0.0.0
- Port: 5001
- Reload: Enabled
- Docs: http://localhost:5001/docs

### Stop Server
Press `Ctrl+C` in the terminal

### Kill Port (if stuck)
```bash
lsof -ti:5001 | xargs kill -9
```

---

## 🗄️ Database

### Schema

#### users
```sql
id INTEGER PRIMARY KEY
email TEXT UNIQUE NOT NULL
full_name TEXT NOT NULL
hashed_password TEXT NOT NULL
role TEXT DEFAULT 'user'
team_id INTEGER FOREIGN KEY
status TEXT DEFAULT 'active'
gpu_quota INTEGER DEFAULT 8
gpu_used INTEGER DEFAULT 0
can_access_monitoring BOOLEAN DEFAULT TRUE
can_access_training BOOLEAN DEFAULT TRUE
can_access_inference BOOLEAN DEFAULT FALSE
can_access_rlhf BOOLEAN DEFAULT FALSE
can_access_admin BOOLEAN DEFAULT FALSE
last_login DATETIME
created_at DATETIME DEFAULT now()
```

#### teams
```sql
id INTEGER PRIMARY KEY
name TEXT UNIQUE NOT NULL
description TEXT
members INTEGER DEFAULT 0
gpu_quota INTEGER DEFAULT 16
gpu_used INTEGER DEFAULT 0
cost_budget REAL DEFAULT 10000.0
cost_used REAL DEFAULT 0.0
created_at DATETIME DEFAULT now()
```

#### gpu_nodes
```sql
id INTEGER PRIMARY KEY
name TEXT NOT NULL
provider TEXT NOT NULL
region TEXT NOT NULL
status TEXT DEFAULT 'active'
gpu_type TEXT NOT NULL
gpu_count INTEGER DEFAULT 1
memory_gb INTEGER DEFAULT 80
utilization REAL DEFAULT 0.0
temperature REAL DEFAULT 0.0
power_draw REAL DEFAULT 0.0
created_at DATETIME DEFAULT now()
```

#### jobs
```sql
id INTEGER PRIMARY KEY
name TEXT NOT NULL
user_id INTEGER FOREIGN KEY
status TEXT DEFAULT 'queued'
priority INTEGER DEFAULT 5
gpu_count INTEGER DEFAULT 1
command TEXT NOT NULL
docker_image TEXT
env_vars JSON DEFAULT {}
template_id INTEGER FOREIGN KEY
created_at DATETIME DEFAULT now()
started_at DATETIME
completed_at DATETIME
duration_seconds INTEGER
```

#### templates
```sql
id INTEGER PRIMARY KEY
name TEXT NOT NULL
description TEXT
category TEXT NOT NULL
framework TEXT NOT NULL
gpu_count INTEGER DEFAULT 1
memory_gb INTEGER NOT NULL
docker_image TEXT NOT NULL
command TEXT NOT NULL
env_vars JSON DEFAULT {}
volumes JSON DEFAULT []
created_by TEXT NOT NULL
usage_count INTEGER DEFAULT 0
created_at DATETIME DEFAULT now()
```

### Demo Data (Already Loaded ✅)

**Users** (4):
- admin@example.com / admin123 (admin, all permissions)
- user@example.com / user123 (user, monitoring + training)
- researcher@example.com / research123 (researcher, all except admin)
- ml-engineer@example.com / ml123 (engineer, monitoring + training + inference)

**Teams** (2):
- ML Engineering
- Research

**GPU Nodes** (7, 48 total GPUs):
- AWS us-east-1: 2 nodes, 16 A100 GPUs
- GCP us-central1: 1 node, 8 H100 GPUs
- Modal us-east: 1 node, 4 A100 GPUs
- PrimeIntellect global: 1 node, 8 H100 GPUs
- On-Premise datacenter-1: 1 node, 8 A100 GPUs
- Azure eastus: 1 node, 4 V100 GPUs (maintenance)

**Training Jobs** (7):
- 2 running (BERT Classification, ResNet Image)
- 2 queued (GPT-2 Pretraining, ViT Vision)
- 2 completed (LLaMA-7B Fine-tuning, T5 Translation)
- 1 failed (Stable Diffusion Fine-tune)

### Reinitialize Database
```bash
cd backend
source venv/bin/activate
rm -f *.db
python init_db.py
```

---

## 📡 API Endpoints

### Authentication (`/api/auth/*`)

#### POST /api/auth/login
Login with email and password.

**Request**:
```json
{
  "username": "admin@example.com",
  "password": "admin123"
}
```

**Response**:
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "email": "admin@example.com",
    "full_name": "Admin User",
    "role": "admin",
    "team_id": 1,
    "can_access_monitoring": true,
    "can_access_training": true,
    "can_access_inference": true,
    "can_access_rlhf": true,
    "can_access_admin": true
  }
}
```

#### GET /api/auth/me
Get current user info (requires JWT token).

**Headers**:
```
Authorization: Bearer <token>
```

**Response**: User object

#### POST /api/auth/register
Register a new user.

**Request**:
```json
{
  "email": "newuser@example.com",
  "password": "password123",
  "full_name": "New User",
  "role": "user",
  "team_id": 1
}
```

---

### Monitoring Dashboard (`/api/monitoring/*`)

All require `can_access_monitoring` permission.

#### GET /api/monitoring/cluster/stats
Get cluster-wide statistics.

**Response**:
```json
{
  "total_nodes": 7,
  "total_gpus": 48,
  "active_gpus": 44,
  "idle_gpus": 4,
  "total_jobs": 7,
  "running_jobs": 2,
  "queued_jobs": 2
}
```

#### GET /api/monitoring/nodes
List all GPU nodes.

**Response**: Array of nodes

#### GET /api/monitoring/nodes/{node_id}
Get node details.

**Response**: Single node object

#### GET /api/monitoring/analytics
Get historical analytics.

---

### Training Portal (`/api/training/*`)

All require `can_access_training` permission.

#### GET /api/training/jobs
List training jobs.

**Query Parameters**:
- `status` (optional): Filter by status (queued, running, completed, failed)

**Response**: Array of jobs

#### POST /api/training/jobs
Submit a new training job.

**Request**:
```json
{
  "name": "My Training Job",
  "command": "python train.py --epochs 10",
  "gpu_count": 4,
  "template_id": null
}
```

**Response**: Created job object

#### GET /api/training/jobs/{job_id}
Get job details.

**Response**: Single job object

#### POST /api/training/jobs/{job_id}/start
Start a queued job.

**Response**:
```json
{
  "message": "Job started",
  "job_id": 1
}
```

#### POST /api/training/jobs/{job_id}/stop
Stop a running job.

**Response**:
```json
{
  "message": "Job stopped",
  "job_id": 1
}
```

#### GET /api/training/queue
Get queue status.

**Response**:
```json
{
  "queued": 2,
  "running": 2,
  "queued_jobs": [...],
  "running_jobs": [...]
}
```

#### GET /api/training/templates
Get job templates (currently returns mock data).

**Response**: Array of templates

#### GET /api/training/analytics
Get training analytics.

---

### Admin Center (`/api/admin/*`)

All require `can_access_admin` permission.

#### GET /api/admin/users
List all users.

**Response**: Array of users

#### POST /api/admin/users
Create a new user.

**Request**: Same as register

**Response**: Created user object

#### PUT /api/admin/users/{user_id}
Update user details.

**Request**: Partial user object

**Response**: Updated user object

#### DELETE /api/admin/users/{user_id}
Delete a user.

**Response**:
```json
{
  "message": "User deleted"
}
```

#### GET /api/admin/teams
List all teams.

**Response**: Array of teams

#### POST /api/admin/nodes
Register a new GPU node.

**Request**:
```json
{
  "name": "new-node-001",
  "provider": "AWS",
  "region": "us-west-2",
  "gpu_type": "H100",
  "gpu_count": 8
}
```

**Response**: Created node object

#### DELETE /api/admin/nodes/{node_id}
Delete a GPU node.

**Response**:
```json
{
  "message": "Node deleted"
}
```

#### GET /api/admin/analytics
Get platform-wide analytics.

**Response**:
```json
{
  "total_users": 4,
  "total_nodes": 7,
  "total_jobs": 7,
  "active_users": 4
}
```

---

### Utility Routes

#### GET /api/health
Health check endpoint.

**Response**:
```json
{
  "status": "healthy",
  "version": "2.0.0",
  "timestamp": "2025-10-16T17:00:00.000Z"
}
```

#### GET /
API root.

**Response**:
```json
{
  "message": "GPU Cluster Manager API v2.0.0",
  "docs": "/docs",
  "health": "/api/health"
}
```

---

## 🔐 Authentication System

### JWT Tokens

**Configuration**:
- Algorithm: HS256
- Secret Key: `your-secret-key-change-in-production-gpu-cluster-2025`
- Expiry: 24 hours (1440 minutes)
- Token URL: `/auth/login`

**Token Format**:
```
eyJ0eXAiOiJKV1QiLCJhbGc...
```

**Payload**:
```json
{
  "sub": "user@example.com",
  "exp": 1697558400
}
```

### Password Hashing

**Library**: bcrypt
**Method**: `bcrypt.hashpw()` with auto-generated salt

**Example**:
```python
plain_password = "admin123"
hashed = bcrypt.hashpw(plain_password.encode('utf-8'), bcrypt.gensalt())
# Result: $2b$12$...
```

### Permission System

Each user has 5 boolean permission flags:
- `can_access_monitoring` (default: true)
- `can_access_training` (default: true)
- `can_access_inference` (default: false)
- `can_access_rlhf` (default: false)
- `can_access_admin` (default: false)

**Permission Dependencies** (in auth.py):
```python
def require_monitoring_access(user: User = Depends(get_current_user)):
    if not user.can_access_monitoring:
        raise HTTPException(status_code=403, detail="Access denied")
    return user
```

**Usage in Routes**:
```python
@app.get("/api/monitoring/nodes")
async def get_nodes(user: User = Depends(require_monitoring_access)):
    # Only users with monitoring access reach here
    ...
```

---

## 🛠️ Development

### Adding New Endpoints

1. **Define Pydantic schema** (if needed):
```python
class NewResourceCreate(BaseModel):
    name: str
    value: int
```

2. **Add route**:
```python
@app.post("/api/resource", response_model=ResourceResponse)
async def create_resource(
    data: NewResourceCreate,
    user: User = Depends(require_admin_access),
    db: Session = Depends(get_db)
):
    # Implementation
    ...
```

3. **Test in Swagger**: http://localhost:5001/docs

### Database Migrations

Currently using direct SQLAlchemy `create_all()`. For production, use Alembic:

```bash
# Initialize Alembic
alembic init migrations

# Create migration
alembic revision --autogenerate -m "Add new table"

# Apply migration
alembic upgrade head
```

### CORS Configuration

Current setup (in main.py):
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

For production, restrict `allow_origins` to your frontend domain.

---

## 🐛 Debugging

### Check Logs
Server logs appear in the terminal running `python main.py`.

### Test Endpoints
Use Swagger UI: http://localhost:5001/docs

### Database Inspection
```bash
cd backend
sqlite3 cluster.db
.tables
SELECT * FROM users;
.exit
```

### Common Issues

**Port Already in Use**:
```bash
lsof -ti:5001 | xargs kill -9
```

**Import Errors**:
```bash
source venv/bin/activate
pip install -r requirements.txt
```

**Database Issues**:
```bash
rm -f *.db
python init_db.py
```

---

## 📈 Performance

### Current Metrics
- **Startup Time**: ~2 seconds
- **Response Time**: <50ms (local)
- **Database**: SQLite (sufficient for development)
- **Concurrent Requests**: Limited by SQLite (single writer)

### Production Recommendations
1. **Use PostgreSQL** for better concurrency
2. **Add Redis** for caching
3. **Implement connection pooling**
4. **Add request rate limiting**
5. **Enable gzip compression**
6. **Use gunicorn** with multiple workers

---

## 🔒 Security

### Current Status
✅ Password hashing with bcrypt
✅ JWT tokens with expiry
✅ Permission-based access control
✅ CORS configured
✅ SQL injection prevention (SQLAlchemy ORM)

### Production Checklist
- [ ] Change SECRET_KEY to strong random value
- [ ] Use environment variables for secrets
- [ ] Enable HTTPS/TLS
- [ ] Add rate limiting
- [ ] Implement refresh tokens
- [ ] Add request logging
- [ ] Set up monitoring and alerting
- [ ] Enable database backups
- [ ] Add input sanitization
- [ ] Implement CSRF protection

---

## 📝 Code Organization

### main.py (500+ lines)
- FastAPI app initialization
- CORS middleware
- Pydantic schemas
- Authentication routes
- Monitoring routes
- Training routes
- Admin routes
- Health check

### auth.py (110+ lines)
- JWT token creation/validation
- Password hashing/verification
- User authentication
- Permission enforcement dependencies

### models.py (100+ lines)
- SQLAlchemy ORM models
- User, Team, GPUNode, Job, Template
- Relationships and foreign keys

### database.py (15 lines)
- Database connection string
- SessionLocal factory
- Dependency injection helper

### init_db.py (310+ lines)
- Database table creation
- Demo data population
- User/team/node/job creation

---

## 🚀 Deployment

### Docker (Recommended)
```dockerfile
FROM python:3.13-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "5001"]
```

### Environment Variables
```bash
DATABASE_URL=postgresql://user:pass@localhost/dbname
SECRET_KEY=your-very-secret-key
CORS_ORIGINS=https://yourdomain.com
PORT=5001
```

---

## 📚 Reference

### FastAPI Docs
https://fastapi.tiangolo.com/

### SQLAlchemy Docs
https://docs.sqlalchemy.org/

### JWT (python-jose)
https://github.com/mpdavis/python-jose

### bcrypt
https://github.com/pyca/bcrypt

---

**Last Updated**: 2025-10-16
**Version**: 2.0.0
**Status**: ✅ Running and Ready
