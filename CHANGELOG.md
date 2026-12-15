# Changelog — DelaGames

Todos los cambios relevantes del proyecto se registran aquí.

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
