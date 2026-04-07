@echo off
REM ================================================
REM SECURECODE AI - WINDOWS QUICK START
REM ================================================
REM Double-click this file to start the application
REM ================================================

echo.
echo ============================================================
echo    SECURECODE AI - SINGLE COMMAND STARTUP
echo ============================================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed!
    echo.
    echo Please download and install Node.js from:
    echo https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [OK] Node.js detected
echo.

REM Check if MongoDB is running (optional check)
echo Checking MongoDB connection...
echo (This will be verified when the server starts)
echo.

REM Check if node_modules exists
if not exist "node_modules\" (
    echo [WARNING] Dependencies not installed
    echo.
    echo Installing packages... (this may take a few minutes)
    echo.
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to install dependencies
        echo.
        pause
        exit /b 1
    )
    echo.
    echo [OK] Dependencies installed successfully
    echo.
)

REM Check if .env exists
if not exist ".env" (
    echo [WARNING] .env file not found
    echo.
    echo Creating .env from template...
    if exist ".env.example" (
        copy ".env.example" ".env"
        echo [OK] .env file created
        echo.
        echo IMPORTANT: Please verify MongoDB connection in .env file
        echo Default: mongodb://localhost:27017/securecode_ai
        echo.
    ) else (
        echo [ERROR] .env.example not found
        echo Please create .env file manually
        echo.
        pause
        exit /b 1
    )
)

echo ============================================================
echo    MONGODB CONNECTION CHECK
echo ============================================================
echo.
echo Checking if MongoDB is accessible...
echo.
echo If you see connection errors below, MongoDB is not running.
echo See MONGODB_SETUP.md for installation instructions.
echo.
echo Options:
echo   1. Local MongoDB:  net start MongoDB
echo   2. MongoDB Atlas:  Use cloud connection string in .env
echo.
timeout /t 3 >nul

echo ============================================================
echo    STARTING SECURECODE AI
echo ============================================================
echo.
echo The server will start in 3 seconds...
echo Press Ctrl+C to cancel
echo.
timeout /t 3 >nul

REM Start the application
call npm start

REM If npm start fails
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ============================================================
    echo [ERROR] Failed to start server
    echo ============================================================
    echo.
    echo Troubleshooting:
    echo 1. Make sure MongoDB is running: mongod
    echo 2. Check .env configuration
    echo 3. Verify port 5000 is not in use
    echo 4. Run: npm install
    echo.
    pause
    exit /b 1
)

pause
