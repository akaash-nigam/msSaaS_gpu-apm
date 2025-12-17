# Multi-Dashboard Architecture: Unified Auth, Specialized Experiences

## Executive Summary

**Vision:** 4-5 specialized dashboards, all connected through a single authentication and authorization system.

**Core Principle:** "One login, multiple specialized workspaces"

---

## The 5 Dashboards

### 1. GPU-APM Dashboard (Monitoring & Observability)
**URL:** `https://cluster.company.com/monitoring`
**Icon:** 📊
**Target:** System Admins, DevOps, SREs
**Purpose:** Real-time GPU and cluster health monitoring

**Focus:**
- Real-time GPU metrics across all nodes
- Node health and status
- Cluster-wide utilization
- Alerts and anomalies
- Historical performance data

---

### 2. Training Portal (ML Training Workloads)
**URL:** `https://cluster.company.com/training`
**Icon:** 🏋️
**Target:** Data Scientists, ML Researchers
**Purpose:** Submit and monitor training jobs

**Focus:**
- Job submission and queue management
- Training progress (loss, accuracy)
- Experiment tracking and comparison
- Checkpoint management
- Resource allocation

---

### 3. Inference Portal (Model Serving)
**URL:** `https://cluster.company.com/inference`
**Icon:** 🚀
**Target:** ML Engineers, Platform Teams
**Purpose:** Deploy and scale model serving

**Focus:**
- Model deployment
- Autoscaling configuration
- Latency and throughput monitoring
- A/B testing and canary deployments
- Request logs and debugging

---

### 4. RLHF Studio (Alignment & Fine-tuning)
**URL:** `https://cluster.company.com/rlhf`
**Icon:** 🧪
**Target:** Research Scientists, AI Safety Teams
**Purpose:** Fine-tune models with reinforcement learning

**Focus:**
- RLHF run configuration
- Multi-model orchestration
- Reward curve visualization
- Response quality inspection
- Model comparison and checkpointing

---

### 5. Admin Center (Platform Administration)
**URL:** `https://cluster.company.com/admin`
**Icon:** ⚙️
**Target:** Administrators, Finance Teams
**Purpose:** Manage users, resources, and costs

**Focus:**
- User and team management
- GPU node configuration
- Quota and budget management
- Cost analytics and chargebacks
- System configuration

---

## Unified Authentication Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Authentication Layer                     │
│                     (Single Sign-On)                         │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  Auth Service (FastAPI + JWT)                         │  │
│  │  - Login endpoint                                     │  │
│  │  - Token generation                                   │  │
│  │  - Token validation                                   │  │
│  │  - Session management                                 │  │
│  │  - SSO integration (LDAP, OAuth, SAML)               │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ JWT Token
                              │
          ┌───────────────────┼───────────────────┐
          │                   │                   │
          ▼                   ▼                   ▼
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│   GPU-APM        │  │    Training      │  │   Inference      │
│   Dashboard      │  │    Portal        │  │   Portal         │
│                  │  │                  │  │                  │
│  Same JWT token  │  │  Same JWT token  │  │  Same JWT token  │
└──────────────────┘  └──────────────────┘  └──────────────────┘

          ┌───────────────────┼───────────────────┐
          │                   │
          ▼                   ▼
┌──────────────────┐  ┌──────────────────┐
│   RLHF Studio    │  │   Admin Center   │
│                  │  │                  │
│  Same JWT token  │  │  Same JWT token  │
└──────────────────┘  └──────────────────┘
```

### How It Works

**Step 1: User logs in (once)**
```
User → https://cluster.company.com/login
      ↓
Enter: email + password
      ↓
Backend: Validates credentials
      ↓
Backend: Generates JWT token
      ↓
Frontend: Stores token in localStorage
```

**Step 2: User accesses any dashboard**
```
User navigates to /training or /inference or /monitoring
      ↓
Frontend: Reads JWT from localStorage
      ↓
Frontend: Includes JWT in API requests
      ↓
Backend: Validates JWT
      ↓
Backend: Checks user permissions
      ↓
Backend: Returns data if authorized
```

**Step 3: User switches dashboards**
```
User: Clicks "Switch to Inference Portal"
      ↓
Frontend: Routes to /inference
      ↓
Frontend: JWT still valid (same token)
      ↓
No need to re-login!
```

---

## Shared Authentication System

### Database Schema (Shared)

```sql
-- Users table (shared across all dashboards)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'user',  -- admin, engineer, scientist, viewer
    team_id INTEGER REFERENCES teams(id),
    status VARCHAR(50) DEFAULT 'active',

    -- Dashboard permissions
    can_access_monitoring BOOLEAN DEFAULT TRUE,
    can_access_training BOOLEAN DEFAULT TRUE,
    can_access_inference BOOLEAN DEFAULT FALSE,  -- Maybe restricted
    can_access_rlhf BOOLEAN DEFAULT FALSE,       -- Research only
    can_access_admin BOOLEAN DEFAULT FALSE,       -- Admin only

    created_at TIMESTAMP DEFAULT NOW(),
    last_login TIMESTAMP
);

-- Dashboard access log
CREATE TABLE dashboard_access_log (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    dashboard VARCHAR(50) NOT NULL,  -- 'monitoring', 'training', 'inference', 'rlhf', 'admin'
    accessed_at TIMESTAMP DEFAULT NOW(),
    ip_address VARCHAR(50),
    user_agent TEXT
);
```

### Backend: Unified Auth Service

```python
# backend/auth.py (Enhanced)

from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
import bcrypt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from database import get_db
import models

# Security configuration
SECRET_KEY = "your-secret-key-change-in-production-gpu-cluster-2025"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    """Create JWT token with user permissions"""
    to_encode = data.copy()

    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    """Validate token and get user (used by all dashboards)"""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(models.User).filter(models.User.email == email).first()
    if user is None:
        raise credentials_exception

    return user

# Dashboard-specific permission checks
def require_monitoring_access(current_user: models.User = Depends(get_current_user)):
    """Require access to Monitoring Dashboard"""
    if not current_user.can_access_monitoring:
        raise HTTPException(status_code=403, detail="No access to Monitoring Dashboard")
    return current_user

def require_training_access(current_user: models.User = Depends(get_current_user)):
    """Require access to Training Portal"""
    if not current_user.can_access_training:
        raise HTTPException(status_code=403, detail="No access to Training Portal")
    return current_user

def require_inference_access(current_user: models.User = Depends(get_current_user)):
    """Require access to Inference Portal"""
    if not current_user.can_access_inference:
        raise HTTPException(status_code=403, detail="No access to Inference Portal")
    return current_user

def require_rlhf_access(current_user: models.User = Depends(get_current_user)):
    """Require access to RLHF Studio"""
    if not current_user.can_access_rlhf:
        raise HTTPException(status_code=403, detail="No access to RLHF Studio")
    return current_user

def require_admin_access(current_user: models.User = Depends(get_current_user)):
    """Require admin access"""
    if not current_user.can_access_admin:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# Log dashboard access
def log_dashboard_access(user_id: int, dashboard: str, db: Session, request):
    """Log when user accesses a dashboard"""
    log_entry = models.DashboardAccessLog(
        user_id=user_id,
        dashboard=dashboard,
        ip_address=request.client.host,
        user_agent=request.headers.get("user-agent", "")
    )
    db.add(log_entry)
    db.commit()
```

### Backend: Dashboard-Specific Routes

```python
# backend/main.py

from fastapi import FastAPI, Depends
from auth import (
    require_monitoring_access,
    require_training_access,
    require_inference_access,
    require_rlhf_access,
    require_admin_access,
    log_dashboard_access
)

app = FastAPI()

# ==================== GPU-APM Dashboard Routes ====================

@app.get("/monitoring/metrics")
def get_monitoring_metrics(
    current_user = Depends(require_monitoring_access),
    db: Session = Depends(get_db)
):
    log_dashboard_access(current_user.id, "monitoring", db, request)
    # Return GPU metrics
    return get_gpu_metrics()

@app.get("/monitoring/nodes")
def get_nodes(current_user = Depends(require_monitoring_access)):
    # Return node status
    return get_all_nodes()

# ==================== Training Portal Routes ====================

@app.post("/training/jobs")
def submit_training_job(
    job_data: TrainingJobRequest,
    current_user = Depends(require_training_access),
    db: Session = Depends(get_db)
):
    log_dashboard_access(current_user.id, "training", db, request)
    # Submit training job
    return create_training_job(job_data, current_user)

@app.get("/training/jobs")
def list_training_jobs(current_user = Depends(require_training_access)):
    # List user's jobs
    return get_jobs_for_user(current_user.id)

# ==================== Inference Portal Routes ====================

@app.post("/inference/services")
def deploy_inference_service(
    service_data: InferenceServiceRequest,
    current_user = Depends(require_inference_access),
    db: Session = Depends(get_db)
):
    log_dashboard_access(current_user.id, "inference", db, request)
    # Deploy inference service
    return create_inference_service(service_data, current_user)

@app.get("/inference/services")
def list_inference_services(current_user = Depends(require_inference_access)):
    # List user's services
    return get_services_for_user(current_user.id)

# ==================== RLHF Studio Routes ====================

@app.post("/rlhf/runs")
def start_rlhf_run(
    rlhf_config: RLHFRunRequest,
    current_user = Depends(require_rlhf_access),
    db: Session = Depends(get_db)
):
    log_dashboard_access(current_user.id, "rlhf", db, request)
    # Start RLHF run
    return create_rlhf_run(rlhf_config, current_user)

@app.get("/rlhf/runs")
def list_rlhf_runs(current_user = Depends(require_rlhf_access)):
    # List user's RLHF runs
    return get_rlhf_runs_for_user(current_user.id)

# ==================== Admin Center Routes ====================

@app.get("/admin/users")
def list_all_users(
    current_user = Depends(require_admin_access),
    db: Session = Depends(get_db)
):
    log_dashboard_access(current_user.id, "admin", db, request)
    # List all users
    return db.query(models.User).all()

@app.put("/admin/users/{user_id}/permissions")
def update_user_permissions(
    user_id: int,
    permissions: UserPermissionsUpdate,
    current_user = Depends(require_admin_access),
    db: Session = Depends(get_db)
):
    # Update user dashboard permissions
    user = db.query(models.User).filter(models.User.id == user_id).first()
    user.can_access_monitoring = permissions.can_access_monitoring
    user.can_access_training = permissions.can_access_training
    user.can_access_inference = permissions.can_access_inference
    user.can_access_rlhf = permissions.can_access_rlhf
    user.can_access_admin = permissions.can_access_admin
    db.commit()
    return {"message": "Permissions updated"}
```

---

## Frontend: Unified Navigation

### Shared Layout Component

```typescript
// components/DashboardLayout.tsx

import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';

export default function DashboardLayout({ children, currentDashboard }) {
  const { user, logout } = useAuth();
  const router = useRouter();

  const dashboards = [
    {
      id: 'monitoring',
      name: 'GPU-APM',
      icon: '📊',
      path: '/monitoring',
      enabled: user?.can_access_monitoring
    },
    {
      id: 'training',
      name: 'Training',
      icon: '🏋️',
      path: '/training',
      enabled: user?.can_access_training
    },
    {
      id: 'inference',
      name: 'Inference',
      icon: '🚀',
      path: '/inference',
      enabled: user?.can_access_inference
    },
    {
      id: 'rlhf',
      name: 'RLHF Studio',
      icon: '🧪',
      path: '/rlhf',
      enabled: user?.can_access_rlhf
    },
    {
      id: 'admin',
      name: 'Admin',
      icon: '⚙️',
      path: '/admin',
      enabled: user?.can_access_admin
    }
  ];

  return (
    <div className="dashboard-layout">
      {/* Top Navigation Bar */}
      <header className="top-nav">
        <div className="logo">GPU Cluster Platform</div>

        {/* Dashboard Switcher */}
        <nav className="dashboard-switcher">
          {dashboards
            .filter(d => d.enabled)
            .map(dashboard => (
              <button
                key={dashboard.id}
                className={currentDashboard === dashboard.id ? 'active' : ''}
                onClick={() => router.push(dashboard.path)}
              >
                <span className="icon">{dashboard.icon}</span>
                <span className="name">{dashboard.name}</span>
              </button>
            ))}
        </nav>

        {/* User Menu */}
        <div className="user-menu">
          <span>{user?.name}</span>
          <button onClick={logout}>Logout</button>
        </div>
      </header>

      {/* Dashboard Content */}
      <main className="dashboard-content">
        {children}
      </main>
    </div>
  );
}
```

### Dashboard-Specific Pages

```typescript
// app/monitoring/page.tsx
import DashboardLayout from '@/components/DashboardLayout';

export default function MonitoringDashboard() {
  return (
    <DashboardLayout currentDashboard="monitoring">
      <h1>GPU-APM Dashboard</h1>
      {/* GPU metrics, node health, etc. */}
    </DashboardLayout>
  );
}

// app/training/page.tsx
import DashboardLayout from '@/components/DashboardLayout';

export default function TrainingPortal() {
  return (
    <DashboardLayout currentDashboard="training">
      <h1>Training Portal</h1>
      {/* Job submission, job list, etc. */}
    </DashboardLayout>
  );
}

// app/inference/page.tsx
import DashboardLayout from '@/components/DashboardLayout';

export default function InferencePortal() {
  return (
    <DashboardLayout currentDashboard="inference">
      <h1>Inference Portal</h1>
      {/* Service deployment, autoscaling, etc. */}
    </DashboardLayout>
  );
}

// app/rlhf/page.tsx
import DashboardLayout from '@/components/DashboardLayout';

export default function RLHFStudio() {
  return (
    <DashboardLayout currentDashboard="rlhf">
      <h1>RLHF Studio</h1>
      {/* RLHF configuration, runs, etc. */}
    </DashboardLayout>
  );
}

// app/admin/page.tsx
import DashboardLayout from '@/components/DashboardLayout';

export default function AdminCenter() {
  return (
    <DashboardLayout currentDashboard="admin">
      <h1>Admin Center</h1>
      {/* User management, quotas, etc. */}
    </DashboardLayout>
  );
}
```

### Shared Auth Context

```typescript
// lib/auth-context.tsx

import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from './auth-api';

interface User {
  id: number;
  email: string;
  name: string;
  role: string;
  can_access_monitoring: boolean;
  can_access_training: boolean;
  can_access_inference: boolean;
  can_access_rlhf: boolean;
  can_access_admin: boolean;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('auth_token');
    if (token) {
      authAPI.getMe().then(response => {
        if (response.data) {
          setUser(response.data);
        }
      });
    }
  }, []);

  const login = async (email: string, password: string) => {
    const response = await authAPI.login({ username: email, password });
    if (response.data) {
      setUser(response.data.user);
      localStorage.setItem('auth_token', response.data.access_token);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{
      user,
      login,
      logout,
      isAuthenticated: !!user
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
```

---

## Permission Matrix

### Dashboard Access by Role

| Role | Monitoring | Training | Inference | RLHF | Admin |
|------|------------|----------|-----------|------|-------|
| **Admin** | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full |
| **ML Engineer** | ✅ Read | ✅ Full | ✅ Full | ❌ No | ❌ No |
| **Data Scientist** | ✅ Read | ✅ Full | ✅ Read | ❌ No | ❌ No |
| **Research Scientist** | ✅ Read | ✅ Full | ❌ No | ✅ Full | ❌ No |
| **DevOps/SRE** | ✅ Full | ✅ Read | ✅ Read | ❌ No | ✅ Partial |
| **Viewer** | ✅ Read | ✅ Read | ✅ Read | ❌ No | ❌ No |

### Granular Permissions

```python
# Each dashboard can have multiple permission levels
class DashboardPermission:
    NONE = 0     # Cannot access
    READ = 1     # Can view only
    WRITE = 2    # Can create/modify own resources
    ADMIN = 3    # Can manage all resources

# Example: User with mixed permissions
user = User(
    email="alice@company.com",
    monitoring_permission=DashboardPermission.READ,   # Can view metrics
    training_permission=DashboardPermission.WRITE,    # Can submit jobs
    inference_permission=DashboardPermission.ADMIN,   # Can manage all services
    rlhf_permission=DashboardPermission.NONE,         # No access
    admin_permission=DashboardPermission.NONE         # No access
)
```

---

## User Journey Examples

### Example 1: Data Scientist's Daily Flow

**Morning:**
1. Login at `https://cluster.company.com/login`
2. Lands on **Training Portal** (default for their role)
3. Submits 3 training jobs
4. Switches to **Monitoring Dashboard** to check GPU availability
5. Returns to **Training Portal** to view job progress
6. No re-login needed for dashboard switches

**Afternoon:**
7. Gets notification: job completed
8. Opens **Training Portal**, downloads checkpoints
9. Switches to **Inference Portal** to deploy model
10. Realizes they don't have inference access
11. Contacts admin to request access

### Example 2: ML Engineer's Deployment Flow

**Deploy Pipeline:**
1. Login once
2. Opens **Training Portal** to check if model training completed
3. Switches to **Inference Portal** to deploy model
4. Configures autoscaling settings
5. Switches to **Monitoring Dashboard** to watch GPU usage
6. Switches back to **Inference Portal** to monitor latency
7. All seamless, no re-authentication

### Example 3: Admin's Management Tasks

**Weekly Review:**
1. Login to **Admin Center**
2. Reviews user access logs across all dashboards
3. Sees that Alice needs inference access
4. Grants Alice `can_access_inference = true`
5. Switches to **Monitoring Dashboard** to check cluster health
6. Switches to **Training Portal** to review job efficiency
7. Switches back to **Admin Center** to adjust GPU quotas

---

## Implementation Roadmap

### Phase 1: Unified Auth Foundation (Week 1-2)

- [ ] Enhance user model with dashboard permissions
- [ ] Update JWT token to include permissions
- [ ] Create permission check decorators
- [ ] Add dashboard access logging
- [ ] Build shared `DashboardLayout` component
- [ ] Create `AuthProvider` context

### Phase 2: Refactor Existing to "Training Portal" (Week 3)

- [ ] Move current dashboard to `/training` route
- [ ] Add Training Portal branding
- [ ] Integrate with unified auth
- [ ] Test permission system

### Phase 3: Build Monitoring Dashboard (Week 4-5)

- [ ] Create `/monitoring` routes
- [ ] Build GPU metrics visualization (GPU-APM features)
- [ ] Add node health monitoring
- [ ] Integrate with unified auth

### Phase 4: Build Inference Portal (Week 6-10)

- [ ] Create `/inference` routes
- [ ] Build service deployment UI
- [ ] Implement autoscaling controls
- [ ] Add latency monitoring
- [ ] Integrate with unified auth

### Phase 5: Build RLHF Studio (Week 11-16)

- [ ] Create `/rlhf` routes
- [ ] Build RLHF configuration UI
- [ ] Implement multi-model orchestration
- [ ] Add reward visualization
- [ ] Integrate with unified auth

### Phase 6: Build Admin Center (Week 17-18)

- [ ] Create `/admin` routes
- [ ] Build user management UI
- [ ] Add permission management
- [ ] Create cost analytics dashboard
- [ ] Integrate with unified auth

---

## File Structure

```
gpu-cluster-platform/
├── backend/
│   ├── auth.py                    # Unified auth service
│   ├── main.py                    # Main API with all dashboard routes
│   ├── models.py                  # Database models
│   ├── database.py                # Database connection
│   │
│   ├── services/
│   │   ├── monitoring_service.py  # GPU-APM monitoring
│   │   ├── training_service.py    # Training job management
│   │   ├── inference_service.py   # Inference deployment
│   │   ├── rlhf_service.py        # RLHF orchestration
│   │   └── admin_service.py       # Admin operations
│   │
│   └── requirements.txt
│
├── frontend/
│   ├── app/
│   │   ├── login/
│   │   │   └── page.tsx           # Login page (shared)
│   │   │
│   │   ├── monitoring/            # GPU-APM Dashboard
│   │   │   ├── page.tsx
│   │   │   ├── nodes/
│   │   │   └── metrics/
│   │   │
│   │   ├── training/              # Training Portal
│   │   │   ├── page.tsx
│   │   │   ├── jobs/
│   │   │   └── experiments/
│   │   │
│   │   ├── inference/             # Inference Portal
│   │   │   ├── page.tsx
│   │   │   ├── services/
│   │   │   └── deployments/
│   │   │
│   │   ├── rlhf/                  # RLHF Studio
│   │   │   ├── page.tsx
│   │   │   ├── runs/
│   │   │   └── responses/
│   │   │
│   │   └── admin/                 # Admin Center
│   │       ├── page.tsx
│   │       ├── users/
│   │       └── quotas/
│   │
│   ├── components/
│   │   ├── DashboardLayout.tsx    # Shared layout
│   │   ├── Navbar.tsx             # Shared navigation
│   │   └── UserMenu.tsx           # Shared user menu
│   │
│   ├── lib/
│   │   ├── auth-api.ts            # Auth API client
│   │   └── auth-context.tsx       # Auth context provider
│   │
│   └── package.json
│
└── README.md
```

---

## Key Benefits

### 1. **Single Sign-On Experience**
- Users log in once, access all dashboards they have permission for
- No need to manage multiple accounts
- Seamless dashboard switching

### 2. **Granular Access Control**
- Admins can control who accesses which dashboard
- Different roles get different default dashboards
- Easy to add/remove permissions

### 3. **Unified Audit Trail**
- Track which users access which dashboards
- Monitor usage patterns
- Investigate security incidents

### 4. **Scalable Architecture**
- Easy to add new dashboards (just add permission check)
- Shared authentication reduces code duplication
- Consistent UX across all dashboards

### 5. **Better User Experience**
- Consistent navigation
- Familiar interface across dashboards
- Clear indication of which dashboard you're in

---

## Summary

**Architecture:** 5 specialized dashboards + 1 unified auth system

**Dashboards:**
1. 📊 GPU-APM Dashboard (Monitoring)
2. 🏋️ Training Portal (ML Training)
3. 🚀 Inference Portal (Model Serving)
4. 🧪 RLHF Studio (Alignment)
5. ⚙️ Admin Center (Management)

**Auth System:**
- Single JWT token valid across all dashboards
- Granular permission control per dashboard
- Access logging for audit trail
- SSO integration ready

**User Experience:**
- One login, access all dashboards (that you have permission for)
- Seamless switching between dashboards
- Consistent navigation and UX
- Role-based default dashboard

---

*Document Version: 1.0*
*Last Updated: 2025-10-16*
*Author: GPU Cluster Manager Team*
