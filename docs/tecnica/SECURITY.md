# Seguridad y privacidad — DelaGames

> La seguridad y la privacidad se aplican desde **Fase 01 (Foundation)** y no se postergan al final (§8.6 y §9.2 de [SPECIFICATION.md](../producto/SPECIFICATION.md)).

## 1. Modelo de autorización (RBAC + RLS)

- **Principio de privilegio mínimo**: crear una sala convierte a un usuario en `anfitrion` únicamente de *esa* sala; nunca otorga permisos administrativos ni de organizador oficial.
- **Autorización en servidor**: la UI oculta accesos por comodidad, pero cada acción sensible se verifica en servidor (`src/auth/permissions.ts`) y en PostgreSQL mediante políticas **Row Level Security (RLS)** (`supabase/migrations/0001_foundation.sql`).
- **Roles definidos**: `superadministrador`, `administrador`, `editor`, `disenador`, `moderador`, `evaluador`, `organizador_oficial`, `anfitrion`, `jugador`.
- **Revocación**: las asignaciones de rol en `user_roles` admiten revocación (`revoked_at`) con trazabilidad en `audit_logs`.

## 2. Manejo de secretos y variables de entorno

- **Prohibido subir secretos a Git**: `.env`, `.env.local` y `.env.*.local` están excluidos en `.gitignore`.
- **Separación cliente/servidor**:
  - Solo `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` son públicas (protegidas por RLS).
  - `SUPABASE_SERVICE_ROLE_KEY` y `AI_API_KEY` son estrictamente de servidor; nunca deben importarse en componentes marcados con `'use client'`.
  - **Uso permitido de la clave de servicio:** únicamente `src/services/supabase/admin.ts`, para la tabla `public.live_state` (salas y partidas en vivo). Esa tabla guarda respuestas correctas y tokens, por eso tiene RLS activado **sin políticas** y sin permisos para `anon` ni `authenticated`: ningún usuario puede leerla. El resto de la aplicación usa el cliente con sesión del usuario y RLS (`services/supabase/server.ts`).
- **IA auxiliar desactivada por defecto**: `AI_ASSIST_ENABLED=false`. Ninguna IA puede aprobar publicaciones públicas automáticamente.

## 3. Privacidad por defecto y protección de menores

- **Minimización de datos**: no solicitar nombre legal, DNI, teléfono ni domicilio.
- **Congregación privada por defecto**: el campo de iglesia/congregación es opcional y privado salvo consentimiento explícito.
- **Menores**: evitar exposición de datos identificatorios en rankings públicos; preferir avatares prediseñados.
- **Sesiones de invitado**: basadas en identificadores temporales aleatorios y acotados a la sala; el código o QR de sala nunca equivale a identidad administrativa.

## 4. Pendientes obligatorios antes de producción pública

- [ ] Activar MFA administrativo en cuentas con rol privilegiado.
- [ ] Revisar y probar políticas RLS con usuarios reales de cada rol.
- [ ] Definir términos de uso, política de privacidad, retención y eliminación de cuenta.
- [ ] Verificar licencias de traducciones bíblicas (ej. RVR1960) y recursos audiovisuales.
- [ ] Configurar límites de rate limiting y alertas de cuota en Vercel y Supabase.
