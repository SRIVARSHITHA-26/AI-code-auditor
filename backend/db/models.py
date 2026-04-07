"""
Database models for AI-Powered Secure Code Auditor

This module defines all SQLAlchemy ORM models:
- User: User authentication and management
- ScanResult: Stores scan metadata and summary
- Vulnerability: Individual vulnerabilities found in scans
- VulnerabilityDefinition: Predefined vulnerability types with descriptions
"""

from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship, declarative_base
from datetime import datetime
from passlib.context import CryptContext

Base = declarative_base()

# Password hashing context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


class User(Base):
    """
    User model for authentication
    
    Attributes:
        id: Primary key
        username: Unique username for login
        email: User email address
        password_hash: Bcrypt hashed password (never store plain text!)
        role: User role (admin/user)
        status: User status (active/restricted)
        created_at: Account creation timestamp
        last_login: Last login timestamp
    """
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="user", nullable=False)
    status = Column(String(20), default="active", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    last_login = Column(DateTime, nullable=True)
    last_active = Column(DateTime, nullable=True)
    ip_address = Column(String(45), nullable=True)
    
    scans = relationship("ScanResult", back_populates="user")
    
    def verify_password(self, plain_password: str) -> bool:
        """Verify a plain password against the stored hash"""
        return pwd_context.verify(plain_password, self.password_hash)
    
    @staticmethod
    def hash_password(plain_password: str) -> str:
        """Hash a plain password"""
        return pwd_context.hash(plain_password)


class ScanResult(Base):
    """
    Scan result model - stores metadata and summary for each code scan
    
    Attributes:
        id: Primary key
        language: Programming language (python/javascript)
        original_code: The code that was scanned
        created_at: Timestamp of the scan
        total_issues: Total number of vulnerabilities found
        high_issues: Count of high severity issues
        medium_issues: Count of medium severity issues
        low_issues: Count of low severity issues
        vulnerabilities: Relationship to Vulnerability records
    """
    __tablename__ = "scan_results"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    filename = Column(String(255), nullable=True)
    language = Column(String(20), nullable=False)
    original_code = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    total_issues = Column(Integer, default=0)
    high_issues = Column(Integer, default=0)
    medium_issues = Column(Integer, default=0)
    low_issues = Column(Integer, default=0)
    
    # Relationships
    vulnerabilities = relationship("Vulnerability", back_populates="scan", cascade="all, delete-orphan")
    user = relationship("User", back_populates="scans")


class Vulnerability(Base):
    """
    Individual vulnerability found in a scan
    
    Attributes:
        id: Primary key
        scan_id: Foreign key to ScanResult
        type: Vulnerability type (e.g., "SQL Injection", "XSS")
        severity: Severity level (High/Medium/Low)
        line: Line number where vulnerability was found (nullable)
        snippet: Code snippet showing the vulnerability (nullable)
        description: Description of the vulnerability
        suggested_fix: Recommended fix/patch for the vulnerability
        scan: Relationship back to ScanResult
    """
    __tablename__ = "vulnerabilities"
    
    id = Column(Integer, primary_key=True, index=True)
    scan_id = Column(Integer, ForeignKey("scan_results.id"), nullable=False)
    type = Column(String(100), nullable=False)
    severity = Column(String(20), nullable=False)  # High, Medium, Low
    line = Column(Integer, nullable=True)
    snippet = Column(Text, nullable=True)
    description = Column(Text, nullable=False)
    suggested_fix = Column(Text, nullable=False)
    
    # Relationship: Many vulnerabilities belong to one scan
    scan = relationship("ScanResult", back_populates="vulnerabilities")


class VulnerabilityDefinition(Base):
    """
    Predefined vulnerability types with default descriptions and fixes
    
    This allows admins to manage vulnerability metadata centrally.
    When a vulnerability is detected, we look up its definition here.
    
    Attributes:
        id: Primary key
        type: Unique vulnerability type name
        severity: Default severity for this type
        default_description: Default description template
        default_fix: Default suggested fix template
    """
    __tablename__ = "vulnerability_definitions"
    
    id = Column(Integer, primary_key=True, index=True)
    type = Column(String(100), unique=True, nullable=False, index=True)
    severity = Column(String(20), nullable=False)
    default_description = Column(Text, nullable=False)
    default_fix = Column(Text, nullable=False)
