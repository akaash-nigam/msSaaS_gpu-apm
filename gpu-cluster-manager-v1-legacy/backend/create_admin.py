#!/usr/bin/env python3
"""Create admin user for demo"""

from database import SessionLocal
from models import User
import auth

def create_admin_user():
    db = SessionLocal()

    try:
        # Check if admin exists
        admin = db.query(User).filter(User.email == "admin@example.com").first()

        if admin:
            print("Admin user already exists")
            # Update password
            admin.hashed_password = auth.get_password_hash("admin123")
            admin.role = "admin"
            db.commit()
            print("✅ Updated admin password to: admin123")
        else:
            # Create admin user
            admin = User(
                email="admin@example.com",
                name="Admin User",
                hashed_password=auth.get_password_hash("admin123"),
                role="admin",
                team="Admin Team",
                gpu_quota=99,
                gpu_used=0,
                status="active"
            )
            db.add(admin)
            db.commit()
            print("✅ Created admin user")

        print("\nLogin credentials:")
        print("  Email: admin@example.com")
        print("  Password: admin123")

    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_admin_user()
