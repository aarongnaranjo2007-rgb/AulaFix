# AGENTS.md — AulaFix

## Proyecto y estructura

AulaFix permite a profesorado y alumnado de un instituto reportar averías de aulas y espacios, y al personal de mantenimiento gestionarlas.

Dos proyectos npm independientes:

- `client/`: React con Vite.
- `server/`: Express con Mongoose y MongoDB. En `server/src/`: `routes/`, `controllers/`, `models/`, `middlewares/` y `config/`.

## Comandos y pruebas

- En dos terminales, desde `client/` y desde `server/`: `npm run dev`.
- Usamos Node 24 y Vitest en los dos proyectos.
- Desde cada proyecto afectado: `npm test` y después `npm run lint`.
- Las pruebas del servidor van en `server/tests/`.
- Las pruebas del cliente van junto al componente, como `*.test.jsx` en `client/src/`.
- Cada cambio de API cubre el caso correcto y al menos un error o una denegación de permisos.

## Configuración común

- El servidor usa `PORT` (por defecto 3000); el cliente usa 5173.
- La conexión se lee de `MONGODB_URI` en `server/.env`.
- El cliente llama a la API con rutas relativas `/api/...`; Vite las redirige al servidor con su proxy hacia `http://127.0.0.1:3000`.
- `GET /api/health` devuelve 200 con la base de datos disponible y 503 si falla.

## Estilo e idioma

- JavaScript con módulos ES.
- Explicaciones en español; nombres de código, rutas y mensajes de commit en inglés.
- Fichero de ejemplo de estilo: `server/src/controllers/health.controller.js`.

## Datos y seguridad

- El modelo se amplía según las consultas de cada funcionalidad.
- Validación en el servidor, permisos por recurso y middleware central de errores.
- Datos ficticios.
- Secretos en `.env`; en `.env.example` solo nombres y valores de ejemplo.
- Las sesiones se registran: nada de credenciales ni datos personales en el chat.
- Nunca leer `.env`.

## Git y permisos

- Una rama `feature/<n.º>-<tarea>` desde `develop` por cada issue.
- PR a `develop` revisada por otra persona; nadie integra la suya.
- El agente solo hace commit o push si se le pide.

## Límites del agente

- **Siempre:** comprobar permisos antes de devolver datos de otro usuario.
- **Preguntar antes de:** añadir dependencias, cambiar la API o el modelo, borrar datos o ficheros, tocar trabajo ajeno, `AGENTS.md`, las skills o la CI.
- **Nunca:** desactivar una prueba o una regla del linter para que pase, ni subir `.env`.

## Skills

- `security-best-practices` siempre que el cambio toque entradas de usuario, autenticación, permisos o datos.
- `mongodb-schema-design` al diseñar o cambiar modelos.

## Regla obligatoria del estudio (texto literal)

```text
Carga y aplica siempre la skill `metodo-dawfs` de `.opencode/skills/metodo-dawfs/SKILL.md`
antes de diseñar, implementar, dividir trabajo en issues o depurar en este proyecto.
Si no puedes cargarla, avisa al estudio y espera a que esté disponible antes de
continuar con esa tarea.
```
