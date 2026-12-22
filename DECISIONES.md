# Decisiones del proyecto

## 2026-12-01 · #108 · Cliente React + Vite

Alineación pedida: Node 24 / módulos ES / Vitest / ESLint 9. Se alinea `client/` con `server/`:
React 18 (`react`/`react-dom` 18.3.1); ES modules; Vite 6 + @vitejs/plugin-react;
proxy `/api` → `http://127.0.0.1:3000`; Vitest 3 (`vitest run`, `vitest ^3.0.5` → 3.2.7); jsdom;
@testing-library/react + @testing-library/dom + @testing-library/jest-dom; ESLint 9 flat config
(`eslint` ^9.20.1 → 9.39.5, `@eslint/js` ^9.20.0 → 9.39.5) + plugins React; scaffolding manual mínimo sin extras
(Tailwind/Zustand/Router/Axios fuera de #108); portada muestra "AulaFix"; chunk único hasta
`npm test` + `npm run lint` verdes en `client/`; PR hacia `develop` con revisión por otro integrante.

Caso de error acordado (no estaba en la issue; verificado, no automatizado porque en #108 ningún
código llama a `/api`): con el backend apagado en `http://127.0.0.1:3000`, las peticiones a `/api`
reciben error del proxy sin tumbar el servidor de Vite, `npm test` no depende del backend y la
portada sigue mostrando "AulaFix"; si `npm test` o `npm run lint` están en rojo, el trozo no se
considera terminado.

NOTA HONESTA: entorno verificable Node v22.13.0, sin Node 24; versiones elegidas compatibles con
Node 22 y 24; no se impone `engines >= 24`. (Si tu entorno real es Node 24, se puede añadir.)

Ayuda de la IA: leyó issue #108, `server/package.json`, convenciones ESLint/Vitest del servidor,
contrato de equipo; verificó versiones en npm (solo lectura); propuso el chunk; no editó sin [PLAN]
aprobado.

## 2026-12-07 · #126 · Modelo User y roles en inglés

Se acordó usar valores de rol en inglés en el modelo `User`: `STUDENT`, `TEACHER`,
`MAINTENANCE` y `ADMIN`, con `STUDENT` por defecto. La issue #126 y la documentación
previa usaban `ALUMNO`, `PROFESOR`, `MANTENIMIENTO` y `ADMIN`; a partir de ahora el
código usa inglés y la interfaz podrá traducir las etiquetas al español. `passwordHash`
se guarda como hash, nunca en claro, con `select: false` y fuera de `toJSON()`.

Ayuda de la IA: leyó la issue #126 y `DECISIONES.md`; detectó la contradicción de
nombres y propuso el enum en inglés; no editó sin aprobación.

## 2026-12-07 · #113 · Login mock, JWT y seed de usuarios

Se implementó `POST /api/auth/login` en modo mock (`USE_MOCK_AUTH=true`): valida
`email`/`password` como strings, busca al usuario en MongoDB y devuelve
`{ token, expiresIn, user }` sin `passwordHash`. El token es un JWT HS256 firmado
con `JWT_SECRET`, con payload `{ sub: user._id.toString(), role: user.role }` y
caducidad de 8 h (`JWT_EXPIRES_IN`, devuelto tal cual en `expiresIn`). Se añadió
`jsonwebtoken ^9.0.3`, la misma versión que el PR #132, y `scrypt` de `node:crypto`
con sal aleatoria por usuario (formato `scrypt$<sal>$<hash>`) para no guardar
contraseñas en claro. Usuario inexistente, inactivo o contraseña incorrecta
devuelven el mismo 401 «Credenciales inválidas» para no revelar si el email existe.
`GET /api/auth/me` queda pendiente de integrar el `requireAuth` de #132.

El seed (`npm run seed`) es idempotente con `$setOnInsert` + `upsert` por email:
si el usuario ya existe no se toca y si no, se crea. Con `$set` cada ejecución
sobrescribiría nombre, rol, estado y `passwordHash` de los usuarios existentes.
Carga 4 usuarios ficticios (STUDENT, TEACHER, MAINTENANCE y ADMIN) con una
contraseña ficticia común definida en `seedUsers.js`.

Ayuda de la IA: trabajó con los criterios de la issue #113 aportados por el
estudio y el contrato de #132; propuso el login mock, el esquema scrypt y el seed
idempotente; escribió código y pruebas con aprobación por trozos.

## 2026-12-08 · #139 · Decisiones del sprint 2

Decididas:
1. Roles del sprint: Gabi es Product Owner y Aarón es Scrum Master.
2. Idioma: los nombres de código, rutas, colecciones, campos y valores de dominio van en inglés (users, incidents, reportedBy); la interfaz se muestra en español.
3. Alcance de MVP-01 (#113): el sprint 2 hace el inicio de sesión en modo mock con roles y JWT. El login con Séneca/iPasen queda para más adelante, por el riesgo legal y de RGPD con datos de menores.
4. Dónde se guarda el token en el cliente: sessionStorage (se borra al cerrar la pestaña), con caducidad corta y borrado de la sesión si el servidor responde 401. Se revisa cuando entre el login con Séneca y se valora una cookie httpOnly. Decidido con Álvaro.

Pendientes de confirmar con el equipo (propuesta):
5. Estados de la incidencia: los cinco del backlog (Pendiente, En revisión, En reparación, Resuelta, Desestimada), con valores en inglés en el código. Decidido por Gabi como Product Owner en #150.
6. Fotografía: mantener MVP-03 con foto obligatoria y corregir la propuesta, que la tenía como opcional. Decide Gabi.
7. Espacios: lista fija en el código, no una colección spaces. Se revisa en MVP-06 si hace falta que mantenimiento administre los espacios y, en ese caso, se pasa a colección. Decidido por Gabi (Product Owner) y Aarón (modelo de datos) en #150.
8. Librerías del cliente: en el sprint 2 solo React Router; el resto (Zustand, Tailwind, Axios) cuando una funcionalidad lo pida y tras preguntar al agente. Decide Álvaro.

Ayuda de la IA: leyó la issue y DECISIONES.md y añadió la entrada con las decisiones indicadas; no editó nada más sin aprobación.

## 2026-12-08 · #144 · Sesión del cliente y GET /api/auth/me

`GET /api/auth/me` se protege con `requireAuth` y devuelve `{ user }` con el usuario
leído de MongoDB, sin `passwordHash`. Responde `401` si el `sub` no es un ObjectId
válido, si el usuario no existe o si está inactivo. El cliente guarda `{ token, user }`
en `sessionStorage` bajo `aulafix.auth.session`, valida la sesión al recargar con
`/api/auth/me`, la limpia ante `401` y no muestra contenido privado mientras valida.
Si la validación falla por red o por un error `5xx`, no muestra la pantalla privada y
ofrece reintentar. Se añade `react-router-dom` como única librería nueva.

Ayuda de la IA: revisó la issue #144, `DECISIONES.md` #139, el login y los middlewares
existentes; propuso el contrato de `/me` y el trozo de cliente; no editó sin aprobación.

## 2026-12-09 · #150 · Estados, categorías y ubicación de las incidencias

Gabi (Product Owner) aceptó la propuesta para el modelo `Incident`:

1. Estados (5), con valores en inglés en el código y texto en español en pantalla:
   - `PENDING` — «Pendiente»
   - `IN_REVIEW` — «En revisión»
   - `IN_REPAIR` — «En reparación»
   - `RESOLVED` — «Resuelta»
   - `DISMISSED` — «Desestimada»

   Motivo: `DISMISSED` evita borrar incidencias, así que no se pierde historial.
2. Categorías (6): `ELECTRICITY`, `PLUMBING`, `FURNITURE`, `IT_EQUIPMENT`, `CLEANING`, `OTHER`.

   Motivo: `OTHER` evita que el usuario se quede bloqueado si su problema no encaja.
3. Ubicación:
   - `space` (obligatorio, lista fija de 9 valores): `CLASSROOM`, `LAB`, `LIBRARY`, `GYM`, `CAFETERIA`, `RESTROOMS`, `CORRIDOR`, `COURTYARD`, `OTHER`.
   - `floor` (obligatorio, 5 valores): `GROUND`, `FIRST`, `SECOND`, `THIRD`, `OUTDOOR`.
   - `detail` (opcional): texto libre, máximo 200 caracteres.

   Motivo: `detail` libre cubre casos concretos sin inflar las listas.
4. Espacios: lista fija en el código, no una colección spaces. Motivo: es más rápido y el sprint es corto. Se revisa en MVP-06 si mantenimiento necesita administrarlos.

Ayuda de la IA: leyó la issue #150, el comentario de aceptación de Gabi y `DECISIONES.md`; trasladó los valores exactos a esta entrada y actualizó los puntos 5 y 7 de #139; no editó código ni otros ficheros.

## 2026-12-18 · #118 · Bandeja de mantenimiento (API y pantalla)

David eligió exponer la bandeja como `GET /api/incidents/maintenance` (protegida con
`requireAuth` y `requireRole('MAINTENANCE','ADMIN')`), antes de `/:id`, para no chocar con
el listado general previsto en #116 y garantizar 403 en servidor a roles no autorizados.
La respuesta devuelve `{ incidents: [...] }` con campos explícitos (`_id`, `title`,
`category`, `location`, `status`, `createdAt`, `reportedBy`, `photo`), donde `reportedBy`
se limita a `{ _id, name, role }` (o `null`) y `photo` es `incident.photo ?? null` por
compatibilidad con Sprint 3. Se eligió orden por antigüedad ascendente por defecto
(`createdAt: 1`, desempate por `_id`) con parámetro opcional `order=asc|desc` validado
por lista blanca (400 si no es válido). En cliente, la bandeja se ubicará en `/maintenance`
(bajo `ProtectedRoute`), con enlace visible en `HomePage` solo para `MAINTENANCE`/`ADMIN`;
si un usuario sin rol abre la ruta, la página consultará la API y mostrará el 403 devuelto
por el servidor como alerta clara sin exponer contenido interno (401 limpiará sesión),
siguiendo el patrón de `IncidentDetailPage`.

Ayuda de la IA: contrastó ruta dedicada frente a `GET /api/incidents` y orden fijo frente
a parámetro validado; para la UI comparó mostrar el 403 tras consultar la API, una guarda
de rol en cliente y embeber la bandeja en `HomePage`, priorizando el patrón existente y la
comprobación real del 403.
