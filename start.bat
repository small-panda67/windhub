@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"

echo ============================================
echo   WindHub - starting production server
echo ============================================

rem Prefer the bundled Node 24 runtime when present (Node 22 crashes on some
rem Windows paths containing non-ASCII characters).
set "NODE24=D:\SW_Package\node24\node-v24.24.0-win-x64"
if exist "%NODE24%\node.exe" set "PATH=%NODE24%;%PATH%"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found. Install Node.js 24 LTS first.
  pause
  exit /b 1
)

for /f "delims=" %%v in ('node -v') do set "NODEV=%%v"
echo Node: %NODEV%
echo.

if not exist "node_modules\" (
  echo [1/3] Installing dependencies...
  call npm install --ignore-scripts
  if errorlevel 1 goto :fail
) else (
  echo [1/3] Dependencies already installed.
)

if not exist "client\dist\index.html" (
  echo [2/3] Building frontend...
  call npm run build
  if errorlevel 1 goto :fail
) else (
  echo [2/3] Frontend build already exists.
)

echo [3/3] Starting server
echo       前台: http://127.0.0.1:3210
echo       管理: http://127.0.0.1:3210/admin
start "" /b cmd /c "timeout /t 2 >nul & start http://127.0.0.1:3210"
call npm start
goto :eof

:fail
echo.
echo [ERROR] Startup failed. See messages above.
pause
exit /b 1

