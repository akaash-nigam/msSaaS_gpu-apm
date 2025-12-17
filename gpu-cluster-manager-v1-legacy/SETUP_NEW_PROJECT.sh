#!/bin/bash

# GPU Cluster Manager - New Project Setup Script
# This script sets up the new multi-dashboard architecture

set -e  # Exit on error

echo "🚀 Setting up GPU Cluster Manager (Multi-Dashboard Architecture)"
echo "================================================================"

# Change to Desktop
cd /Users/aakashnigam/Desktop

# Create new project directory
echo "📁 Creating new project directory..."
mkdir -p gpu-cluster-manager
cd gpu-cluster-manager

# Initialize Next.js project
echo "⚛️  Initializing Next.js project..."
npx create-next-app@latest . --typescript --tailwind --app --no-src-dir --import-alias "@/*" --use-npm --yes

# Create directory structure
echo "📂 Creating directory structure..."

# Frontend directories
mkdir -p app/monitoring/{nodes,metrics,analytics}
mkdir -p app/training/{jobs,queue,templates,analytics}
mkdir -p app/inference
mkdir -p app/rlhf
mkdir -p app/admin/{users,teams,nodes,quotas,analytics}
mkdir -p components
mkdir -p lib/api
mkdir -p hooks

# Backend directories
mkdir -p backend/services

# Create backend virtual environment
echo "🐍 Setting up Python backend..."
cd backend
python3 -m venv venv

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

# Activate venv and install packages
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

cd ..

# Copy documentation from legacy
echo "📚 Copying documentation..."
cp ../gpu-cluster-manager-v1-legacy/*.md . 2>/dev/null || true

# Copy working backend files from legacy
echo "🔧 Copying backend files from legacy..."
cp ../gpu-cluster-manager-v1-legacy/backend/auth.py backend/ 2>/dev/null || true
cp ../gpu-cluster-manager-v1-legacy/backend/models.py backend/ 2>/dev/null || true
cp ../gpu-cluster-manager-v1-legacy/backend/database.py backend/ 2>/dev/null || true

# Create README
cat > README.md << 'EOF'
# GPU Cluster Manager

Multi-dashboard GPU cluster management platform.

## Architecture

- 📊 **Monitoring Dashboard** - Real-time GPU monitoring
- 🏋️ **Training Portal** - ML training job management
- 🚀 **Inference Portal** - Model serving and deployment
- 🧪 **RLHF Studio** - Model alignment and fine-tuning
- ⚙️ **Admin Center** - Platform administration

## Getting Started

### Frontend

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Backend

```bash
cd backend
source venv/bin/activate
python main.py
```

API available at [http://localhost:8001](http://localhost:8001)

## Documentation

See the various `.md` files for detailed documentation on:
- Architecture decisions
- Implementation guides
- ML workload analysis
- Route migration plans

EOF

echo ""
echo "✅ Setup complete!"
echo ""
echo "📂 Project created at: /Users/aakashnigam/Desktop/gpu-cluster-manager"
echo "📂 Legacy project at: /Users/aakashnigam/Desktop/gpu-cluster-manager-v1-legacy"
echo ""
echo "🎯 Next steps:"
echo "   1. cd /Users/aakashnigam/Desktop/gpu-cluster-manager"
echo "   2. npm install (if not already done)"
echo "   3. npm run dev"
echo ""
echo "📝 Check README.md for more details"
echo ""
