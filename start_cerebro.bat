@echo off
setlocal
title CereBro Learning Assistant Launcher
cd /d "%~dp0"

echo ===================================================
echo             Starting CereBro Full Stack
echo ===================================================
echo.

:: 1. Clean up old zombie processes on ports 8000 and 3000
echo [*] Checking and freeing ports 8000 and 3000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000.*LISTENING" 2^>nul') do (
    taskkill /F /PID %%a >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000.*LISTENING" 2^>nul') do (
    taskkill /F /PID %%a >nul 2>&1
)

:: 2. Verify venv
if not exist "venv\Scripts\python.exe" (
    echo [ERROR] Python virtual environment not found at .\venv\Scripts\python.exe.
    echo Please ensure the venv is set up properly.
    pause
    exit /b 1
)

:: 3. Start Backend Server
echo [1/3] Starting FastAPI Backend (http://127.0.0.1:8000)...
start "CereBro Backend API" cmd /k "cd /d "%~dp0" && .\venv\Scripts\python.exe -m uvicorn app.backend.main:app --host 127.0.0.1 --port 8000 --reload"

:: 4. Start Frontend UI
echo [2/3] Starting Next.js Web UI (http://localhost:3000)...
start "CereBro Web UI" cmd /k "cd /d "%~dp0web-ui" && npm.cmd run dev"

:: 5. Wait for servers to spin up
echo Waiting for servers to initialize...
timeout /t 5 /nobreak >nul

:: 6. Launch Browser
echo [3/3] Opening browser at http://localhost:3000...
start http://localhost:3000

echo.
echo ===================================================
echo   CereBro is RUNNING!
echo   -----------------------------------------------
echo   Web App : http://localhost:3000
echo   API Docs: http://127.0.0.1:8000/docs
echo ===================================================
echo.
echo Press any key when you are finished to stop all servers...
pause >nul

echo.
echo [*] Stopping CereBro servers...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000.*LISTENING" 2^>nul') do (
    taskkill /F /PID %%a >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000.*LISTENING" 2^>nul') do (
    taskkill /F /PID %%a >nul 2>&1
)
echo [OK] All servers stopped.
timeout /t 2 /nobreak >nul
