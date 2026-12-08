@echo off
cd /d "%~dp0"

docker version >nul 2>&1
if errorlevel 1 (
    echo Docker ne repond pas. Ouvre Docker Desktop, attends "Engine running" puis relance ce fichier.
    pause
    exit /b 1
)

echo Lancement de Khademni (premier lancement : plusieurs minutes)...
docker compose up --build -d
if errorlevel 1 (
    echo Le lancement a echoue. Regarde les messages ci-dessus.
    pause
    exit /b 1
)

echo Attente du demarrage des services...
timeout /t 20 /nobreak >nul
start http://localhost:4200

echo.
echo Khademni tourne sur http://localhost:4200
echo Pour tout arreter : double-clic sur stop.bat
pause
