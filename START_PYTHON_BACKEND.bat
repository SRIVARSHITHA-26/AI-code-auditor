@echo off
REM ================================================
REM SECURECODE AI - PYTHON BACKEND STARTUP
REM ================================================
REM Starts the Python/FastAPI backend with SQLite
REM ================================================

echo.
echo ============================================================
echo    SECURECODE AI - STARTING PYTHON BACKEND
echo ============================================================
echo.

REM Check if Python is installed
where python >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Python is not installed!
    echo.
    echo Please download and install Python from:
    echo https://www.python.org/downloads/
    echo.
    pause
    exit /b 1
)

echo [OK] Python detected
python --version
echo.

REM Check if virtual environment exists
if not exist ".venv\" (
    echo [INFO] Creating virtual environment...
    python -m venv .venv
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to create virtual environment
        pause
        exit /b 1
    )
    echo [OK] Virtual environment created
    echo.
)

REM Activate virtual environment
echo [INFO] Activating virtual environment...
call .venv\Scripts\activate.bat
echo.

REM Check if requirements are installed
if not exist ".venv\Lib\site-packages\fastapi\" (
    echo [INFO] Installing dependencies...
    echo This may take a few minutes...
    echo.
    cd backend
    pip install -r requirements.txt
    cd ..
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to install dependencies
        pause
        exit /b 1
    )
    echo.
    echo [OK] Dependencies installed
    echo.
)

echo ============================================================
echo    STARTING SECURECODE AI BACKEND
echo ============================================================
echo.
echo Database: SQLite (backend/secure_code_auditor.db)
echo Backend:  http://localhost:8000
echo API Docs: http://localhost:8000/docs
echo.
echo Admin Login:
echo   Username: admin
echo   Password: admin123
echo.
echo Starting server...
echo Press Ctrl+C to stop
echo.
echo ============================================================
echo.

REM Start the backend
cd backend
python -m uvicorn app:app --reload --host 0.0.0.0 --port 8000

REM If failed
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ============================================================
    echo [ERROR] Failed to start backend
    echo ============================================================
    echo.
    echo Troubleshooting:
    echo 1. Check if port 8000 is already in use
    echo 2. Verify Python is installed correctly
    echo 3. Try: pip install -r backend/requirements.txt
    echo.
    cd ..
    pause
    exit /b 1
)

cd ..
pause
