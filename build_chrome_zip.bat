@echo off
rem Build a .zip from files in the chrome/ folder for Chrome (Manifest V3).
setlocal
set SRC=%~dp0chrome
rem Remove trailing backslash from SRC if present
if "%SRC:~-1%"=="\" set SRC=%SRC:~0,-1%

rem If first argument starts with # (user added inline comment), ignore it
set ARG=%~1
if defined ARG (
	if "%ARG:~0,1%"=="#" (
		set ARG=
	)
)

rem Default output to repository root PageTitleOverlay for Chrome.zip
set OUT=%~dp0PageTitleOverlay for Chrome.zip
if not "%ARG%"=="" set OUT=%~1
echo Creating Chrome ZIP from %SRC% -^> %OUT%
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0build_chrome_zip.ps1" "%SRC%" "%OUT%"
echo Done.
endlocal
pause
