# DelaGames

Plataforma web gratuita y modular de juegos bíblicos y recreativos con identidad institucional **Del.A**.

> **Estado actual:** Fase 01 — Foundation (`v0.1.0`). Ver la hoja de ruta completa en [ROADMAP.md](./ROADMAP.md) y la especificación maestra en [SPECIFICATION.md](./SPECIFICATION.md).

## Stack tecnológico

- **Frontend / Web:** Next.js (App Router) + React + TypeScript estricto + Tailwind CSS
- **Datos / Auth / Realtime:** Supabase (PostgreSQL + RLS + Auth + Realtime + Storage)
- **Pruebas:** Vitest
- **Despliegue previsto:** Vercel

## Inicio rápido en local

```bash
npm install
npm run dev
```

Abrí `http://localhost:3000`. Sin variables de Supabase en `.env.local`, la app funciona en modo desarrollo local con **datos de prueba claramente marcados**.

### Conectar tu proyecto de Supabase

Seguí paso a paso [docs/SUPABASE_SETUP.md](./docs/SUPABASE_SETUP.md) para crear `.env.local`, aplicar `supabase/migrations/0001_foundation.sql` y asignar el primer `superadministrador`.

## Comandos disponibles

```bash
npm run dev        # Servidor de desarrollo en http://localhost:3000
npm run typecheck  # Verificación estricta de TypeScript
npm run test       # Suite de pruebas automatizadas (Vitest)
npm run lint       # Revisión ESLint
npm run build      # Compilación de producción
```

## Documentación técnica

- [SPECIFICATION.md](./SPECIFICATION.md) — Especificación maestra del producto
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Arquitectura modular y decisiones técnicas
- [GAME_ENGINE.md](./GAME_ENGINE.md) — Contrato rector y ciclo de vida del Game Engine
- [GAME_DEVELOPMENT.md](./GAME_DEVELOPMENT.md) — Contrato `GameModule` y guía para integrar juegos
- [SECURITY.md](./SECURITY.md) — Roles, RBAC, RLS, secretos y privacidad
- [ROADMAP.md](./ROADMAP.md) — Fases y versiones
- [CHANGELOG.md](./CHANGELOG.md) — Historial de cambios
- [docs/SUPABASE_SETUP.md](./docs/SUPABASE_SETUP.md) — Conexión paso a paso con Supabase

## Prototipo histórico (Mil Razones)

El juego original en Python (`mil_razones.py`) se conserva operativo en [`legacy/mil-razones-python/`](./legacy/mil-razones-python/).
