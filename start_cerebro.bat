@echo off
title CereBro Launcher

echo =========================================
echo       Starting CereBro Learning App
echo =========================================

:: Kill any zombie processes from a previous run
echo Cleaning up old processes...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000.*LISTENING" 2^>nul') do (
    taskkill /F /PID %%a >nul 2>&1
)

echo.
echo [1/4] Starting FastAPI Backend Server...
start "CereBro Backend" cmd /k "cd /d "%~dp0" && .\venv\Scripts\activate.bat && python -m uvicorn app.backend.main:app --host 127.0.0.1 --port 8000 --reload"

echo Waiting for backend to start...
timeout /t 4 /nobreak >nul

echo [2/4] Starting Celery Background Worker...
start "CereBro Celery Worker" cmd /k "cd /d "%~dp0" && .\venv\Scripts\activate.bat && celery -A app.backend.celery_app worker --loglevel=info --pool=solo"

echo [3/4] Starting Next.js Web UI...
start "CereBro Web UI" cmd /k "cd /d "%~dp0\web-ui" && npm run dev"

echo Waiting for frontend to start...
timeout /t 5 /nobreak >nul

echo [4/4] Opening browser...
start http://localhost:3000

echo.
echo =========================================
echo   CereBro is running!
echo   API:      http://127.0.0.1:8000
echo   Worker:   Running in background
echo   Frontend: http://localhost:3000
echo =========================================
echo.
echo Close this window when you're done studying.
pause
