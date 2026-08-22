@echo off
cd /d "%~dp0"
set VN_PLANNER_PORT=8766
start "" /min python server.py
timeout /t 1 /nobreak >nul
start "" "http://127.0.0.1:%VN_PLANNER_PORT%/"
