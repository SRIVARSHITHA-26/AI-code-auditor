#!/bin/bash

# ================================================
# SECURECODE AI - UNIX/MAC QUICK START
# ================================================
# Run this script to start the application
# Usage: ./start.sh
# ================================================

echo ""
echo "============================================================"
echo "   SECURECODE AI - SINGLE COMMAND STARTUP"
echo "============================================================"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}[ERROR] Node.js is not installed!${NC}"
    echo ""
    echo "Please download and install Node.js from:"
    echo "https://nodejs.org/"
    echo ""
    exit 1
fi

echo -e "${GREEN}[OK] Node.js detected${NC}"
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}[WARNING] Dependencies not installed${NC}"
    echo ""
    echo "Installing packages... (this may take a few minutes)"
    echo ""
    npm install
    
    if [ $? -ne 0 ]; then
        echo -e "${RED}[ERROR] Failed to install dependencies${NC}"
        echo ""
        exit 1
    fi
    
    echo ""
    echo -e "${GREEN}[OK] Dependencies installed successfully${NC}"
    echo ""
fi

# Check if .env exists
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}[WARNING] .env file not found${NC}"
    echo ""
    
    if [ -f ".env.example" ]; then
        echo "Creating .env from template..."
        cp .env.example .env
        echo -e "${GREEN}[OK] .env file created${NC}"
        echo ""
        echo -e "${YELLOW}IMPORTANT: Please verify MongoDB connection in .env file${NC}"
        echo "Default: mongodb://localhost:27017/securecode_ai"
        echo ""
    else
        echo -e "${RED}[ERROR] .env.example not found${NC}"
        echo "Please create .env file manually"
        echo ""
        exit 1
    fi
fi

echo "============================================================"
echo "   STARTING SECURECODE AI"
echo "============================================================"
echo ""
echo "The server will start in 3 seconds..."
echo "Press Ctrl+C to cancel"
echo ""
sleep 3

# Start the application
npm start

# Check if npm start failed
if [ $? -ne 0 ]; then
    echo ""
    echo "============================================================"
    echo -e "${RED}[ERROR] Failed to start server${NC}"
    echo "============================================================"
    echo ""
    echo "Troubleshooting:"
    echo "1. Make sure MongoDB is running: mongod"
    echo "2. Check .env configuration"
    echo "3. Verify port 5000 is not in use"
    echo "4. Run: npm install"
    echo ""
    exit 1
fi
