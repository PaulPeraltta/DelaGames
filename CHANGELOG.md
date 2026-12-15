# Changelog — DelaGames

Todos los cambios relevantes del proyecto se registran aquí.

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
  - Documento rector [GAME_ENGINE.md](./GAME_ENGINE.md) y especificación [docs/games/mil-razones.md](./docs/games/mil-razones.md).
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
- Documentación fundacional: `SPECIFICATION.md`, `ARCHITECTURE.md`, `GAME_DEVELOPMENT.md`, `SECURITY.md`, `ROADMAP.md`, `docs/SUPABASE_SETUP.md` y `.env.example`.
- Esquema inicial reproducible de PostgreSQL con Row Level Security (`supabase/migrations/0001_foundation.sql`) y seed de desarrollo (`supabase/seed/dev_seed.sql`).
- Contrato común `GameModule` y registro validado (`src/game-engine/`), definiciones iniciales en borrador de los 3 juegos MVP (`trivia`, `codigo-biblico`, `verdadero-falso`).
- Modelo de autorización RBAC (`src/auth/permissions.ts`) y contrato del motor multijugador (`src/multiplayer/types.ts`).
- Shell inicial mobile-first con modo claro/oscuro persistente, catálogo filtrable con datos de prueba claramente identificados, fichas de juego y secciones base.
- Pruebas automatizadas en `tests/` para RBAC, registro de juegos, filtros de catálogo y transiciones de sala.

### Cambiado
- El prototipo inicial en Python (`mil_razones.py`) fue archivado íntegramente y operativo en `legacy/mil-razones-python/`.
