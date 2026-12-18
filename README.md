# DelaGames

Plataforma web gratuita y modular de juegos bíblicos y recreativos con identidad institucional **Del.A**.

> **Estado actual:** Fase 01 — Foundation (`v0.1.0`). Ver la hoja de ruta completa en [ROADMAP.md](./docs/producto/ROADMAP.md) y la especificación maestra en [SPECIFICATION.md](./docs/producto/SPECIFICATION.md).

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

Seguí paso a paso [docs/SUPABASE_SETUP.md](./docs/tecnica/SUPABASE_SETUP.md) para crear `.env.local`, aplicar `supabase/migrations/0001_foundation.sql` y asignar el primer `superadministrador`.

## Comandos disponibles

```bash
npm run dev        # Servidor de desarrollo en http://localhost:3000
npm run typecheck  # Verificación estricta de TypeScript
npm run test       # Suite de pruebas automatizadas (Vitest)
npm run lint       # Revisión ESLint
npm run build      # Compilación de producción
```

## Documentación técnica

**Producto** (`docs/producto/`)
- [SPECIFICATION.md](./docs/producto/SPECIFICATION.md) — Especificación maestra del producto
- [ROADMAP.md](./docs/producto/ROADMAP.md) — Fases y versiones
- [IDEAS.md](./docs/producto/IDEAS.md) — Backlog de ideas de juegos y de plataforma, aún sin decidir

**Técnica** (`docs/tecnica/`)
- [ARCHITECTURE.md](./docs/tecnica/ARCHITECTURE.md) — Arquitectura modular y decisiones técnicas
- [SECURITY.md](./docs/tecnica/SECURITY.md) — Roles, RBAC, RLS, secretos y privacidad
- [SUPABASE_SETUP.md](./docs/tecnica/SUPABASE_SETUP.md) — Conexión paso a paso con Supabase

**Diseño** (`docs/diseno/`)
- [DESIGN_INVENTORY.md](./docs/diseno/DESIGN_INVENTORY.md) — Inventario de pantallas, modales y flujos (referencia para diseño)
- [PLAN_IMPLEMENTACION.md](./docs/diseno/PLAN_IMPLEMENTACION.md) — Plan por etapas para llevar el diseño aprobado al código

**Juegos** (`docs/juegos/`)
- [docs/juegos/](./docs/juegos/README.md) — Desarrollo de juegos: contrato `GameModule`, motor, pantalla de entrada, seguridad y checklist de conformidad (un juego no se puede jugar hasta cumplirlo)

**General**
- [CHANGELOG.md](./CHANGELOG.md) — Historial de cambios

## Prototipo histórico (Mil Razones)

El juego original en Python (`mil_razones.py`) se conserva operativo en [`legacy/mil-razones-python/`](./legacy/mil-razones-python/).
