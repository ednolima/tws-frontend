@echo off
setlocal
cd /d "%~dp0"

set PORT=8001
set URL=http://127.0.0.1:%PORT%/

echo ===== Iniciando servidor (porta %PORT%) =====
echo (A janela ficara aberta; se houver erro, ele aparecera abaixo)
echo.

REM Abre o navegador quando a aplicacao estiver respondendo
start "" powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$u='%URL%'; for ($i=0; $i -lt 120; $i++) { try { Invoke-WebRequest -UseBasicParsing -Uri $u -TimeoutSec 1 | Out-Null; Start-Process $u; break } catch { Start-Sleep -Milliseconds 500 } }"

REM Sobe o servidor
python app.py

echo.
echo ===== Processo encerrado =====
pause
