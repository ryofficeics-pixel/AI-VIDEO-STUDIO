@echo off
setlocal EnableExtensions
cd /d "%~dp0"
set "BLENDER=%KB_BLENDER%"
if not defined BLENDER for /f "delims=" %%P in ('where blender.exe 2^>nul') do if not defined BLENDER set "BLENDER=%%P"
if not defined BLENDER for /f "delims=" %%D in ('dir /b /ad /o:-n "%ProgramFiles%\Blender Foundation\Blender *" 2^>nul') do if exist "%ProgramFiles%\Blender Foundation\%%D\blender.exe" set "BLENDER=%ProgramFiles%\Blender Foundation\%%D\blender.exe"
if not defined BLENDER (
  echo Blender 4.2+ tidak ditemukan. Install dari blender.org atau set KB_BLENDER=C:\path\blender.exe
  pause
  exit /b 2
)
if not "%~1"=="" goto direct

:menu
echo.
echo  KANTONG BUKTI - Blender CLI
echo  1. Doctor
echo  2. Build Bram (model approved)
echo  3. Build All 7
echo  4. Validate All
echo  5. Render Turnaround
echo  6. Setup (sekali saja: MPFB2 + aset CC0, butuh internet)
echo  7. Render Bram kualitas master (badan, wajah, tangan), buka folder
echo  0. Keluar
set "C="
set /p "C=Pilih: "
if "%C%"=="1" call :kb doctor
if "%C%"=="2" call :kb build --char bram_santosa
if "%C%"=="3" call :kb build --char all
if "%C%"=="4" call :kb validate --char all
if "%C%"=="5" call :kb render --char all --mode turnaround
if "%C%"=="6" call :setup
if "%C%"=="7" call :master
if "%C%"=="0" exit /b 0
goto menu

:direct
call :kb %*
exit /b %ERRORLEVEL%

:master
call :kb render --char bram_santosa --mode turnaround --preset master
if errorlevel 1 exit /b 1
call :kb render --char bram_santosa --mode closeup_face --preset master
call :kb render --char bram_santosa --mode closeup_hand --preset master
explorer "%~dp0out\bram_santosa\renders"
exit /b 0

:setup
"%BLENDER%" --online-mode --command extension install --sync --enable mpfb
if errorlevel 1 echo Gagal install MPFB2. Manual: Edit ^> Preferences ^> Get Extensions ^> MPFB
call :kb install-assets
exit /b %ERRORLEVEL%

:kb
"%BLENDER%" --background --python-exit-code 1 --python "%~dp0kb_cli.py" -- %*
set "RC=%ERRORLEVEL%"
echo Exit code: %RC%
exit /b %RC%
