@echo off
rem Uninstall TizuMark, then install the newest build. Settings are kept. Options: --build = rebuild first, --clean-data = also delete settings (asks first), --no-launch.
call "%~dp0scripts\windows\tasks.cmd" fresh %*
set "RC=%errorlevel%"
if not defined TIZU_NOPAUSE pause
exit /b %RC%
