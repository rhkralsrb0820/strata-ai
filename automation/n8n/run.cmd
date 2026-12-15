@echo off
rem Local self-hosted n8n for STRATA AI. Needs Node 24 + n8n installed under %USERPROFILE%\tools (see README).
rem Execute Command is disabled by default in n8n 2.x; enabled here because WF01/WF02 run the local Python collectors.
rem Binds to localhost only. Telemetry off.
set "PATH=%USERPROFILE%\tools\node-v24.24.0-win-x64;%USERPROFILE%\tools\n8n;%PATH%"
for %%I in ("%~dp0..\..") do set "STRATA_HOME=%%~fI"
set NODES_EXCLUDE=[]
set N8N_HOST=localhost
set N8N_LISTEN_ADDRESS=127.0.0.1
set N8N_DIAGNOSTICS_ENABLED=false
set N8N_VERSION_NOTIFICATIONS_ENABLED=false
set N8N_TEMPLATES_ENABLED=false
set N8N_PERSONALIZATION_ENABLED=false
if "%~1"=="" (n8n start) else (n8n %*)
