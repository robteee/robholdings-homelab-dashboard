@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1
if not errorlevel 1 (
    py -3 homelab-runtime\server.py --open %*
) else (
    where python >nul 2>&1
    if errorlevel 1 (
        echo Python 3.10 or newer is required. Install it from python.org and try again.
        pause
        exit /b 1
    )
    python homelab-runtime\server.py --open %*
)
if errorlevel 1 pause
