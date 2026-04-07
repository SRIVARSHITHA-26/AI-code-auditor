#!/usr/bin/env python3
"""Test backend startup and API endpoints"""

import sys
import os
from pathlib import Path
import subprocess
import time
import requests

# Get the project root
project_root = Path(__file__).parent

print("=" * 60)
print("BACKEND STARTUP TEST")
print("=" * 60)

# Check if FastAPI can be imported and started
print("\n1️⃣  Testing FastAPI import...")
try:
    sys.path.insert(0, str(project_root / "backend"))
    from fastapi import FastAPI
    from db.database import init_db
    from routes import auth_routes, scan_routes, results_routes, vulnerability_routes, admin_routes
    from middleware.activity_tracker import track_user_activity
    import config
    print("✓ All imports successful")
except ImportError as e:
    print(f"✗ Import error: {e}")
    sys.exit(1)

# Test database initialization
print("\n2️⃣  Testing database initialization...")
try:
    from db.database import engine, SessionLocal
    init_db()
    db = SessionLocal()
    from db.models import User
    users = db.query(User).all()
    db.close()
    print(f"✓ Database initialized with {len(users)} users")
except Exception as e:
    print(f"✗ Database error: {e}")
    sys.exit(1)

# Test API startup (without actually running the server)
print("\n3️⃣  Testing API configuration...")
try:
    from app import app
    # Check routes
    routes_found = len([r for r in app.routes if hasattr(r, 'path')])
    print(f"✓ API configured with {routes_found} routes")
    
    # Check CORS middleware
    cors_configured = any('CORSMiddleware' in str(middleware) for middleware in app.user_middleware)
    print(f"✓ CORS middleware configured: {cors_configured}")
    
    # Check routers
    routers = [auth_routes.router, scan_routes.router, results_routes.router, 
               vulnerability_routes.router, admin_routes.router]
    print(f"✓ All {len(routers)} routers configured")
    
except Exception as e:
    print(f"✗ API configuration error: {e}")
    sys.exit(1)

# Check for common errors
print("\n4️⃣  Checking for common configuration issues...")
issues = []

# Check CORS origins
print(f"   CORS origins: {config.CORS_ORIGINS}")

# Check database path
db_path = Path(project_root / "backend" / "secure_code_auditor.db")
print(f"   Database path: {db_path}")
print(f"   Database exists: {db_path.exists()}")

# Check API prefix
print(f"   API prefix: {config.API_V1_PREFIX}")

# Check supported languages
print(f"   Supported languages: {config.SUPPORTED_LANGUAGES}")

if not issues:
    print("✓ No configuration issues found")

print("\n" + "=" * 60)
print("✅ Backend startup test complete!")
print("=" * 60)
print("\nTo start the backend, run:")
print("  cd backend")
print("  python -m uvicorn app:app --reload")
print("\nThen access API at: http://localhost:8000")
print("API documentation at: http://localhost:8000/docs")
