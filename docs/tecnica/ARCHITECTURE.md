# Arquitectura técnica — DelaGames

> **Estado:** Fase 01 (Foundation) · Referencia subordinada a [SPECIFICATION.md](../producto/SPECIFICATION.md).

## 1. Principios de diseño

1. **Repositorio único y plataforma única**: todos los juegos viven como módulos dentro de `src/games/` y se integran mediante un contrato común (`GameModule`). No se crean sitios independientes por juego.
2. **Separación estricta de responsabilidades**:
   - **Shell de plataforma** (`src/app/`, `src/components/`): navegación, tema claro/oscuro, catálogo, perfiles, feedback y administración.
   - **Motor de juegos** (`src/game-engine/`): contratos de módulos, registro (`GameRegistry`), esquemas de configuración y evaluación. No depende de ningún juego concreto.
   - **Motor multijugador** (`src/multiplayer/`): contratos de salas, fases (`espera → cuenta_regresiva → partida → pausa → finalizada/cancelada`), sesiones de invitado, idempotencia y snapshots para reconexión.
   - **Autorización y roles** (`src/auth/`): matriz de permisos basada en privilegio mínimo, validada siempre en servidor y reforzada con RLS en PostgreSQL.
   - **Servicios compartidos** (`src/services/`): integración con Supabase (navegador/servidor), catálogo y futuros servicios (moderación, notificaciones, logros).
3. **Servidor autoritativo**: toda validación de permisos, transiciones de fase, tiempos, respuestas y puntajes se ejecuta en servidor. Las respuestas correctas nunca se envían al cliente antes de la fase de revelación.
4. **Entornos aislados**: desarrollo, pruebas y producción mantienen proyectos/datos, claves y permisos separados.

## 2. Estructura de carpetas

```text
├── src/
│   ├── app/                # Rutas Next.js App Router (mobile-first)
│   ├── components/         # UI compartida de la plataforma (header, tema, cards, estados)
│   ├── game-engine/        # Contratos comunes, registro de juegos y utilidades del motor
│   ├── games/              # Módulos independientes (trivia, codigo-biblico, verdadero-falso, ...)
│   ├── multiplayer/        # Contrato de salas, estados, equipos y reconexión
│   ├── auth/               # Roles, permisos (RBAC) y helpers de sesión
│   ├── admin/              # Configuración y guardas del panel administrativo
│   ├── services/           # Clientes Supabase (client/server) y acceso a datos
│   ├── hooks/              # Hooks de cliente (tema, estado de red, etc.)
│   ├── types/              # Tipos compartidos de dominio
│   └── utils/              # Helpers puros
├── public/                 # Recursos estáticos (branding, imágenes, audio, íconos, juegos)
├── supabase/
│   ├── migrations/         # Migraciones SQL reproducibles con RLS
│   ├── functions/          # Edge Functions (cuando se incorporen)
│   └── seed/               # Datos de prueba exclusivos para desarrollo
├── tests/                  # Pruebas automatizadas (Vitest)
├── docs/                   # Guías operativas (ej. conexión con Supabase)
└── legacy/                 # Prototipo histórico en Python (Mil Razones)
```

## 3. Estrategia de datos y modo desarrollo local

- **Producción / staging**: PostgreSQL gestionado en Supabase con Row Level Security (RLS) activado en todas las tablas.
- **Desarrollo sin credenciales**: si `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` no están configuradas en `.env.local`, la plataforma arranca en modo local usando el registro de módulos y **datos de prueba claramente etiquetados** (`DEMO`), sin simular multijugador falso ni exponer secretos.
- **Estado en vivo (salas y partidas)**: se guarda a través de un almacén con control de versión (`src/storage/`). Con `SUPABASE_SERVICE_ROLE_KEY` usa la tabla `live_state` (migración 0002): sobrevive a reinicios y funciona con varias instancias. Sin ella usa memoria del servidor (solo desarrollo o una instancia). Las escrituras son optimistas (compare-and-set por versión, con reintento), de modo que dos jugadores que responden a la vez en instancias distintas no se pisan.
- **Límites de uso** (`createRateLimiter`): siguen siendo por instancia y en memoria; con varias instancias el tope real se multiplica. Pendiente moverlos al mismo almacén.
- **Conexión remota**: ver [SUPABASE_SETUP.md](./SUPABASE_SETUP.md).

## 4. Decisiones técnicas registradas (Fase 01)

| Fecha | Decisión | Motivo |
| --- | --- | --- |
| 2026-12-15 | Next.js App Router + TypeScript estricto + Tailwind CSS v4 | Alineado con §8.1 de la especificación, mobile-first y despliegue directo en Vercel. |
| 2026-12-15 | Vitest para pruebas unitarias de contratos y permisos | Ejecución rápida en Node con alias `@/*` y soporte nativo de TypeScript. |
| 2026-12-15 | `@supabase/ssr` + `@supabase/supabase-js` | Manejo seguro de sesiones por cookies en Server Components y Route Handlers. |
| 2026-12-15 | Prototipo Python archivado en `legacy/mil-razones-python/` | Preserva el historial operativo del prototipo sin mezclar runtimes en la raíz. |
