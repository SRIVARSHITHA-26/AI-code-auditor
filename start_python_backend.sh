#!/bin/bash

# ================================================
# SECURECODE AI - PYTHON BACKEND STARTUP
# ================================================
# Starts the Python/FastAPI backend with SQLite
# Usage: ./start_python_backend.sh
# ================================================

echo ""
echo "============================================================"
echo "   SECURECODE AI - STARTING PYTHON BACKEND"
echo "============================================================"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Python is installed
if ! command -v python3 &> /dev/null && ! command -v python &> /dev/null; then
    echo -e "${RED}[ERROR] Python is not installed!${NC}"
    echo ""
    echo "Please download and install Python from:"
    echo "https://www.python.org/downloads/"
    echo ""
    exit 1
fi

# Use python3 if available, otherwise python
if command -v python3 &> /dev/null; then
    PYTHON_CMD=python3
    PIP_CMD=pip3
else
    PYTHON_CMD=python
    PIP_CMD=pip
fi

echo -e "${GREEN}[OK] Python detected${NC}"
$PYTHON_CMD --version
echo ""

# Check if virtual environment exists
if [ ! -d ".venv" ]; then
    echo -e "${YELLOW}[INFO] Creating virtual environment...${NC}"
    $PYTHON_CMD -m venv .venv
    
    if [ $? -ne 0 ]; then
        echo -e "${RED}[ERROR] Failed to create virtual environment${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}[OK] Virtual environment created${NC}"
    echo ""
fi

# Activate virtual environment
echo -e "${YELLOW}[INFO] Activating virtual environment...${NC}"
source .venv/bin/activate
echo ""

# Check if requirements are installed
if [ ! -d ".venv/lib/python3*/site-packages/fastapi" ] && [ ! -d ".venv/lib/python2*/site-packages/fastapi" ]; then
    echo -e "${YELLOW}[INFO] Installing dependencies...${NC}"
    echo "This may take a few minutes..."
    echo ""
    
    cd backend
    $PIP_CMD install -r requirements.txt
    
    if [ $? -ne 0 ]; then
        echo -e "${RED}[ERROR] Failed to install dependencies${NC}"
        exit 1
    fi
    
    cd ..
    echo ""
    echo -e "${GREEN}[OK] Dependencies installed${NC}"
    echo ""
fi

echo "============================================================"
echo "   STARTING SECURECODE AI BACKEND"
echo "============================================================"
echo ""
echo "Database: SQLite (backend/secure_code_auditor.db)"
echo "Backend:  http://localhost:8000"
echo "API Docs: http://localhost:8000/docs"
echo ""
echo "Admin Login:"
echo "   Username: admin"
echo "   Password: admin123"
echo ""
echo "Starting server..."
echo "Press Ctrl+C to stop"
echo ""
echo "============================================================"
echo ""

# Start the backend
cd backend
$PYTHON_CMD -m uvicorn app:app --reload --host 0.0.0.0 --port 8000

# If failed
if [ $? -ne 0 ]; then
    echo ""
    echo "============================================================"
    echo -e "${RED}[ERROR] Failed to start backend${NC}"
    echo "============================================================"
    echo ""
    echo "Troubleshooting:"
    echo "1. Check if port 8000 is already in use"
    echo "2. Verify Python is installed correctly"
    echo "3. Try: $PIP_CMD install -r backend/requirements.txt"
    echo ""
    cd ..
    exit 1
fi

cd ..
