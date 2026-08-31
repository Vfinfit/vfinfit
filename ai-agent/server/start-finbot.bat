@echo off
title FinBot Server - Mr Finfit
echo ==============================================
echo   Starting FinBot Server... (Ctrl+C to stop)
echo ==============================================

REM ---- LIVE DATABASE (Supabase) ----
REM Paste your service_role key below (Supabase dashboard -> Project Settings -> API keys)
set SUPABASE_URL=https://soxsxeubcnmkmilgkhus.supabase.co
set SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNveHN4ZXViY25ta21pbGdraHVzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NDExNDA2NCwiZXhwIjoyMDk5NjkwMDY0fQ.PHp-5QWlbI8N5xshje6tXCFXH3L2s35fHhAYAhZs2fc
set OPENAI_API_KEY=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

cd /d "%~dp0server"
node index.js

pause
