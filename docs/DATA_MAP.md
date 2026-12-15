# Mapa de datos — AulaFix MVP

> Actualización de la #156 sobre el mapa original de la #112.  
> Referencias: #112 (mapa inicial), #150 (estados/categorías/ubicación), #151 (contrato API incidencias), #153 (modelo Incident), #155/#165 (API incidencias en servidor), #156 (esta actualización).  
> Refleja lo acordado/implementado hasta MVP-02 (contrato de incidencias). No incluye decisiones de MVP-03/05/06/07/08 más allá de marcarlas como planificadas.

## Convenciones

- Nombres de código, colecciones, campos y valores de dominio en inglés; interfaz en español (DECISIONES #139).
- Modelo ampliado según las consultas de cada funcionalidad (AGENTS.md): este mapa cubre lo actual y señala lo pendiente.
- `reportedBy` se toma siempre del token (`req.user.id`), nunca del body (contrato #151).

## Entidades y persistencia (actual)

| Entidad | Colección / persistencia | Qué se incrusta | Qué se referencia | Consulta / uso que lo justifica | Estado |
|---|---|---|---|---|---|
| `User` / Usuario | Colección `users` | `role` como valor enum en `User`. No hay `Center` en el modelo MVP. | `Incident.reportedBy` referencia a `User`. | Login mock: buscar por `email` y verificar `passwordHash` (scrypt, `select: false`) para emitir JWT. `GET /api/auth/me`: cargar usuario por `sub` del token (`requireAuth`). | Implementado (modelo + auth mock/login/me). |
| `Incident` / Incidencia | Colección `incidents` (modelo `Incident`) | `location` incrustada (`space`, `floor`, `detail?`). `category` y `status` como valores controlados. No se incrusta `User` completo. | `reportedBy` referencia `User` (`ObjectId`, ref `User`, required). | `POST /api/incidents`: crear incidencia (estado inicial `PENDING`, `reportedBy` desde token). `GET /api/incidents/:id`: detalle por `_id` con control de permiso. Índices: `{ status: 1, "location.space": 1 }` y `{ reportedBy: 1, createdAt: -1 }` (preparan filtros/bandeja/“Mis incidencias”). | Modelo implementado (#153). API de servidor acordada en contrato #151 e implementada (#155/#165). Cliente de formulario/detalle implementado con simulación (mock), pendiente de conectar a la API real. |
| `Location` / Ubicación | Incrustada en `Incident` (subdocumento sin `_id`) | `space` (obligatorio), `floor` (obligatorio), `detail` (opcional, texto libre, máx. 200). | No referencia colección `Space`. | Validar y mostrar la ubicación en alta/detalle; filtrar por espacio/estado en consultas futuras. | Implementado en modelo y en contrato #151. |
| `Category` / Categoría | Lista fija en código (no colección) | Valor en `Incident.category`. | Sin colección `categories`. | `GET /api/incidents/options` devuelve categorías válidas; `POST` valida contra la lista. | Implementado (constantes/modelo/contrato). |
| `Status` / Estado | Lista fija en código (no colección) | Valor en `Incident.status` (default `PENDING`). | Sin colección de estados. | Crear en `PENDING`; controlar valores válidos; base para ciclo de vida futuro. | Implementado (constantes/modelo). |

## Listas fijas (código)

Definidas en `server/src/models/incident.constants.js` (DECISIONES #150):

- **Estados (`INCIDENT_STATUSES`)**: `PENDING` («Pendiente»), `IN_REVIEW` («En revisión»), `IN_REPAIR` («En reparación»), `RESOLVED` («Resuelta»), `DISMISSED` («Desestimada»).
- **Categorías (`INCIDENT_CATEGORIES`)**: `ELECTRICITY`, `PLUMBING`, `FURNITURE`, `IT_EQUIPMENT`, `CLEANING`, `OTHER`.
- **Espacios (`INCIDENT_SPACES`)**: `CLASSROOM`, `LAB`, `LIBRARY`, `GYM`, `CAFETERIA`, `RESTROOMS`, `CORRIDOR`, `COURTYARD`, `OTHER`.
- **Plantas (`INCIDENT_FLOORS`)**: `GROUND`, `FIRST`, `SECOND`, `THIRD`, `OUTDOOR`.

Los espacios son lista fija en código, no una colección `spaces` (DECISIONES #139.7 / #150.4). Se revisa en MVP-06 si mantenimiento necesita administrarlos.

## Autenticación y sesión (contexto del mapa)

- Login **mock** (`USE_MOCK_AUTH=true`): `POST /api/auth/login` valida `email`/`password`, firma JWT HS256 con `sub` (id de usuario) y `role`, caducidad 8 h (`JWT_EXPIRES_IN`). (DECISIONES #113).
- `GET /api/auth/me` devuelve el usuario autenticado sin `passwordHash`; 401 si token inválido/usuario inexistente/inactivo (DECISIONES #144).
- El login con Séneca/iPasen queda para más adelante (DECISIONES #139.3); no forma parte del MVP actual.
- El cliente guarda la sesión en `sessionStorage` y la valida con `/api/auth/me` (DECISIONES #139.4 / #144).

## Permisos por rol (incidencias)

Permisos publicados por el contrato #151 para las rutas actuales:

| Ruta (contrato #151) | `STUDENT` | `TEACHER` | `MAINTENANCE` | `ADMIN` | Nota |
|---|---|---:|---:|---:|---|
| `GET /api/incidents/options` | Sí | Sí | Sí | Sí | Requiere autenticación (`requireAuth`). |
| `POST /api/incidents` | Sí | Sí | Sí | Sí | Requiere autenticación + rol permitido; `reportedBy` sale del token. |
| `GET /api/incidents/:id` | Solo propia | Solo propia | Sí (cualquiera) | Sí (cualquiera) | “Propia” = `incident.reportedBy` coincide con `req.user.id`. 403 si no tiene permiso; 404 si no existe; 400 si el id no es válido. |

Consultas/listados pendientes (no hay ruta en el contrato actual):

- **«Mis incidencias»** (MVP-05): pendiente. Consulta prevista: incidencias donde `reportedBy` = usuario autenticado (`STUDENT`/`TEACHER` ven las suyas; definir si `MAINTENANCE`/`ADMIN` también usan esta vista o la bandeja). No implementado en servidor ni como listado real en cliente.
- **Bandeja unificada de mantenimiento** (MVP-06): pendiente. Consulta prevista: listado global con filtros por estado/ubicación/categoría para `MAINTENANCE`/`ADMIN`. No implementado.

## Fuera del mapa actual / planificado (no implementado)

Estas entidades aparecen en el mapa #112 como visión MVP, pero no están en el modelo ni en el contrato #151 actual:

| Entidad | Previsión (backlog) | Estado |
|---|---|---|
| `Photo` / Fotografía | MVP-03. Asset externo (Cloudinary); `Incident` referenciaría URL segura; no guardar binario/base64 en MongoDB. | Planificado, no implementado. |
| `StateHistory` / Historial de estados | MVP-07. Colección separada con referencia a `Incident` y actor `User`; evita array ilimitado en `Incident`. | Planificado, no implementado. |
| `ClosureJustification` / Justificación de cierre | MVP-08. Asociada al evento de cierre en historial; obligatoria en `RESOLVED`/`DISMISSED` según reglas de negocio. | Planificado, no implementado. |
| `Center` / Centro | Mencionado en #112 como incrustado en `User`. | No está en `User`, ni en DECISIONES, ni en contrato #151; fuera del alcance actual. No añadir sin decisión del equipo. |
| Colección `spaces` | #112 la nombra como entidad; #150 decide lista fija en código. | Descartado para MVP actual. En MVP-06 se revisa si los espacios necesitan pasar a colección. |
| Colección `categories` | #112 la nombra como entidad; #150 decide lista fija en código. | Descartado para MVP actual (lista fija en código; no se acordó revisión de paso a colección). |

## Resumen de estado (para evitar ambigüedad)

- **Implementado:** modelos `User` e `Incident` (+ constantes/índices), auth mock/login/me, API de servidor de incidencias según contrato #151 (#155/#165: `GET /api/incidents/options`, `POST /api/incidents`, `GET /api/incidents/:id`) y cliente con formulario/detalle de incidencia usando API simulada (mock).
- **Pendiente:** conexión del cliente a la API real de incidencias, «Mis incidencias» (MVP-05), bandeja mantenimiento (MVP-06), foto (MVP-03), ciclo de vida/historial (MVP-07), justificación de cierre (MVP-08).
