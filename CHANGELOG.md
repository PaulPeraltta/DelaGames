# Changelog — DelaGames

Todos los cambios relevantes del proyecto se registran aquí.

## [Sin publicar]

### Cambiado
- **Documentación de desarrollo de juegos reunida en `docs/juegos/`** (índice, contrato `GameModule`, motor, pantalla de entrada y estética, seguridad, checklist de conformidad, plantilla y catálogo). Se movieron `GAME_DEVELOPMENT.md`, `GAME_ENGINE.md` y `docs/games/mil-razones.md`.
- **Decisión de diseño:** los modos de juego (Individual, Crear sala, Unirse) viven dentro de cada juego, con su estética propia; "Iniciar juego" abre el juego directamente.
- **Decisión de diseño:** no hay lista de salas abiertas; los juegos que lo soporten ofrecen **Encontrar rival** (emparejamiento). Sin chat ni mensajes no hay riesgo actual; se revisa la seguridad con menores cuando existan Amigos y mensajes. El juego ya no pide apodo ni avatar: los toma de la sesión. `/unirse` queda como puerta técnica solo con el código.
- **Decisión de diseño:** la ventana de detalle del juego pasa a ser una vista rápida (sin "Cómo se juega" ni etiquetas largas) con enlace a la ficha completa, que conserva todo el detalle.
- **Decisión de diseño:** quien llega sin sesión (por ejemplo, con un QR) pasa por la pantalla **"Antes de entrar"** (apodo y avatar de invitado, o iniciar sesión / crear cuenta) antes de abrir el juego, conservando el destino y el código.

### Seguridad y robustez (auditoría de las fases 01-04)
- **Estado en vivo en Supabase:** las salas y partidas ya no viven solo en la memoria del servidor. Nuevo almacén con control de versión (`src/storage/`) y tabla `live_state` (migración `0002_live_state.sql`, RLS sin políticas, solo accesible con la clave de servicio). Sin `SUPABASE_SERVICE_ROLE_KEY` se mantiene el modo memoria. Pruebas con un Supabase simulado; **sin probar aún contra un proyecto real**.
- Límite de uso al crear salas (10 por 10 min) y partidas individuales (30 por 10 min) por IP.
- Los almacenes ya no desalojan salas ni sesiones en curso al llenarse: rechazan la nueva con 503.
- Encabezados de seguridad (CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, HSTS en producción).
- Los reproductores de Mil Razones se cargan bajo demanda; la consulta de la sala es adaptativa (500 ms en partida, 1 s en espera, 4 s con la pestaña oculta, con retroceso si falla).

### Agregado
- **Conformidad de juegos:** un juego no se puede jugar hasta cumplir el checklist de 13 ítems (`src/game-engine/conformance.ts`), con bloqueo en servidor, interfaz y pruebas (`tests/game-conformance.test.ts`).

## [0.4.0-multiplayer] - 2026-12-15

### Agregado
- **Fase 04 (Multiplayer en vivo)**:
  - Motor autoritativo de salas (`src/multiplayer/room-engine.ts` y `room-store.ts`) sobre el contrato `GameEngineAdapter`: estados `espera → cuenta_regresiva → partida ↔ pausa → finalizada | cancelada`, equipos balanceados (Equipo Dorado vs Equipo Menta), auto-revelación por jugadores activos y auto-avance.
  - APIs de sala `/api/rooms` (`POST`), `/api/rooms/[code]` (`GET`), `/join`, `/host`, `/answer` y `/qr` (generación SVG con detección automática de IP Wi-Fi local).
  - Interfaz en vivo para **Anfitrión/Proyector** y **Jugador** ([MilRazonesRoomPlayer.tsx](./src/components/MilRazonesRoomPlayer.tsx)) integrada en el overlay pantalla completa de [GameLauncher.tsx](./src/components/GameLauncher.tsx) y en el acceso directo por QR `/unirse?code=XXXXXX`.
  - Pruebas automatizadas en `tests/multiplayer-room.test.ts`.

## [0.3.0-game-engine] - 2026-12-15

### Agregado
- **Fase 03 (Game Engine + primer juego jugable)**:
  - Documento rector [docs/juegos/02-motor-de-juego.md](./docs/juegos/02-motor-de-juego.md) y especificación [docs/juegos/catalogo/mil-razones.md](./docs/juegos/catalogo/mil-razones.md).
  - Motor autoritativo agnóstico en servidor (`src/game-engine/runtime.ts`, `scoring.ts`, `session-store.ts`, `adapters.ts`) con idempotencia por `submissionId`, validación de tiempo, token por sesión y garantía de cero filtración de respuestas en fase `activa`.
  - APIs del motor: `POST /api/game-sessions`, `GET /api/game-sessions/[id]`, `POST /api/game-sessions/[id]/answer`, `/reveal` y `/next`.
  - Juego **Mil Razones** (`src/games/mil-razones/`) migrado del prototipo legacy con sus 16 desafíos bíblicos, normalización NFD, ronda doble final ×2, portada 2D propia y jugador completo dentro del overlay **Iniciar juego** (`src/components/MilRazonesPlayer.tsx`).
  - Pruebas automatizadas del motor en `tests/game-engine-runtime.test.ts`.

## [0.2.0-core-platform] - 2026-12-15

### Agregado
- **Fase 02 (Core Platform)**:
  - Autenticación opcional en `/acceder` (modo **Invitado** inmediato con apodo + avatar prediseñado, y **Cuenta** con Google OAuth, email/contraseña y recuperación vía Supabase Auth).
  - Middleware de refresco de sesión (`src/middleware.ts`), callback seguro `/auth/callback` y `SessionProvider` con `UserMenu` en el encabezado.
  - Página **Mi perfil** (`/perfil`) y Route Handler `/api/profile` con minimización de datos, 8 avatares prediseñados, congregación privada por defecto y preferencias de tema/movimiento.
  - Endpoint real `POST /api/feedback` con validación en servidor, trampa honeypot antispam, rate limiting por IP e inserción en `public.feedback` (con modo vista previa local sin Supabase).
  - Servicio `getCatalogWithSupabase()` con fusión de metadatos editoriales y fallback seguro al registro local.
  - Panel `/admin` conectado a `getServerSession()` y `public.user_roles`.
  - Nuevas pruebas automatizadas en `tests/profile-validation.test.ts` y `tests/feedback.test.ts`.

## [0.1.0-foundation] - 2026-12-15

### Agregado
- **Fase 01 (Foundation)** de la plataforma **DelaGames** sobre Next.js (App Router), React, TypeScript estricto, Tailwind CSS y Vitest.
- Documentación fundacional: `SPECIFICATION.md`, `ARCHITECTURE.md`, `docs/juegos/`, `SECURITY.md`, `ROADMAP.md`, `docs/SUPABASE_SETUP.md` y `.env.example`.
- Esquema inicial reproducible de PostgreSQL con Row Level Security (`supabase/migrations/0001_foundation.sql`) y seed de desarrollo (`supabase/seed/dev_seed.sql`).
- Contrato común `GameModule` y registro validado (`src/game-engine/`), definiciones iniciales en borrador de los 3 juegos MVP (`trivia`, `codigo-biblico`, `verdadero-falso`).
- Modelo de autorización RBAC (`src/auth/permissions.ts`) y contrato del motor multijugador (`src/multiplayer/types.ts`).
- Shell inicial mobile-first con modo claro/oscuro persistente, catálogo filtrable con datos de prueba claramente identificados, fichas de juego y secciones base.
- Pruebas automatizadas en `tests/` para RBAC, registro de juegos, filtros de catálogo y transiciones de sala.

### Cambiado
- El prototipo inicial en Python (`mil_razones.py`) fue archivado íntegramente y operativo en `legacy/mil-razones-python/`.
