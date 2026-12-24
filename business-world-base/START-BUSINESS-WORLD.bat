@echo off
setlocal
cd /d "%~dp0"
title BUSINESS WORLD - Starter
where node >nul 2>nul || (
  echo Node.js fehlt. Bitte Node.js 22 LTS von https://nodejs.org installieren.
  pause
  exit /b 1
)
where npm >nul 2>nul || (
  echo npm wurde nicht gefunden. Bitte Node.js erneut installieren.
  pause
  exit /b 1
)
if not exist "node_modules\three\package.json" goto install
if not exist "node_modules\vite\package.json" goto install
if not exist "node_modules\@dimforge\rapier3d-compat\package.json" goto install
goto launch
:install
echo [1/3] Installiere Spielpakete. Beim ersten Start ist Internet erforderlich.
call npm ci
if errorlevel 1 (
  echo.
  echo FEHLER: npm ci konnte die Pakete nicht laden.
  echo Pruefe Internetverbindung und starte diese Datei erneut.
  pause
  exit /b 1
)
:launch
echo [2/3] Starte den lokalen Multiplayer-Server...
start "BUSINESS WORLD Multiplayer" /min cmd /c "node server\index.mjs"
timeout /t 2 /nobreak >nul
for /L %%i in (1,1,10) do (
  curl -fsS http://127.0.0.1:2567/health >nul 2>nul && goto serverok
  timeout /t 1 /nobreak >nul
)
echo WARNUNG: Multiplayer-Server antwortet nicht auf Port 2567. Das Spiel startet trotzdem.
:serverok
echo [3/3] Starte das Spiel im Browser...
call npm start
if errorlevel 1 (
  echo.
  echo Das Spiel konnte nicht gestartet werden. Pruefe die Fehlermeldung oben.
  pause
  exit /b 1
)
endlocal
