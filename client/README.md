# AulaFix — Cliente (Frontend)

Cliente web de AulaFix, construido con React 18 y Vite 6. Muestra la portada de la
aplicación y consulta el estado de la API al cargar.

## Requisitos

- Node.js `>=24` (fijado en `engines` de `package.json`).
- npm.

## Instalación

Desde esta carpeta:

```bash
npm ci
```

## Scripts disponibles

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo de Vite con recarga en caliente. |
| `npm run build` | Genera la versión de producción en `dist/`. |
| `npm run preview` | Sirve localmente la versión generada en `dist/`. |
| `npm test` | Ejecuta las pruebas una vez con Vitest. |
| `npm run test:watch` | Ejecuta Vitest en modo vigilancia. |
| `npm run lint` | Analiza el código con ESLint. |

## Estructura

```text
client/
├── index.html
├── vite.config.js
├── eslint.config.js
├── package.json
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── App.test.jsx
    └── setupTests.js
```

- `src/main.jsx`: punto de entrada que monta la aplicación React.
- `src/App.jsx`: portada de AulaFix y consulta del estado de la API.
- `src/App.test.jsx`: pruebas del componente `App`.
- `src/setupTests.js`: configuración común de las pruebas.
- `vite.config.js`: configuración de Vite, el proxy de `/api` y Vitest.
- `eslint.config.js`: configuración de ESLint.

## Pruebas

Las pruebas usan Vitest con jsdom y Testing Library. Cada prueba se coloca junto al
componente que cubre, con el sufijo `*.test.jsx` dentro de `src/`.

```bash
npm test
```

Para desarrollar con las pruebas en modo vigilancia:

```bash
npm run test:watch
```

## API y proxy

Durante el desarrollo, Vite redirige las peticiones a `/api` hacia
`http://127.0.0.1:3000`. Por eso el servidor debe estar arrancado para que la portada
pueda consultar `GET /api/health`.

La portada muestra:

- `La API responde y MongoDB también` cuando la API devuelve una respuesta correcta.
- `La API responde, pero MongoDB no está disponible` cuando la API devuelve un `503`.
- `No se ha podido consultar la API` cuando falla la conexión con la API.
