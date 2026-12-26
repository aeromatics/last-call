@echo off
chcp 65001 >nul
set PYTHONUTF8=1
cd /d "%~dp0"
set PY=python
where py >nul 2>nul && set PY=py -3
%PY% --version || (echo Please install Python from python.org first. & pause & exit /b 1)
%PY% -m pip install playwright || (pause & exit /b 1)
%PY% autotest.py --setup
pause
