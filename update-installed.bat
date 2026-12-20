@echo off
rem Build, then upgrade the installed TizuMark in place. Settings are kept. Options: --no-build = use the last build, --no-launch.
call "%~dp0scripts\windows\tasks.cmd" update %*
set "RC=%errorlevel%"
if not defined TIZU_NOPAUSE pause
exit /b %RC%
