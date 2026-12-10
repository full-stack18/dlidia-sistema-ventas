# Chifa Pollería D'Lidia — Sistema de Ventas y Gestión de Pedidos

Sistema integral de ventas, pedidos en línea, cocina, caja, reparto y analítica en tiempo real para **Chifa Pollería D'Lidia**.

## Arquitectura del Sistema

El proyecto está organizado en dos aplicaciones independientes bajo un esquema cliente-servidor con comunicación REST y WebSockets:

- **`dlidia-backend/` (API REST & WebSockets)**:
  - Desarrollado con **Node.js**, **Express 5**, **Socket.IO**, **PostgreSQL (`pg`)**, **JWT**, **bcrypt** y **Zod**.
  - Estructura por capas: `routes/`, `controllers/`, `services/`, `repositories/`, `validators/`, `middleware/`, `config/` y `utils/`.
  - Expone la API en `http://localhost:3001` (configurable con `PORT`) y eventos en tiempo real vía Socket.IO.
- **`dlidia-frontend/` (Aplicación Web)**:
  - Desarrollado con **Next.js 16**, **React 19**, **Tailwind CSS v4** y **Socket.IO Client**.
  - **Vistas públicas**: catálogo y carrito (`/`), seguimiento de pedido (`/seguimiento`), ubicación (`/ubicacion`) e inicio de sesión (`/login`).
  - **Vistas internas por rol**: cocina (`/cocina`), caja (`/caja`), administración (`/admin`), analítica (`/analitica`) y motorizado (`/motorizado`).
  - Se ejecuta por defecto en `http://localhost:3000`.
- **Base de datos (PostgreSQL)**:
  - Migraciones SQL ubicadas en `dlidia-backend/migrations/`.

## Requisitos Previos

- **Node.js** (v20 o superior)
- **pnpm** (recomendado v11+; si no está instalado: `npm install -g pnpm`)
- **PostgreSQL** en ejecución y una base de datos creada (por defecto `dlidia_db`)

## Configuración de Variables de Entorno

Si clonaste el repositorio desde Git, crea tus archivos `.env` a partir de las plantillas incluidas (en el paquete ZIP de entrega académica los archivos `.env` reales ya están incluidos):

```bash
cp dlidia-backend/.env.example dlidia-backend/.env
# Opcional (por defecto apunta a http://localhost:3001):
cp dlidia-frontend/.env.example dlidia-frontend/.env
```

Edita `dlidia-backend/.env` con tus credenciales locales de PostgreSQL (`DB_USER`, `DB_HOST`, `DB_NAME`, `DB_PASSWORD`, `DB_PORT`), `JWT_SECRET`, `FRONTEND_URL` y `PORT`.

## Ejecución en Un Solo Clic

Los scripts de inicio automático instalan dependencias en `dlidia-backend` y `dlidia-frontend`, compilan el frontend (`pnpm build`), levantan ambos servidores y abren `http://localhost:3000` en el navegador.

### Windows
Haz doble clic en **`iniciar_sistema.bat`** (o ejecútalo desde CMD/PowerShell en la raíz del proyecto):

```bat
iniciar_sistema.bat
```

Se abrirán dos ventanas independientes (Backend en puerto `3001` y Frontend en puerto `3000`).

### Linux / macOS
Ejecuta el script **`iniciar_sistema.sh`** desde la raíz del proyecto:

```bash
./iniciar_sistema.sh
```

Presiona `Ctrl+C` en la terminal para detener ambos servidores de forma segura.

## Credenciales de Prueba

> **Nota:** El repositorio no incluye seeders ni contraseñas en texto plano dentro del código fuente; el inicio de sesión (`/api/auth/login`) valida contra la tabla `usuarios` de PostgreSQL usando hashes `bcrypt`. Los roles soportados por las rutas del sistema son `Administradora`, `Cajero`, `Cocina` y `Motorizado`.

Completa aquí los usuarios registrados en tu base de datos antes de la presentación o entrega:

| Rol | Usuario (`username`) | Contraseña | Módulo principal |
| :--- | :--- | :--- | :--- |
| `Administradora` | *(completar)* | *(completar)* | `/admin`, `/analitica`, `/caja`, `/cocina` |
| `Cajero` | *(completar)* | *(completar)* | `/caja`, `/cocina` |
| `Cocina` | *(completar)* | *(completar)* | `/cocina` |
| `Motorizado` | *(completar)* | *(completar)* | `/motorizado` |
