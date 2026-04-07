#!/usr/bin/env python3
"""Database verification script"""

import sys
import os
from pathlib import Path

# Change to backend directory
backend_dir = Path(__file__).parent / "backend"
os.chdir(backend_dir)
sys.path.insert(0, str(backend_dir))

from db.database import engine, SessionLocal, init_db
from db.models import User, ScanResult, Vulnerability, VulnerabilityDefinition, Base

print("=" * 60)
print("DATABASE VERIFICATION")
print("=" * 60)

# Initialize database
print("\n1️⃣  Initializing database...")
init_db()
print("✓ Database initialized")

# Check tables
print("\n2️⃣  Checking database tables...")
inspector = __import__('sqlalchemy').inspect(engine)
tables = inspector.get_table_names()
print(f"✓ Tables found: {tables}")

# Check users
db = SessionLocal()
users = db.query(User).all()
print(f"\n3️⃣  Checking users...")
print(f"✓ Total users: {len(users)}")
for user in users:
    print(f"   - {user.username} ({user.role})")

# Check vulnerability definitions
vulns = db.query(VulnerabilityDefinition).all()
print(f"\n4️⃣  Checking vulnerability definitions...")
print(f"✓ Total definitions: {len(vulns)}")

db.close()
print("\n" + "=" * 60)
print("✅ Database verification complete!")
print("=" * 60)
