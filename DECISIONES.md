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
