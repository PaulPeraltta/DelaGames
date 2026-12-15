# Changelog — DelaGames

Todos los cambios relevantes del proyecto se registran aquí.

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
