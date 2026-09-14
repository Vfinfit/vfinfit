@echo off
title VFinFit API Server

if not defined SUPABASE_URL (
  echo SUPABASE_URL is missing. Load the ignored local environment before starting.
  exit /b 1
)
if not defined SUPABASE_SERVICE_ROLE_KEY if not defined SUPABASE_SERVICE_KEY (
  echo A Supabase service credential is missing. Load the ignored local environment before starting.
  exit /b 1
)

cd /d "%~dp0server"
node index.js
