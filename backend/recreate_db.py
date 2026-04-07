"""
Recreate Database Script

This script will:
1. Delete the existing database
2. Recreate it with the new schema (including email and role fields)
3. Seed with default admin user
"""

import os
import sys

# Add current directory to path
sys.path.insert(0, os.path.dirname(__file__))

from db.database import engine, init_db
from db.models import Base

def recreate_database():
    """Drop all tables and recreate them"""
    print("=" * 50)
    print("DATABASE RECREATION SCRIPT")
    print("=" * 50)
    
    # Get database file path
    db_file = "secure_code_auditor.db"
    
    # Delete existing database if it exists
    if os.path.exists(db_file):
        print(f"\n🗑️  Deleting existing database: {db_file}")
        os.remove(db_file)
        print("✓ Database deleted")
    
    # Create all tables with new schema
    print("\n📋 Creating tables with new schema...")
    Base.metadata.create_all(bind=engine)
    print("✓ Tables created")
    
    # Initialize database with seed data
    print("\n🌱 Seeding database...")
    init_db()
    
    print("\n" + "=" * 50)
    print("DATABASE RECREATED SUCCESSFULLY!")
    print("=" * 50)
    print("\n✓ New schema includes:")
    print("  - User.email (required)")
    print("  - User.role (admin/user)")
    print("  - User.created_at")
    print("  - User.last_login")
    print("\n✓ Default admin user:")
    print("  - Username: admin")
    print("  - Email: admin@securecode.ai")
    print("  - Password: admin123")
    print("  - Role: admin")
    print("\n🚀 You can now start the backend server!")

if __name__ == "__main__":
    try:
        recreate_database()
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
