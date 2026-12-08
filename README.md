# AulaFix

AulaFix permite a profesorado y alumnado de un instituto reportar averías de aulas y espacios, y al personal de mantenimiento gestionarlas.

## Arranque desde un clon limpio

### 1. Requisitos previos

- **Node.js 24** instalado.
- **MongoDB** local arrancado en `127.0.0.1:27017`.
- **npm** (incluido con Node.js).

### 2. Clonar el repositorio

```bash
git clone https://github.com/aarongnaranjo2007-rgb/AulaFix.git
cd AulaFix
```

### 3. Instalar dependencias

Instala las dependencias del servidor y del cliente con `npm ci`:

```bash
cd server
npm ci
cd ../client
npm ci
cd ..
```

### 4. Configurar variables de entorno del servidor

Copia el archivo de ejemplo y crea `server/.env`:

```bash
cp server/.env.example server/.env
```

Revisa `server/.env` y ajusta los valores necesarios. Para MongoDB local, la variable `MONGODB_URI` debe apuntar a tu instancia local, por ejemplo:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/aulafix
```

> No subas `server/.env` al repositorio. El archivo `.env.example` solo contiene nombres y valores de ejemplo.

### 5. Comandos de verificación

Ejecuta las pruebas y el linter en ambos proyectos antes de arrancar:

```bash
cd server
npm test
npm run lint
cd ../client
npm test
npm run lint
cd ..
```

Todos los comandos deben terminar sin errores.

### 6. Arranque en desarrollo

Abre dos terminales desde la raíz del repositorio.

**Terminal 1 — servidor** (puerto 3000):

```bash
cd server
npm run dev
```

**Terminal 2 — cliente** (puerto 5173):

```bash
cd client
npm run dev
```

Con ambos procesos arrancados, abre `http://localhost:5173`. El cliente redirige las peticiones `/api/*` al servidor en `http://127.0.0.1:3000`.

### 7. Login mock

El sprint 2 usa autenticación mock. Revisa que en `server/.env` estén definidas estas variables:

```env
USE_MOCK_AUTH=true
JWT_SECRET=<valor-de-desarrollo>
JWT_EXPIRES_IN=8h
```

No uses un secreto real ni subas `server/.env` al repositorio.

Carga los usuarios ficticios con el seed:

```bash
cd server
npm run seed
```

Después, con el servidor y el cliente arrancados, abre `http://localhost:5173/login`. Los usuarios y la contraseña ficticia común están definidos en `server/src/scripts/seedUsers.js`; no se reproducen aquí para no confundirlos con credenciales reales.

La sesión se guarda en `sessionStorage`, se mantiene al recargar la pestaña y se borra al cerrarla. Si la API responde `401`, el cliente elimina la sesión y vuelve a `/login`.

## Comprobación rápida

- `GET /api/health` devuelve `200` cuando la API y MongoDB están disponibles.
- `GET /api/health` devuelve `503` cuando la API responde pero MongoDB no está disponible.
- `POST /api/auth/login` devuelve `200` con un usuario ficticio del seed y `401` con credenciales incorrectas.
- `GET /api/auth/me` devuelve `200` con un token válido y `401` sin token, con token inválido o caducado.
- Sin sesión, `/` redirige a `/login`.
- Con sesión, la portada muestra el nombre y el rol del usuario y el estado de conexión con la API y MongoDB.

## Documentación y equipo

- [Propuesta técnica](./docs/PROPUESTA.md)
- [Contrato de equipo](./docs/CONTRATO.md)
- [Equipo y recursos](./docs/propuesta/04-recursos.md)
