@echo off
rem Build the TizuMark installers: .exe setup, .msi and portable .exe.
call "%~dp0scripts\windows\tasks.cmd" build %*
set "RC=%errorlevel%"
if not defined TIZU_NOPAUSE pause
exit /b %RC%
