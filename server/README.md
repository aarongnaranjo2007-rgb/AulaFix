# AulaFix — Servidor (Backend)

API REST de AulaFix, construida con Node.js, Express 5 y Mongoose sobre MongoDB local en desarrollo.

## Requisitos

- Node.js `>=24` (fijado en `engines` de `package.json`).
- npm.
- MongoDB local en ejecución para el entorno de desarrollo.

## Instalación y configuración

Desde esta carpeta (`server/`):

```bash
npm ci
```

Crea el fichero `.env` a partir de `.env.example` y ajusta los valores si lo necesitas:

```bash
cp .env.example .env
```

| Variable | Descripción | Valor de ejemplo |
| --- | --- | --- |
| `PORT` | Puerto en el que escucha el servidor Express. | `3000` |
| `MONGODB_URI` | URI de conexión a MongoDB local. | `mongodb://127.0.0.1:27017/aulafix` |
| `CLIENT_ORIGIN` | Origen permitido por CORS (cliente Vite). | `http://localhost:5173` |
| `USE_MOCK_AUTH` | Activa el inicio de sesión mock con usuarios del seed. | `true` |
| `JWT_SECRET` | Secreto para firmar y verificar tokens JWT. | `example-only-not-a-real-secret` |
| `JWT_EXPIRES_IN` | Tiempo de caducidad del token JWT. | `8h` |

## Scripts disponibles

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Inicia el servidor en desarrollo con recarga automática mediante Nodemon (`nodemon src/server.js`). |
| `npm run start` | Inicia el servidor sin recarga automática (`node src/server.js`). |
| `npm test` | Ejecuta las pruebas una vez con Vitest (`vitest run`). |
| `npm run test:watch` | Ejecuta Vitest en modo vigilancia. |
| `npm run lint` | Analiza el código con ESLint (`eslint .`). |
| `npm run seed` | Carga los usuarios iniciales en la base de datos (`node src/scripts/runSeed.js`). |

## Estructura

```text
server/
├── .env.example
├── eslint.config.js
├── package.json
├── vitest.config.js
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   └── health.controller.js
│   ├── middlewares/
│   │   ├── auth.middleware.js
│   │   └── errorHandler.js
│   ├── models/
│   │   └── user.model.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── health.routes.js
│   ├── scripts/
│   │   ├── runSeed.js
│   │   └── seedUsers.js
│   └── utils/
│       ├── password.js
│       └── token.js
└── tests/
    ├── auth.login.test.js
    ├── auth.middleware.test.js
    ├── errorHandling.test.js
    ├── health.test.js
    ├── seed.users.test.js
    └── user.model.test.js
```

- `src/app.js`: configuración de Express, CORS, parseo JSON, rutas `/api` y middlewares de error.
- `src/server.js`: carga de variables de entorno, conexión a MongoDB y arranque del servidor HTTP.
- `src/config/db.js`: conexión y comprobación de estado de Mongoose frente a MongoDB.
- `src/controllers/`: lógica de los endpoints (`health` y `auth`).
- `src/middlewares/`: verificación de JWT y control de acceso por rol (`auth.middleware.js`), además del manejador de rutas no encontradas y errores (`errorHandler.js`).
- `src/models/`: esquemas y modelos de Mongoose (`user.model.js`).
- `src/routes/`: definición de rutas de Express para `/api/health` y `/api/auth`.
- `src/scripts/`: scripts de utilidad como la carga inicial de usuarios (`seedUsers.js` y `runSeed.js`).
- `src/utils/`: utilidades para hash/verificación de contraseñas y firma de tokens JWT.

## Pruebas

Las pruebas usan Vitest y Supertest y se encuentran en `server/tests/`:

```bash
npm test
```

Para desarrollar con las pruebas en modo vigilancia:

```bash
npm run test:watch
```

## Endpoints y roles

Endpoints disponibles actualmente:

- `GET /api/health`: comprueba el estado de la API y la conexión con MongoDB. Devuelve `200` si la base de datos está disponible o `503` si falla.
- `POST /api/auth/login`: autentica a un usuario en modo mock (requiere `USE_MOCK_AUTH=true`) con `email` y `password`. Devuelve `200` con `token`, `expiresIn` y `user`, o `400` / `401` / `503` según el caso de error.

Roles definidos en el modelo `User`:

- `STUDENT`
- `TEACHER`
- `MAINTENANCE`
- `ADMIN`
