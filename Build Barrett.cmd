@echo off
setlocal
pushd "%~dp0" || exit /b 1

rem A newer Node installation may appear after an older one on PATH.
for /f "delims=" %%N in ('where.exe node.exe 2^>nul') do (
    "%%N" -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" 2>nul
    if not errorlevel 1 (
        set "PATH=%%~dpN;%PATH%"
        goto build
    )
)
echo Install Node.js 24 LTS from https://nodejs.org/ and run this file again.
goto failed

:build
node scripts\setup-extension.mjs
if errorlevel 1 goto failed
popd
if /i not "%~1"=="--no-pause" pause
exit /b 0

:failed
popd
if /i not "%~1"=="--no-pause" pause
exit /b 1
