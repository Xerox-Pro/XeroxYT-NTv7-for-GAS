@echo off
setlocal
pushd "%~dp0" || exit /b 1
where npm.cmd >nul 2>&1 || (
  echo Install Node.js 22 or later from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)
call npm.cmd exec --yes --package=@google/clasp@3.4.1 -- node scripts/install-fixed-loader.mjs
set "loader_exit=%errorlevel%"
popd
pause
exit /b %loader_exit%
