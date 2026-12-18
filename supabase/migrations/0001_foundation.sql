-- =============================================================================
-- DelaGames — Migración 0001: Esquema base (Fase 01 — Foundation)
-- Referencia: docs/producto/SPECIFICATION.md (§2.2, §2.3, §4.5, §5, §8.4, §8.6)
-- Principios: RLS activado por defecto en todas las tablas, privilegio mínimo,
-- privacidad por defecto y trazabilidad administrativa.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Tipos enumerados de dominio
-- -----------------------------------------------------------------------------
do $$ begin
  create type public.app_role as enum (
    'superadministrador',
    'administrador',
    'editor',
    'disenador',
    'moderador',
    'evaluador',
    'organizador_oficial',
    'anfitrion',
    'jugador'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.game_status as enum (
    'borrador',
    'pruebas',
    'publicado',
    'mantenimiento'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.bank_visibility as enum (
    'oficial',
    'comunidad',
    'personal',
    'temporal'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.moderation_status as enum (
    'borrador',
    'pendiente',
    'observada',
    'en_revision',
    'requiere_correccion',
    'aprobada',
    'rechazada',
    'publicada',
    'archivada'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.room_state as enum (
    'espera',
    'cuenta_regresiva',
    'partida',
    'pausa',
    'finalizada',
    'cancelada'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.room_visibility as enum (
    'privada',
    'publica',
    'protegida'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.feedback_category as enum (
    'sugerencia',
    'nuevo_juego',
    'error_tecnico',
    'error_biblico',
    'contenido_inapropiado',
    'agradecimiento'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.feedback_status as enum (
    'pendiente',
    'en_revision',
    'resuelto',
    'descartado'
  );
exception when duplicate_object then null; end $$;

-- -----------------------------------------------------------------------------
-- 2. Utilidades de timestamps
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. Congregaciones (identificación voluntaria, no multi-tenant)
-- -----------------------------------------------------------------------------
create table if not exists public.congregations (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 2 and 120),
  country text,
  region text,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 4. Perfiles de usuarios (minimización de datos y privacidad por defecto)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(trim(nickname)) between 2 and 25),
  avatar_key text,
  congregation_id uuid references public.congregations (id) on delete set null,
  congregation_public boolean not null default false,
  country text,
  region text,
  ranking_opt_in boolean not null default false,
  preferred_theme text not null default 'system' check (preferred_theme in ('system', 'light', 'dark')),
  reduced_motion boolean not null default false,
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Roles y permisos (asignables y revocables)
-- -----------------------------------------------------------------------------
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (user_id, role)
);

create index if not exists idx_user_roles_active
  on public.user_roles (user_id, role)
  where revoked_at is null;

create or replace function public.has_role(target_user uuid, allowed_roles public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = target_user
      and ur.role = any(allowed_roles)
      and ur.revoked_at is null
  );
$$;

-- -----------------------------------------------------------------------------
-- 6. Catálogo de juegos y categorías
-- -----------------------------------------------------------------------------
create table if not exists public.games (
  id text primary key,
  slug text not null unique,
  name text not null,
  short_description text not null,
  description text not null,
  engine text not null,
  status public.game_status not null default 'borrador',
  version text not null default '0.1.0',
  categories text[] not null default '{}',
  age_groups text[] not null default '{}',
  modalities text[] not null default '{}',
  difficulty text not null,
  min_players integer not null check (min_players >= 1),
  max_players integer not null check (max_players >= min_players),
  estimated_minutes integer not null check (estimated_minutes > 0),
  is_featured boolean not null default false,
  is_sample_data boolean not null default false,
  cover_url text,
  config_schema jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_games_updated_at on public.games;
create trigger trg_games_updated_at
  before update on public.games
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. Bancos y preguntas (base para gestión editorial y moderación)
-- -----------------------------------------------------------------------------
create table if not exists public.question_banks (
  id uuid primary key default gen_random_uuid(),
  game_id text not null references public.games (id) on delete cascade,
  title text not null,
  visibility public.bank_visibility not null default 'personal',
  owner_id uuid references auth.users (id) on delete set null,
  language text not null default 'es',
  bible_version text,
  version integer not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  bank_id uuid not null references public.question_banks (id) on delete cascade,
  prompt text not null,
  payload jsonb not null default '{}'::jsonb,
  answer_data jsonb not null default '{}'::jsonb,
  bible_reference text,
  explanation text,
  difficulty text not null default 'intermedia',
  moderation_status public.moderation_status not null default 'borrador',
  author_id uuid references auth.users (id) on delete set null,
  reviewer_id uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_questions_bank_status
  on public.questions (bank_id, moderation_status);

-- -----------------------------------------------------------------------------
-- 8. Motor de salas y partidas (estructura inicial)
-- -----------------------------------------------------------------------------
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (char_length(code) between 4 and 12),
  game_id text not null references public.games (id),
  game_version text not null,
  host_user_id uuid references auth.users (id) on delete set null,
  host_guest_token_hash text,
  visibility public.room_visibility not null default 'privada',
  state public.room_state not null default 'espera',
  max_players integer not null default 100 check (max_players between 1 and 300),
  frozen_config jsonb not null default '{}'::jsonb,
  expires_at timestamptz not null default (now() + interval '6 hours'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_rooms_state_expires
  on public.rooms (state, expires_at);

-- -----------------------------------------------------------------------------
-- 9. Feedback (invitados y usuarios registrados)
-- -----------------------------------------------------------------------------
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  sender_nickname text check (sender_nickname is null or char_length(trim(sender_nickname)) <= 40),
  congregation_name text check (congregation_name is null or char_length(trim(congregation_name)) <= 120),
  category public.feedback_category not null,
  message text not null check (char_length(trim(message)) between 5 and 2000),
  status public.feedback_status not null default 'pendiente',
  resolved_by uuid references auth.users (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 10. Auditoría administrativa
-- -----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at
  on public.audit_logs (created_at desc);

-- =============================================================================
-- 11. Políticas Row Level Security (RLS)
-- =============================================================================
alter table public.congregations enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.games enable row level security;
alter table public.question_banks enable row level security;
alter table public.questions enable row level security;
alter table public.rooms enable row level security;
alter table public.feedback enable row level security;
alter table public.audit_logs enable row level security;

-- Perfiles: cada usuario solo ve y edita su propio perfil; admins pueden leer
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (
    auth.uid() = id
    or public.has_role(auth.uid(), array['superadministrador','administrador','moderador']::public.app_role[])
  );

create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and is_suspended = false);

-- Roles: cada usuario ve sus propios roles; solo superadministrador gestiona
create policy "user_roles_select_own_or_superadmin" on public.user_roles
  for select using (
    auth.uid() = user_id
    or public.has_role(auth.uid(), array['superadministrador','administrador']::public.app_role[])
  );

create policy "user_roles_manage_superadmin" on public.user_roles
  for all using (
    public.has_role(auth.uid(), array['superadministrador']::public.app_role[])
  )
  with check (
    public.has_role(auth.uid(), array['superadministrador']::public.app_role[])
  );

-- Juegos: públicos si están publicados; roles editoriales/evaluadores ven borradores
create policy "games_select_published_or_staff" on public.games
  for select using (
    status = 'publicado'
    or public.has_role(auth.uid(), array['superadministrador','administrador','editor','disenador','evaluador','moderador']::public.app_role[])
  );

create policy "games_manage_admins" on public.games
  for all using (
    public.has_role(auth.uid(), array['superadministrador','administrador']::public.app_role[])
  )
  with check (
    public.has_role(auth.uid(), array['superadministrador','administrador']::public.app_role[])
  );

-- Bancos de preguntas: nunca exponer bancos privados ajenos
create policy "banks_select_visible" on public.question_banks
  for select using (
    visibility in ('oficial', 'comunidad')
    or owner_id = auth.uid()
    or public.has_role(auth.uid(), array['superadministrador','administrador','editor','moderador']::public.app_role[])
  );

-- Preguntas: el cliente NO lee answer_data directamente en partidas activas;
-- solo editores/moderadores/dueños del banco acceden por tabla en Fase 01.
create policy "questions_staff_or_owner" on public.questions
  for select using (
    author_id = auth.uid()
    or public.has_role(auth.uid(), array['superadministrador','administrador','editor','moderador','evaluador']::public.app_role[])
  );

-- Salas: públicas visibles, o propias del anfitrión/admin (código validado en servidor)
create policy "rooms_select_public_or_host" on public.rooms
  for select using (
    visibility = 'publica'
    or host_user_id = auth.uid()
    or public.has_role(auth.uid(), array['superadministrador','administrador','moderador']::public.app_role[])
  );

-- Feedback: cualquiera puede enviar; solo moderación/administración lee y resuelve
create policy "feedback_insert_any" on public.feedback
  for insert with check (true);

create policy "feedback_staff_manage" on public.feedback
  for select using (
    user_id = auth.uid()
    or public.has_role(auth.uid(), array['superadministrador','administrador','moderador']::public.app_role[])
  );

create policy "feedback_staff_update" on public.feedback
  for update using (
    public.has_role(auth.uid(), array['superadministrador','administrador','moderador']::public.app_role[])
  );

-- Auditoría: solo lectura para administradores
create policy "audit_logs_admin_read" on public.audit_logs
  for select using (
    public.has_role(auth.uid(), array['superadministrador','administrador']::public.app_role[])
  );
