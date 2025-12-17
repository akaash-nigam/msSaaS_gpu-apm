# Rename Current Project & Start Fresh

## Better Approach: Keep Current Project Intact

Instead of archiving files within the project, let's:
1. **Rename current project** to `gpu-cluster-manager-v1-legacy`
2. **Create new project** as `gpu-cluster-manager` with proper multi-dashboard architecture
3. **Keep both** for reference and comparison

---

## Step-by-Step Instructions

### Step 1: Rename Current Project

```bash
cd /Users/aakashnigam/Desktop

# Rename current project
mv gpu-cluster-manager gpu-cluster-manager-v1-legacy

# Verify
ls -la | grep gpu-cluster
```

You'll now have:
```
/Users/aakashnigam/Desktop/
└── gpu-cluster-manager-v1-legacy/    # Your current working project
    ├── app/
    │   ├── nodes/
    │   ├── runs/
    │   ├── scheduler/
    │   ├── templates/
    │   ├── analytics/
    │   └── admin/
    ├── backend/
    ├── components/
    └── ... (all your current code)
```

### Step 2: Create New Project Structure

```bash
cd /Users/aakashnigam/Desktop

# Create new project directory
mkdir gpu-cluster-manager
cd gpu-cluster-manager

# Initialize Next.js
npx create-next-app@latest . --typescript --tailwind --app --no-src-dir

# When prompted:
# ✔ Would you like to use TypeScript? Yes
# ✔ Would you like to use ESLint? Yes
# ✔ Would you like to use Tailwind CSS? Yes
# ✔ Would you like to use `app/` directory? Yes
# ✔ Would you like to customize the default import alias? No
```

### Step 3: Create Backend Directory

```bash
cd /Users/aakashnigam/Desktop/gpu-cluster-manager

# Create backend
mkdir backend
cd backend

# Create Python virtual environment
python3 -m venv venv
source venv/bin/activate

# Create requirements.txt
cat > requirements.txt << 'EOF'
fastapi==0.115.0
uvicorn[standard]==0.32.0
sqlalchemy==2.0.36
pydantic==2.10.0
pydantic-settings==2.6.0
python-jose[cryptography]==3.3.0
bcrypt==4.1.2
python-multipart==0.0.9
alembic==1.14.0
python-dotenv==1.0.1
EOF

# Install dependencies
pip install -r requirements.txt
```

### Step 4: Copy Reference Code from Legacy

You can selectively copy components you want to reuse:

```bash
# Example: Copy shared components
cp -r ../gpu-cluster-manager-v1-legacy/components/GPUMetricsChart.tsx ./components/

# Example: Copy backend auth logic
cp ../gpu-cluster-manager-v1-legacy/backend/auth.py ./backend/

# Example: Copy database models (to modify)
cp ../gpu-cluster-manager-v1-legacy/backend/models.py ./backend/
```

---

## New Project Structure

### Frontend Structure

```
gpu-cluster-manager/
├── app/
│   ├── page.tsx                    # Landing page / Portal selector
│   ├── login/
│   │   └── page.tsx                # Shared login
│   │
│   ├── monitoring/                 # 📊 GPU-APM Dashboard
│   │   ├── page.tsx                # Overview
│   │   ├── nodes/
│   │   │   ├── page.tsx            # Node list
│   │   │   └── [id]/page.tsx       # Node detail
│   │   ├── metrics/
│   │   │   └── page.tsx            # Real-time metrics
│   │   └── analytics/
│   │       └── page.tsx            # GPU analytics
│   │
│   ├── training/                   # 🏋️ Training Portal
│   │   ├── page.tsx                # Overview
│   │   ├── jobs/
│   │   │   ├── page.tsx            # Job list
│   │   │   ├── [id]/page.tsx       # Job detail
│   │   │   └── new/page.tsx        # Submit job
│   │   ├── queue/
│   │   │   └── page.tsx            # Queue status
│   │   ├── templates/
│   │   │   ├── page.tsx            # Template library
│   │   │   └── [id]/page.tsx       # Template detail
│   │   └── analytics/
│   │       └── page.tsx            # Training analytics
│   │
│   ├── inference/                  # 🚀 Inference Portal (Future)
│   │   └── page.tsx
│   │
│   ├── rlhf/                       # 🧪 RLHF Studio (Future)
│   │   └── page.tsx
│   │
│   └── admin/                      # ⚙️ Admin Center
│       ├── page.tsx                # Overview
│       ├── users/
│       │   ├── page.tsx            # User list
│       │   └── [id]/page.tsx       # User detail
│       ├── teams/
│       │   └── page.tsx            # Team management
│       ├── nodes/
│       │   ├── page.tsx            # Node management
│       │   └── [id]/page.tsx       # Node config
│       ├── quotas/
│       │   └── page.tsx            # Quota management
│       └── analytics/
│           └── page.tsx            # Platform analytics
│
├── components/
│   ├── DashboardLayout.tsx         # Shared layout
│   ├── MetricCard.tsx              # Reusable metric card
│   ├── GPUMetricsChart.tsx         # GPU metrics chart
│   └── ... (other shared components)
│
├── lib/
│   ├── auth-context.tsx            # Auth provider
│   ├── api/
│   │   ├── monitoring-api.ts       # Monitoring API client
│   │   ├── training-api.ts         # Training API client
│   │   ├── admin-api.ts            # Admin API client
│   │   └── auth-api.ts             # Auth API client
│   └── utils.ts
│
└── package.json
```

### Backend Structure

```
backend/
├── main.py                         # FastAPI app with all routes
├── auth.py                         # Authentication & permissions
├── models.py                       # Database models
├── database.py                     # Database connection
├── init_db.py                      # Initialize database
│
├── services/
│   ├── monitoring_service.py       # GPU monitoring logic
│   ├── training_service.py         # Training job logic
│   ├── admin_service.py            # Admin operations
│   └── scheduler.py                # Job scheduler
│
├── requirements.txt
└── venv/
```

---

## Benefits of Starting Fresh

### 1. **Clean Architecture**
- No old routes to confuse things
- Proper organization from day 1
- Best practices built-in

### 2. **Keep Reference**
- Legacy project intact for reference
- Can copy working code selectively
- Compare old vs new implementations

### 3. **No Technical Debt**
- No migration code
- No backward compatibility
- Clean git history

### 4. **Easy Comparison**
```bash
# Run legacy project
cd /Users/aakashnigam/Desktop/gpu-cluster-manager-v1-legacy
npm run dev  # Runs on port 3000

# Run new project
cd /Users/aakashnigam/Desktop/gpu-cluster-manager
npm run dev  # Runs on port 3001 (or change port)
```

---

## Migration Strategy

### Phase 1: Setup (Day 1)
1. Rename current project to `-v1-legacy`
2. Create new project structure
3. Set up authentication system
4. Create shared `DashboardLayout` component

### Phase 2: Monitoring Dashboard (Week 1)
1. Copy GPU metrics components from legacy
2. Build monitoring pages
3. Test monitoring functionality

### Phase 3: Training Portal (Week 2)
1. Copy job-related components from legacy
2. Build training pages
3. Migrate job submission logic
4. Test training workflow

### Phase 4: Admin Center (Week 3)
1. Copy admin components from legacy
2. Build admin pages
3. Implement user management
4. Test admin functionality

### Phase 5: Backend (Week 3-4)
1. Copy working backend code from legacy
2. Reorganize API routes by dashboard
3. Add dashboard permissions
4. Test all endpoints

### Phase 6: Polish & Launch (Week 4-5)
1. Add missing features
2. Improve UI/UX
3. Write documentation
4. Deploy new version

---

## Quick Start Commands

```bash
# Rename current project
cd /Users/aakashnigam/Desktop
mv gpu-cluster-manager gpu-cluster-manager-v1-legacy

# Create new project
npx create-next-app@latest gpu-cluster-manager --typescript --tailwind --app --no-src-dir
cd gpu-cluster-manager

# Set up backend
mkdir backend
cd backend
python3 -m venv venv
source venv/bin/activate
# (create requirements.txt, then:)
pip install -r requirements.txt

# Start development
# Terminal 1: Frontend
npm run dev

# Terminal 2: Backend (when ready)
cd backend
source venv/bin/activate
python main.py
```

---

## Documentation to Keep

Copy these documentation files to the new project:

```bash
cd /Users/aakashnigam/Desktop/gpu-cluster-manager

# Copy strategy documents
cp ../gpu-cluster-manager-v1-legacy/PRD.md ./
cp ../gpu-cluster-manager-v1-legacy/JOURNEY.md ./
cp ../gpu-cluster-manager-v1-legacy/MULTI_DASHBOARD_ARCHITECTURE.md ./
cp ../gpu-cluster-manager-v1-legacy/CLEAN_SLATE_IMPLEMENTATION.md ./

# Copy history documents (for reference)
cp ../gpu-cluster-manager-v1-legacy/HISTORY_OF_CLUSTER_MANAGEMENT.md ./
cp ../gpu-cluster-manager-v1-legacy/HADOOP_SPARK_ADDENDUM.md ./
cp ../gpu-cluster-manager-v1-legacy/ML_WORKLOAD_ARCHITECTURE_ANALYSIS.md ./
```

---

## Summary

**Old Project:**
```
/Users/aakashnigam/Desktop/gpu-cluster-manager-v1-legacy/
# Keep as-is for reference
# All your current working code
# Can run side-by-side with new project
```

**New Project:**
```
/Users/aakashnigam/Desktop/gpu-cluster-manager/
# Clean slate with proper architecture
# Multi-dashboard from day 1
# No legacy baggage
```

**Advantages:**
- ✅ Complete working reference
- ✅ No data loss
- ✅ Easy comparison
- ✅ Can copy working code
- ✅ Clean git history for new project
- ✅ Both projects can run simultaneously

---

*Document Version: 1.0*
*Last Updated: 2025-10-16*
*Author: GPU Cluster Manager Team*
