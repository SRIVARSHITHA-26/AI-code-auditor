@echo off
echo =========================================
echo  SecureCode AI - Backend Startup Script
echo =========================================
echo.

echo Checking Python installation...
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://python.org
    pause
    exit /b 1
)

echo Python found!
echo.

echo Installing/Updating dependencies...
cd backend
pip install -r requirements.txt

echo.
echo =========================================
echo  Starting Backend Server...
echo =========================================
echo.
echo Backend will be available at: http://localhost:8000
echo API Documentation at: http://localhost:8000/docs
echo.
echo Press CTRL+C to stop the server
echo.

uvicorn app:app --reload

pause
