@echo off
cd /d "%~dp0"
if not exist local\venv (py -3.11 local3d.py setup || goto end)
py -3.11 local3d.py make --char all
:end
pause
