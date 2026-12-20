@echo off
rem ============================================================
rem TizuMark Windows helper. Called by the .bat files in the repo root:
rem   setup.bat             install the toolchain and npm packages
rem   build.bat             build the installers
rem   fresh-install.bat     uninstall TizuMark, then install the new build
rem   update-installed.bat  build, then upgrade the installed TizuMark in place
rem Usage: tasks.cmd ^<setup^|build^|fresh^|update^> [options]
rem Keep this file ASCII only: cmd.exe reads it in the system code page.
rem ============================================================
setlocal EnableExtensions
set "ROOT=%~dp0..\.."
pushd "%ROOT%" || (echo [x] Cannot open the repo folder. & exit /b 1)

set "APPNAME=TizuMark"
set "EXE=tizumark.exe"
set "IDENT=com.tizu.markdown"
set "UNINSTKEY=Software\Microsoft\Windows\CurrentVersion\Uninstall\TizuMark"

set "ACTION=%~1"
shift
set "OPT_VERIFY="
set "OPT_NOBUILD="
set "OPT_BUILD="
set "OPT_CLEANDATA="
set "OPT_NOLAUNCH="
:parse
if "%~1"=="" goto :parsed
if /i "%~1"=="--verify"     set "OPT_VERIFY=1"
if /i "%~1"=="--no-build"   set "OPT_NOBUILD=1"
if /i "%~1"=="--build"      set "OPT_BUILD=1"
if /i "%~1"=="--clean-data" set "OPT_CLEANDATA=1"
if /i "%~1"=="--no-launch"  set "OPT_NOLAUNCH=1"
shift
goto :parse
:parsed

if /i "%ACTION%"=="setup"  goto :do_setup
if /i "%ACTION%"=="build"  goto :do_build
if /i "%ACTION%"=="fresh"  goto :do_fresh
if /i "%ACTION%"=="update" goto :do_update
echo Usage: tasks.cmd ^<setup^|build^|fresh^|update^> [options]
set "RC=2"
goto :end

rem ------------------------------------------------------------ setup
:do_setup
if defined OPT_VERIFY goto :setup_verify
echo === [1/2] Toolchain: VS C++ build tools, Rust, Node.js - installs only what is missing
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\setup-dev.ps1" -RepoPath "%CD%"
if errorlevel 1 goto :fail
where node >nul 2>&1 || goto :setup_reopen
where cargo >nul 2>&1 || goto :setup_reopen
:setup_verify
echo === [2/2] Verify the toolchain, npm ci, cargo check
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\setup-dev.ps1" -RepoPath "%CD%" -VerifyOnly
if errorlevel 1 goto :fail
echo.
echo [ok] Setup done. Next: build.bat, or "npm run dev" to run from source.
set "RC=0"
goto :end
:setup_reopen
echo.
echo [!] New tools were installed but this window does not see them yet.
echo     Close this window, open a new terminal, and run:  setup.bat --verify
set "RC=0"
goto :end

rem ------------------------------------------------------------ build
:do_build
call :build
goto :end_with_rc

rem ------------------------------------------------------------ fresh install
:do_fresh
call :get_version || goto :fail
if defined OPT_BUILD goto :fresh_build
if exist "%SETUP%" goto :fresh_have_setup
:fresh_build
call :build || goto :fail
:fresh_have_setup
call :find_install
call :close_app || goto :fail
if not defined INSTDIR goto :fresh_no_old
if not exist "%INSTDIR%\uninstall.exe" goto :fresh_no_old
echo === Uninstalling %APPNAME% from "%INSTDIR%"
rem _?= makes the NSIS uninstaller run in place and wait. It must be the last argument, without quotes.
"%INSTDIR%\uninstall.exe" /S _?=%INSTDIR%
if errorlevel 1 goto :fail
del /q "%INSTDIR%\uninstall.exe" >nul 2>&1
rmdir "%INSTDIR%" >nul 2>&1
goto :fresh_data
:fresh_no_old
echo [i] No %APPNAME% installed with the .exe setup was found. Installing fresh.
echo     An .msi install must be removed in Settings - Apps first, or two entries appear.
:fresh_data
if defined OPT_CLEANDATA call :clean_data
call :install || goto :fail
goto :launch_and_end

rem ------------------------------------------------------------ update installed
:do_update
call :get_version || goto :fail
if defined OPT_NOBUILD goto :update_check_setup
call :build || goto :fail
:update_check_setup
if not exist "%SETUP%" (echo [x] Installer not found: "%SETUP%". Run build.bat first. & goto :fail)
call :find_install
if defined INSTDIR goto :update_go
echo [!] %APPNAME% is not installed with the .exe setup. Installing it now.
:update_go
call :close_app || goto :fail
call :install || goto :fail
goto :launch_and_end

rem ============================================================ subroutines
:get_version
set "VER="
for /f "usebackq delims=" %%v in (`node -p "require('./package.json').version"`) do set "VER=%%v"
if not defined VER (echo [x] Cannot read the version. Is Node.js installed? Run setup.bat. & exit /b 1)
set "SETUP=%CD%\src-tauri\target\release\bundle\nsis\%APPNAME%_%VER%_x64-setup.exe"
exit /b 0

:build
call :get_version || exit /b 1
where npm >nul 2>&1 || (echo [x] npm not found. Run setup.bat first. & exit /b 1)
if exist "node_modules\" goto :build_run
echo === npm ci
call npm ci || exit /b 1
:build_run
echo === Building %APPNAME% %VER% - Rust release build, takes a few minutes
call npm run build
if not errorlevel 1 goto :build_ok
echo [!] Build failed. Retrying once: the NSIS tool download sometimes fails its hash check.
call npm run build || exit /b 1
:build_ok
if not exist "%SETUP%" (echo [x] Build finished but "%SETUP%" is missing. & exit /b 1)
echo.
echo [ok] Built %APPNAME% %VER%:
echo     %SETUP%
for %%f in ("src-tauri\target\release\bundle\msi\*%VER%*.msi") do echo     %%~ff
if exist "src-tauri\target\release\%APPNAME%_%VER%_x64.exe" echo     %CD%\src-tauri\target\release\%APPNAME%_%VER%_x64.exe
exit /b 0

:find_install
set "INSTDIR="
for /f "tokens=2,*" %%a in ('reg query "HKCU\%UNINSTKEY%" /v InstallLocation 2^>nul ^| find /i "InstallLocation"') do set "INSTDIR=%%~b"
if not defined INSTDIR for /f "tokens=2,*" %%a in ('reg query "HKLM\%UNINSTKEY%" /v InstallLocation 2^>nul ^| find /i "InstallLocation"') do set "INSTDIR=%%~b"
if not defined INSTDIR if exist "%LOCALAPPDATA%\%APPNAME%\uninstall.exe" set "INSTDIR=%LOCALAPPDATA%\%APPNAME%"
rem Normalize: full path, no trailing backslash
if defined INSTDIR for %%d in ("%INSTDIR%\.") do set "INSTDIR=%%~fd"
if defined INSTDIR echo [i] Installed %APPNAME% found in "%INSTDIR%"
exit /b 0

:close_app
tasklist /fi "imagename eq %EXE%" 2>nul | find /i "%EXE%" >nul || exit /b 0
echo.
echo [!] %APPNAME% is running. Save your work in it first.
echo     Press any key to close it, or Ctrl+C to stop here.
pause >nul
taskkill /im %EXE% >nul 2>&1
timeout /t 3 /nobreak >nul
tasklist /fi "imagename eq %EXE%" 2>nul | find /i "%EXE%" >nul || exit /b 0
echo [!] %APPNAME% did not close. Forcing it closed.
taskkill /f /im %EXE% >nul 2>&1
timeout /t 1 /nobreak >nul
exit /b 0

:clean_data
echo.
echo [!] --clean-data deletes your TizuMark settings, sessions and recovery files:
echo       %APPDATA%\%IDENT%
echo       %LOCALAPPDATA%\%IDENT%
set "ANS="
set /p "ANS=Type DELETE to confirm, anything else to keep them: "
if /i not "%ANS%"=="DELETE" (echo [i] Kept your data. & exit /b 0)
if exist "%APPDATA%\%IDENT%\" rmdir /s /q "%APPDATA%\%IDENT%"
if exist "%LOCALAPPDATA%\%IDENT%\" rmdir /s /q "%LOCALAPPDATA%\%IDENT%"
echo [ok] App data deleted.
exit /b 0

:install
echo === Installing %APPNAME% %VER%
start "" /wait "%SETUP%" /S
if errorlevel 1 (echo [x] The installer returned an error. & exit /b 1)
call :find_install
if not defined INSTDIR (echo [x] The installer ran but %APPNAME% was not found afterwards. & exit /b 1)
echo [ok] %APPNAME% %VER% installed in "%INSTDIR%". Settings and data were kept.
exit /b 0

:launch_and_end
set "RC=0"
if defined OPT_NOLAUNCH goto :end
if exist "%INSTDIR%\%EXE%" start "" "%INSTDIR%\%EXE%"
goto :end

:fail
set "RC=1"
echo.
echo [x] Stopped. See the messages above.
goto :end

:end_with_rc
set "RC=%errorlevel%"
:end
popd
endlocal & exit /b %RC%
