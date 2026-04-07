"""
Database connection and session management

This module sets up SQLAlchemy engine and provides session management.
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from typing import Generator
import config

# Create database engine
engine = create_engine(
    config.DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in config.DATABASE_URL else {}
)

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    """
    Dependency function for FastAPI routes to get a database session.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def migrate_db():
    """Add new columns to existing tables if they don't exist (safe for SQLite)."""
    from sqlalchemy import text
    with engine.connect() as conn:
        migration_statements = [
            "ALTER TABLE scan_results ADD COLUMN user_id INTEGER REFERENCES users(id)",
            "ALTER TABLE scan_results ADD COLUMN filename VARCHAR(255)",
            "ALTER TABLE scan_results ADD COLUMN language VARCHAR(20) DEFAULT 'python'",
            "ALTER TABLE scan_results ADD COLUMN created_at DATETIME",
            "ALTER TABLE scan_results ADD COLUMN total_issues INTEGER DEFAULT 0",
            "ALTER TABLE scan_results ADD COLUMN high_issues INTEGER DEFAULT 0",
            "ALTER TABLE scan_results ADD COLUMN medium_issues INTEGER DEFAULT 0",
            "ALTER TABLE scan_results ADD COLUMN low_issues INTEGER DEFAULT 0"
        ]

        for sql in migration_statements:
            try:
                conn.execute(text(sql))
                conn.commit()
            except Exception:
                pass  # Column already exists – safe to ignore


def init_db():
    """
    Initialize the database by creating all tables and seeding default data.
    
    This function:
    1. Creates all tables defined in models.py
    2. Seeds a default admin user (username: admin, password: admin123)
    3. Seeds default vulnerability definitions
    """
    from db.models import Base, User, VulnerabilityDefinition
    
    # Create all tables
    Base.metadata.create_all(bind=engine)
    
    # Run migrations (adds new columns to existing tables)
    migrate_db()
    
    # Create a session for seeding
    db = SessionLocal()
    
    try:
        # Seed admin user if not exists
        admin_user = db.query(User).filter(User.username == "admin").first()
        if not admin_user:
            admin_user = User(
                username="admin",
                email="admin@securecode.ai",
                password_hash=User.hash_password("admin123"),
                role="admin",
                status="active"
            )
            db.add(admin_user)
            print("✓ Created admin user (username: admin, email: admin@securecode.ai, password: admin123)")
        
        # Seed a test regular user
        test_user = db.query(User).filter(User.username == "testuser").first()
        if not test_user:
            test_user = User(
                username="testuser",
                email="testuser@securecode.ai",
                password_hash=User.hash_password("test123"),
                role="user",
                status="active"
            )
            db.add(test_user)
            print("✓ Created test user (username: testuser, password: test123)")
        
        # Seed default vulnerability definitions if not exists
        default_vulns = [
            {
                "type": "SQL Injection",
                "severity": "High",
                "default_description": "SQL Injection vulnerability detected. User input is directly concatenated into SQL queries without proper sanitization, allowing attackers to execute arbitrary SQL commands and potentially access or modify database contents.",
                "default_fix": "Use parameterized queries or prepared statements instead of string concatenation. For Python: Use `cursor.execute('SELECT * FROM users WHERE id = ?', (user_id,))`. For JavaScript: Use parameterized queries with your database library (e.g., `db.query('SELECT * FROM users WHERE id = $1', [userId])`)."
            },
            {
                "type": "XSS",
                "severity": "High",
                "default_description": "Cross-Site Scripting (XSS) vulnerability detected. User input is being rendered in the browser without proper encoding, allowing attackers to inject malicious JavaScript code that executes in victims' browsers.",
                "default_fix": "Always encode/escape user input before rendering in HTML. Use secure methods like `textContent` instead of `innerHTML`, or use a templating engine with auto-escaping. Implement Content Security Policy (CSP) headers."
            },
            {
                "type": "Broken Authentication",
                "severity": "High",
                "default_description": "Authentication implementation has weaknesses that could allow attackers to compromise passwords, keys, session tokens, or exploit other implementation flaws to assume users' identities.",
                "default_fix": "Implement multi-factor authentication, use secure session management, enforce strong password policies, protect against brute-force attacks with rate limiting, and ensure passwords are hashed using strong algorithms like bcrypt or Argon2."
            },
            {
                "type": "Buffer Overflow",
                "severity": "High",
                "default_description": "Buffer overflow vulnerability detected. The code writes data beyond the allocated buffer boundaries, potentially allowing attackers to execute arbitrary code or crash the application.",
                "default_fix": "Use bounds checking before writing to buffers. In C/C++, prefer safe string functions (strncpy, snprintf). In higher-level languages, this is usually handled automatically, but be careful with native extensions or FFI calls."
            },
            {
                "type": "Insecure API",
                "severity": "Medium",
                "default_description": "API endpoint is potentially insecure. This may include missing authentication, improper authorization checks, lack of input validation, or exposure of sensitive data.",
                "default_fix": "Implement proper authentication and authorization for all API endpoints. Validate and sanitize all input. Use HTTPS for all API communications. Implement rate limiting and logging. Follow the principle of least privilege."
            },
            {
                "type": "Dangerous Function",
                "severity": "Low",
                "default_description": "Use of a dangerous function detected. Functions like eval(), exec(), os.system() can execute arbitrary code and should be avoided or used with extreme caution.",
                "default_fix": "Avoid using dangerous functions like eval() and exec(). If absolutely necessary, carefully validate and sanitize all input, and consider using safer alternatives. For command execution, use subprocess with shell=False and explicit argument lists."
            }
        ]
        
        for vuln_def in default_vulns:
            existing = db.query(VulnerabilityDefinition).filter(
                VulnerabilityDefinition.type == vuln_def["type"]
            ).first()
            
            if not existing:
                new_vuln_def = VulnerabilityDefinition(**vuln_def)
                db.add(new_vuln_def)
                print(f"✓ Created vulnerability definition: {vuln_def['type']}")
        
        db.commit()
        print("✓ Database initialized successfully!")
        
    except Exception as e:
        print(f"✗ Error initializing database: {e}")
        db.rollback()
    finally:
        db.close()
