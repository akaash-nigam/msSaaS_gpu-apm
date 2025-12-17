"""
Database Initialization Script
Creates tables and populates with demo data
"""

from datetime import datetime, timedelta
from database import SessionLocal, engine
from models import Base, User, GPUNode, Job, Team
from auth import get_password_hash

def init_database():
    """Initialize database with tables and demo data"""

    print("🔧 Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("✅ Tables created successfully")

    db = SessionLocal()

    try:
        # Check if data already exists
        existing_users = db.query(User).count()
        if existing_users > 0:
            print("⚠️  Database already contains data. Skipping initialization.")
            print(f"   Found {existing_users} users in database.")
            return

        print("\n📦 Creating demo data...\n")

        # ============================================================================
        # Create Teams
        # ============================================================================
        print("1. Creating teams...")

        team_ml = Team(
            name="ML Engineering",
            description="Machine Learning Engineering Team"
        )

        team_research = Team(
            name="Research",
            description="AI Research Team"
        )

        db.add_all([team_ml, team_research])
        db.commit()
        print(f"   ✅ Created {db.query(Team).count()} teams")

        # ============================================================================
        # Create Users
        # ============================================================================
        print("\n2. Creating users...")

        # Admin user with all permissions
        admin_user = User(
            email="admin@example.com",
            hashed_password=get_password_hash("admin123"),
            full_name="Admin User",
            role="admin",
            team_id=team_ml.id,
            can_access_monitoring=True,
            can_access_training=True,
            can_access_inference=True,
            can_access_rlhf=True,
            can_access_admin=True,
        )

        # Regular user with monitoring and training access
        regular_user = User(
            email="user@example.com",
            hashed_password=get_password_hash("user123"),
            full_name="Regular User",
            role="user",
            team_id=team_ml.id,
            can_access_monitoring=True,
            can_access_training=True,
            can_access_inference=False,
            can_access_rlhf=False,
            can_access_admin=False,
        )

        # Researcher with all except admin
        researcher = User(
            email="researcher@example.com",
            hashed_password=get_password_hash("research123"),
            full_name="Research Scientist",
            role="researcher",
            team_id=team_research.id,
            can_access_monitoring=True,
            can_access_training=True,
            can_access_inference=True,
            can_access_rlhf=True,
            can_access_admin=False,
        )

        # ML Engineer
        ml_engineer = User(
            email="ml-engineer@example.com",
            hashed_password=get_password_hash("ml123"),
            full_name="ML Engineer",
            role="engineer",
            team_id=team_ml.id,
            can_access_monitoring=True,
            can_access_training=True,
            can_access_inference=True,
            can_access_rlhf=False,
            can_access_admin=False,
        )

        db.add_all([admin_user, regular_user, researcher, ml_engineer])
        db.commit()

        print(f"   ✅ Created {db.query(User).count()} users")
        print("\n   Demo Credentials:")
        print("   ┌─────────────────────────────────────────────────────┐")
        print("   │ Admin:      admin@example.com / admin123           │")
        print("   │ User:       user@example.com / user123             │")
        print("   │ Researcher: researcher@example.com / research123   │")
        print("   │ Engineer:   ml-engineer@example.com / ml123        │")
        print("   └─────────────────────────────────────────────────────┘")

        # ============================================================================
        # Create GPU Nodes
        # ============================================================================
        print("\n3. Creating GPU nodes...")

        nodes = [
            GPUNode(
                name="aws-us-east-1-node-001",
                provider="AWS",
                region="us-east-1",
                gpu_type="A100",
                gpu_count=8,
                status="active",
                created_at=datetime.utcnow() - timedelta(days=30),
            ),
            GPUNode(
                name="aws-us-east-1-node-002",
                provider="AWS",
                region="us-east-1",
                gpu_type="A100",
                gpu_count=8,
                status="active",
                created_at=datetime.utcnow() - timedelta(days=30),
            ),
            GPUNode(
                name="gcp-us-central1-node-001",
                provider="GCP",
                region="us-central1",
                gpu_type="H100",
                gpu_count=8,
                status="active",
                created_at=datetime.utcnow() - timedelta(days=25),
            ),
            GPUNode(
                name="modal-node-001",
                provider="Modal",
                region="us-east",
                gpu_type="A100",
                gpu_count=4,
                status="active",
                created_at=datetime.utcnow() - timedelta(days=20),
            ),
            GPUNode(
                name="primeintel-node-001",
                provider="PrimeIntellect",
                region="global",
                gpu_type="H100",
                gpu_count=8,
                status="active",
                created_at=datetime.utcnow() - timedelta(days=15),
            ),
            GPUNode(
                name="onprem-cluster-node-001",
                provider="On-Premise",
                region="datacenter-1",
                gpu_type="A100",
                gpu_count=8,
                status="active",
                created_at=datetime.utcnow() - timedelta(days=60),
            ),
            GPUNode(
                name="azure-eastus-node-001",
                provider="Azure",
                region="eastus",
                gpu_type="V100",
                gpu_count=4,
                status="maintenance",
                created_at=datetime.utcnow() - timedelta(days=45),
            ),
        ]

        db.add_all(nodes)
        db.commit()

        total_gpus = sum(node.gpu_count for node in nodes)
        print(f"   ✅ Created {len(nodes)} nodes with {total_gpus} total GPUs")

        # ============================================================================
        # Create Training Jobs
        # ============================================================================
        print("\n4. Creating training jobs...")

        jobs = [
            Job(
                name="LLaMA-7B Fine-tuning",
                command="python train.py --model llama-7b --dataset custom",
                gpu_count=8,
                user_id=admin_user.id,
                status="completed",
                created_at=datetime.utcnow() - timedelta(days=5),
                started_at=datetime.utcnow() - timedelta(days=5, hours=1),
                completed_at=datetime.utcnow() - timedelta(days=4),
            ),
            Job(
                name="BERT Classification Training",
                command="python train_bert.py --epochs 10",
                gpu_count=4,
                user_id=regular_user.id,
                status="running",
                created_at=datetime.utcnow() - timedelta(hours=12),
                started_at=datetime.utcnow() - timedelta(hours=10),
            ),
            Job(
                name="GPT-2 Pretraining",
                command="deepspeed train_gpt2.py --config config.json",
                gpu_count=16,
                user_id=researcher.id,
                status="queued",
                created_at=datetime.utcnow() - timedelta(hours=2),
            ),
            Job(
                name="ResNet Image Classification",
                command="python train_resnet.py --dataset imagenet",
                gpu_count=4,
                user_id=ml_engineer.id,
                status="running",
                created_at=datetime.utcnow() - timedelta(hours=6),
                started_at=datetime.utcnow() - timedelta(hours=5),
            ),
            Job(
                name="T5 Translation Model",
                command="python train_t5.py --task translation",
                gpu_count=8,
                user_id=researcher.id,
                status="completed",
                created_at=datetime.utcnow() - timedelta(days=10),
                started_at=datetime.utcnow() - timedelta(days=10, hours=2),
                completed_at=datetime.utcnow() - timedelta(days=8),
            ),
            Job(
                name="ViT Vision Transformer",
                command="python train_vit.py --epochs 20",
                gpu_count=4,
                user_id=ml_engineer.id,
                status="queued",
                created_at=datetime.utcnow() - timedelta(hours=1),
            ),
            Job(
                name="Stable Diffusion Fine-tune",
                command="python train_sd.py --dataset custom-art",
                gpu_count=8,
                user_id=admin_user.id,
                status="failed",
                created_at=datetime.utcnow() - timedelta(days=3),
                started_at=datetime.utcnow() - timedelta(days=3, hours=1),
                completed_at=datetime.utcnow() - timedelta(days=3, hours=2),
            ),
        ]

        db.add_all(jobs)
        db.commit()

        print(f"   ✅ Created {len(jobs)} training jobs")

        # ============================================================================
        # Summary
        # ============================================================================
        print("\n" + "="*60)
        print("✨ Database initialization complete!")
        print("="*60)
        print("\n📊 Summary:")
        print(f"   • Teams: {db.query(Team).count()}")
        print(f"   • Users: {db.query(User).count()}")
        print(f"   • GPU Nodes: {db.query(GPUNode).count()}")
        print(f"   • Total GPUs: {total_gpus}")
        print(f"   • Training Jobs: {db.query(Job).count()}")
        print(f"     - Running: {db.query(Job).filter(Job.status == 'running').count()}")
        print(f"     - Queued: {db.query(Job).filter(Job.status == 'queued').count()}")
        print(f"     - Completed: {db.query(Job).filter(Job.status == 'completed').count()}")
        print(f"     - Failed: {db.query(Job).filter(Job.status == 'failed').count()}")

        print("\n🚀 Next steps:")
        print("   1. Start the backend: cd backend && python main.py")
        print("   2. Start the frontend: npm run dev")
        print("   3. Visit http://localhost:3000 and login with demo credentials")
        print("\n")

    except Exception as e:
        print(f"\n❌ Error during initialization: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    print("\n" + "="*60)
    print("GPU Cluster Manager - Database Initialization")
    print("="*60 + "\n")
    init_database()
