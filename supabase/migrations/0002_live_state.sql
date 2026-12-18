-- =============================================================================
-- DelaGames — Migración 0002: Estado en vivo de salas y partidas
-- Reemplaza el almacenamiento en memoria del servidor (se perdía al reiniciar y no
-- funcionaba con varias instancias). Ver docs/tecnica/ARCHITECTURE.md §3.
--
-- Seguridad: la tabla guarda las respuestas correctas de las rondas en curso y los
-- tokens secretos de anfitriones y jugadores. Por eso tiene RLS activado SIN políticas
-- y se le quitan los permisos a anon y authenticated: solo el servidor la usa, con la
-- clave de servicio (SUPABASE_SERVICE_ROLE_KEY), que se salta RLS.
-- =============================================================================

create table if not exists public.live_state (
  namespace  text        not null check (namespace in ('room', 'session')),
  key        text        not null,
  value      jsonb       not null,
  version    integer     not null default 1,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (namespace, key)
);

create index if not exists live_state_expires_at_idx on public.live_state (expires_at);

alter table public.live_state enable row level security;

-- Sin políticas: ningún usuario (anon ni authenticated) puede leer ni escribir.
revoke all on table public.live_state from anon, authenticated;

comment on table public.live_state is
  'Estado en vivo de salas y partidas. Solo accesible con la clave de servicio. Contiene respuestas correctas y tokens: nunca exponer.';

-- Limpieza opcional de registros vencidos (requiere la extensión pg_cron):
--   select cron.schedule('limpiar-live-state', '*/10 * * * *',
--     $$delete from public.live_state where expires_at < now()$$);
-- La aplicación ya borra los vencidos al crear salas y partidas, así que es opcional.
