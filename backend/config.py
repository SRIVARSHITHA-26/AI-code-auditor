"""
Configuration file for AI-Powered Secure Code Auditor Backend

This module contains all configuration settings including:
- Database connection settings
- CORS origins for frontend access
- Security settings
- API settings
"""

import os
from pathlib import Path

# Base directory
BASE_DIR = Path(__file__).resolve().parent

# Database Configuration
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"sqlite:///{BASE_DIR}/secure_code_auditor.db"
)

# CORS Settings - Allow frontend to access backend
# In production, replace with specific frontend URLs
CORS_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:5000",
    "http://localhost:8080",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5000",
    "http://127.0.0.1:8080",
    "null",  # For file:// protocol (local HTML files)
]

# Security Settings
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# API Settings
API_V1_PREFIX = "/api"
PROJECT_NAME = "SecureCode AI - AI-Powered Secure Code Auditor"
VERSION = "1.0.0"

# AI Model Settings
AI_MODEL_DIR = BASE_DIR / "ai"
VECTORIZER_PATH = AI_MODEL_DIR / "vectorizer.pkl"
MODEL_PATH = AI_MODEL_DIR / "model.pkl"

# Supported Languages
SUPPORTED_LANGUAGES = ["python", "javascript", "java", "cpp", "csharp", "php", "ruby", "go"]

# Pagination
DEFAULT_PAGE_SIZE = 10
MAX_PAGE_SIZE = 100
