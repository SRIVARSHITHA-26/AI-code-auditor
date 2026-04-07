"""
Database Migration Script
Adds activity tracking fields to User table

This script adds:
- last_active: DateTime field for tracking last user activity
- ip_address: String field for storing user IP addresses

Run this script ONCE to upgrade your database:
    python backend/migrate_add_activity_tracking.py
"""

import sys
from pathlib import Path

# Add backend to path
backend_dir = Path(__file__).parent
sys.path.insert(0, str(backend_dir))

from sqlalchemy import create_engine, text
import config

def migrate():
    """Add activity tracking columns to users table"""
    print("=" * 60)
    print("🔄 Database Migration: Adding Activity Tracking")
    print("=" * 60)
    
    engine = create_engine(config.DATABASE_URL)
    
    try:
        with engine.connect() as conn:
            # Check if columns already exist
            result = conn.execute(text("PRAGMA table_info(users)"))
            columns = [row[1] for row in result.fetchall()]
            
            # Add last_active column if it doesn't exist
            if 'last_active' not in columns:
                print("\n✓ Adding 'last_active' column to users table...")
                conn.execute(text("ALTER TABLE users ADD COLUMN last_active DATETIME"))
                conn.commit()
                print("  ✅ Column 'last_active' added successfully")
            else:
                print("\n⚠️  Column 'last_active' already exists, skipping...")
            
            # Add ip_address column if it doesn't exist
            if 'ip_address' not in columns:
                print("\n✓ Adding 'ip_address' column to users table...")
                conn.execute(text("ALTER TABLE users ADD COLUMN ip_address VARCHAR(45)"))
                conn.commit()
                print("  ✅ Column 'ip_address' added successfully")
            else:
                print("\n⚠️  Column 'ip_address' already exists, skipping...")
            
            print("\n" + "=" * 60)
            print("✅ Migration completed successfully!")
            print("=" * 60)
            print("\nYour database now supports real-time activity tracking.")
            print("The admin dashboard will display live user activity.\n")
            
    except Exception as e:
        print(f"\n❌ Migration failed: {e}")
        print("\nPlease ensure:")
        print("1. The database file exists")
        print("2. No other process is using the database")
        print("3. You have write permissions\n")
        sys.exit(1)
    
    finally:
        engine.dispose()


if __name__ == "__main__":
    migrate()
