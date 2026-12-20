@echo off
rem Install the toolchain (VS C++ build tools, Rust, Node.js) and npm packages. Option: --verify = only verify, run it after reopening the terminal.
call "%~dp0scripts\windows\tasks.cmd" setup %*
set "RC=%errorlevel%"
if not defined TIZU_NOPAUSE pause
exit /b %RC%
