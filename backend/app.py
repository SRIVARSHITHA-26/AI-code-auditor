"""
AI-Powered Secure Code Auditor - FastAPI Backend

Main application file that configures and starts the FastAPI server.

To run the backend:
    cd backend
    python -m pip install -r requirements.txt
    uvicorn app:app --reload

The server will start at: http://localhost:8000
API documentation available at: http://localhost:8000/docs
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from contextlib import asynccontextmanager
from pathlib import Path

import config
from db.database import init_db
from core.ml_model import create_dummy_model_files
from routes import auth_routes, scan_routes, results_routes, vulnerability_routes, admin_routes
from middleware.activity_tracker import track_user_activity


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan context manager for startup and shutdown events.
    
    Startup:
    - Initialize database and create tables
    - Seed default data (admin user, vulnerability definitions)
    - Create dummy ML model files if they don't exist
    
    Shutdown:
    - Clean up resources
    """
    print("=" * 60)
    print("🚀 Starting SecureCode AI Backend")
    print("=" * 60)
    
    # Initialize database
    print("\n📦 Initializing database...")
    init_db()
    
    # Create dummy ML model files if they don't exist
    print("\n🤖 Setting up ML models...")
    create_dummy_model_files()
    
    print("\n✅ Backend startup complete!")
    print(f"📡 Server running at: http://localhost:8000")
    print(f"📚 API docs at: http://localhost:8000/docs")
    print(f"🔐 Admin login: username='admin', password='admin123'")
    print("=" * 60 + "\n")
    
    yield
    
    # Cleanup on shutdown
    print("\n👋 Shutting down SecureCode AI Backend...")


# Create FastAPI application
app = FastAPI(
    title=config.PROJECT_NAME,
    version=config.VERSION,
    description="""
    AI-Powered Secure Code Auditor Backend API
    
    This API provides:
    - Code vulnerability scanning for Python and JavaScript
    - Rule-based + ML-based security analysis
    - Scan history and results management
    - Vulnerability database management
    
    For more information, see /docs for interactive API documentation.
    """,
    lifespan=lifespan
)


# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],  # Allow all HTTP methods
    allow_headers=["*"],  # Allow all headers
)

# Add activity tracking middleware
app.middleware("http")(track_user_activity)


# Include routers with API prefix
app.include_router(auth_routes.router, prefix=config.API_V1_PREFIX)
app.include_router(scan_routes.router, prefix=config.API_V1_PREFIX)
app.include_router(results_routes.router, prefix=config.API_V1_PREFIX)
app.include_router(vulnerability_routes.router, prefix=config.API_V1_PREFIX)
app.include_router(admin_routes.router, prefix=config.API_V1_PREFIX)


@app.get("/")
def read_root():
    """
    Root endpoint - health check and basic info.
    """
    return {
        "message": "SecureCode AI - AI-Powered Secure Code Auditor",
        "version": config.VERSION,
        "status": "running",
        "docs": "/docs",
        "api_prefix": config.API_V1_PREFIX
    }


@app.get("/health")
def health_check():
    """
    Health check endpoint for monitoring.
    """
    return {
        "status": "healthy",
        "service": "SecureCode AI Backend"
    }


# Mount static files (assets folder)
PARENT_DIR = Path(__file__).parent.parent
app.mount("/assets", StaticFiles(directory=str(PARENT_DIR / "assets")), name="assets")


# Serve HTML files from parent directory
@app.get("/{file_name}.html")
async def serve_html(file_name: str):
    """
    Serve HTML files from the parent directory.
    """
    file_path = PARENT_DIR / f"{file_name}.html"
    if file_path.exists():
        return FileResponse(file_path)
    return {"error": "File not found"}


@app.get("/index.html")
async def serve_index():
    """Serve index.html"""
    return FileResponse(PARENT_DIR / "index.html")


if __name__ == "__main__":
    import uvicorn
    
    # Run the server
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
