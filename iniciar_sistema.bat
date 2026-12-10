@echo off
chcp 65001 >nul
setlocal

cd /d "%~dp0"

echo ==================================================
echo   Chifa Polleria D'Lidia - Inicio del Sistema
echo ==================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js no esta instalado o no esta en el PATH.
    pause
    exit /b 1
)

where pnpm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] pnpm no esta instalado o no esta en el PATH.
    echo Puedes instalarlo con: npm install -g pnpm
    pause
    exit /b 1
)

if not exist "dlidia-backend\.env" (
    echo [AVISO] No se encontro dlidia-backend\.env.
    echo Copia dlidia-backend\.env.example a dlidia-backend\.env y configura tus credenciales de PostgreSQL.
    pause
    exit /b 1
)

echo [1/4] Instalando dependencias del backend...
pushd dlidia-backend
call pnpm install
if errorlevel 1 (
    popd
    echo [ERROR] Fallo la instalacion de dependencias en dlidia-backend.
    pause
    exit /b 1
)
popd

echo.
echo [2/4] Instalando dependencias y compilando el frontend...
pushd dlidia-frontend
call pnpm install
if errorlevel 1 (
    popd
    echo [ERROR] Fallo la instalacion de dependencias en dlidia-frontend.
    pause
    exit /b 1
)

call pnpm build
if errorlevel 1 (
    popd
    echo [ERROR] Fallo la compilacion del frontend ^(pnpm build^).
    pause
    exit /b 1
)
popd

echo.
echo [3/4] Iniciando backend y frontend en ventanas separadas...
start "DLidia Backend (Puerto 3001)" cmd /k "cd /d "%~dp0dlidia-backend" && node src/index.js"
start "DLidia Frontend (Puerto 3000)" cmd /k "cd /d "%~dp0dlidia-frontend" && pnpm start"

echo.
echo [4/4] Esperando que los servidores inicien...
timeout /t 5 /nobreak >nul
start "" "http://localhost:3000"

echo.
echo Sistema iniciado correctamente en http://localhost:3000
echo Cierra las ventanas de Backend y Frontend cuando desees detener los servidores.
pause
