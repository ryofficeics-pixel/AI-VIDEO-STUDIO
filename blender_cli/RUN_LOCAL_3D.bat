@echo off
cd /d "%~dp0"
if not exist local\face_landmarker.task (py -3.11 local3d.py setup || goto end)
py -3.11 local3d.py make --char all
if exist out\CEK_CLAUDE.png explorer out
:end
pause
