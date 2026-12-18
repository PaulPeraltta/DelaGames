# Guía de conexión con Supabase (para hacer al llegar a casa)

Esta guía resume los pasos exactos para conectar **DelaGames** con tu proyecto ya creado en Supabase sin romper seguridad ni mezclar entornos.

## 1. Crear `.env.local`

En la raíz del repositorio, copiá `.env.example` a `.env.local` (este archivo está ignorado por Git):

```bash
cp .env.example .env.local
```

Completá desde **Supabase Dashboard → Project Settings → API**:

```env
NEXT_PUBLIC_APP_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000

NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_public_key

# Solo servidor (NUNCA en cliente). Necesaria para guardar salas y partidas en vivo
# en Supabase (migración 0002). Sin ella, las salas viven en memoria del servidor.
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key
```

> **Importante:** nunca pegues `SUPABASE_SERVICE_ROLE_KEY` en variables `NEXT_PUBLIC_*` ni la subas a GitHub.

## 2. Ejecutar la migración inicial (esquema + RLS)

Podés aplicarla de cualquiera de estas dos formas:

- **Opción A (SQL Editor en Supabase Dashboard):**
  1. Abrí **SQL Editor → New query**.
  2. Pegá el contenido completo de `supabase/migrations/0001_foundation.sql` y ejecutalo.
  2. bis. Repetí lo mismo con `supabase/migrations/0002_live_state.sql` (tabla del estado en vivo de salas y partidas).
  3. *(Solo en entorno de desarrollo, nunca en producción)*: si querés cargar categorías y juegos de ejemplo en BD, ejecutá `supabase/seed/dev_seed.sql`.

- **Opción B (Supabase CLI):**
  ```bash
  supabase link --project-ref TU_PROJECT_REF
  supabase db push
  ```

## 3. Configurar autenticación (Fase 02)

En **Supabase Dashboard → Authentication → Providers**:
1. Confirmar que **Email** esté habilitado.
2. Configurar **Google** (cuando tengas el Client ID / Secret de Google Cloud) y agregar la URL de callback:
   - Local: `http://localhost:3000/auth/callback`
   - Producción: `https://TU-DOMINIO/auth/callback`
3. En **Authentication → URL Configuration**, agregar `http://localhost:3000` en **Site URL** / **Redirect URLs**.

## 4. Asignar el primer `superadministrador`

Luego de iniciar sesión por primera vez con tu cuenta personal:

1. Buscá tu `id` (UUID) en **Authentication → Users**.
2. Ejecutá en el **SQL Editor**:

```sql
insert into public.user_roles (user_id, role, granted_by)
values ('TU-USER-UUID', 'superadministrador', 'TU-USER-UUID')
on conflict do nothing;
```

## 5. Verificar la conexión local

Reiniciá el servidor local (`npm run dev`):
- El indicador de estado en `/admin` y en el pie de página de desarrollo pasará de **"Modo local sin Supabase"** a **"Supabase configurado"**.
- Si necesitás separar pruebas y producción más adelante, creá un segundo proyecto en Supabase para `staging`/`production` y cargá las variables correspondientes en **Vercel → Settings → Environment Variables**.
