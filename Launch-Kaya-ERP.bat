@echo off
title Kaya Marbles ERP
cd /d "%~dp0"

echo Starting Kaya Marbles ERP...
npm run one-go

if errorlevel 1 (
  echo.
  echo Failed to launch Kaya Marbles ERP.
  pause
)
