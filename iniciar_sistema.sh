#!/usr/bin/env bash
set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

BACKEND_PID=""
FRONTEND_PID=""
CLEANED_UP=0

cleanup() {
    if [ "$CLEANED_UP" -eq 1 ]; then
        return
    fi
    CLEANED_UP=1
    echo ""
    echo "Deteniendo servidores..."

    if [ -n "$FRONTEND_PID" ] && kill -0 "$FRONTEND_PID" 2>/dev/null; then
        pkill -TERM -P "$FRONTEND_PID" 2>/dev/null || true
        kill -TERM "$FRONTEND_PID" 2>/dev/null || true
    fi

    if [ -n "$BACKEND_PID" ] && kill -0 "$BACKEND_PID" 2>/dev/null; then
        pkill -TERM -P "$BACKEND_PID" 2>/dev/null || true
        kill -TERM "$BACKEND_PID" 2>/dev/null || true
    fi

    wait 2>/dev/null || true
    echo "Servidores detenidos correctamente."
}

trap cleanup INT TERM EXIT

echo "=================================================="
echo "  Chifa Pollería D'Lidia - Inicio del Sistema"
echo "=================================================="
echo ""

if ! command -v node >/dev/null 2>&1; then
    echo "[ERROR] Node.js no está instalado o no está en el PATH."
    exit 1
fi

if ! command -v pnpm >/dev/null 2>&1; then
    echo "[ERROR] pnpm no está instalado o no está en el PATH."
    echo "Puedes instalarlo con: npm install -g pnpm"
    exit 1
fi

if [ ! -f "$SCRIPT_DIR/dlidia-backend/.env" ]; then
    echo "[AVISO] No se encontró dlidia-backend/.env."
    echo "Copia dlidia-backend/.env.example a dlidia-backend/.env y configura tus credenciales de PostgreSQL."
    exit 1
fi

echo "[1/4] Instalando dependencias del backend..."
(cd "$SCRIPT_DIR/dlidia-backend" && pnpm install) || {
    echo "[ERROR] Falló la instalación de dependencias en dlidia-backend."
    exit 1
}

echo ""
echo "[2/4] Instalando dependencias y compilando el frontend..."
(cd "$SCRIPT_DIR/dlidia-frontend" && pnpm install && pnpm build) || {
    echo "[ERROR] Falló la instalación o compilación en dlidia-frontend."
    exit 1
}

echo ""
echo "[3/4] Iniciando backend (puerto 3001) y frontend (puerto 3000)..."
(cd "$SCRIPT_DIR/dlidia-backend" && exec node src/index.js) &
BACKEND_PID=$!

(cd "$SCRIPT_DIR/dlidia-frontend" && exec pnpm start) &
FRONTEND_PID=$!

echo ""
echo "[4/4] Esperando que los servidores inicien..."
sleep 5

if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "http://localhost:3000" >/dev/null 2>&1 &
elif command -v open >/dev/null 2>&1; then
    open "http://localhost:3000" >/dev/null 2>&1 &
else
    echo "Abre manualmente http://localhost:3000 en tu navegador."
fi

echo ""
echo "Sistema activo en http://localhost:3000 (Backend PID: $BACKEND_PID, Frontend PID: $FRONTEND_PID)"
echo "Presiona Ctrl+C para detener ambos servidores."

wait "$BACKEND_PID" "$FRONTEND_PID"
