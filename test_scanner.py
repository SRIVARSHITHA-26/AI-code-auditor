#!/usr/bin/env python3
"""Test scanner module"""

import sys
import os
from pathlib import Path

# Change to backend directory
backend_dir = Path(__file__).parent / "backend"
os.chdir(backend_dir)
sys.path.insert(0, str(backend_dir))

from core.scanner import scan_code
from db.database import SessionLocal

# Test code samples
test_python_code = """
import sqlite3
def get_user(user_id):
    conn = sqlite3.connect(':memory:')
    cursor = conn.cursor()
    query = f"SELECT * FROM users WHERE id = {user_id}"
    cursor.execute(query)
    return cursor.fetchone()
"""

test_js_code = """
function searchUsers(query) {
    var url = 'http://api.example.com/users?q=' + query;
    fetch(url)
        .then(r => r.json())
        .then(data => {
            document.getElementById('results').innerHTML = data.html;
        });
}
"""

print("=" * 60)
print("SCANNER MODULE TEST")
print("=" * 60)

db = SessionLocal()

# Test Python scanning
print("\n1️⃣  Testing Python code scanning...")
try:
    results = scan_code("python", test_python_code, db)
    print(f"✓ Python scan successful")
    print(f"   Total issues: {results['summary']['total']}")
    print(f"   High: {results['summary']['high']}, Medium: {results['summary']['medium']}, Low: {results['summary']['low']}")
except Exception as e:
    print(f"✗ Python scan failed: {e}")
    import traceback
    traceback.print_exc()

# Test JavaScript scanning
print("\n2️⃣  Testing JavaScript code scanning...")
try:
    results = scan_code("javascript", test_js_code, db)
    print(f"✓ JavaScript scan successful")
    print(f"   Total issues: {results['summary']['total']}")
    print(f"   High: {results['summary']['high']}, Medium: {results['summary']['medium']}, Low: {results['summary']['low']}")
except Exception as e:
    print(f"✗ JavaScript scan failed: {e}")
    import traceback
    traceback.print_exc()

db.close()
print("\n" + "=" * 60)
print("✅ Scanner test complete!")
print("=" * 60)
