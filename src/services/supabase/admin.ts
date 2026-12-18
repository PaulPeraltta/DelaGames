import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getPublicSupabaseConfig } from './config';

/**
 * Cliente de Supabase con la clave de servicio (SUPABASE_SERVICE_ROLE_KEY).
 *
 * SOLO SERVIDOR. Se salta RLS, por eso se limita a la tabla `live_state` (salas y partidas
 * en vivo), que no tiene políticas y es inaccesible para usuarios. Nunca importar desde
 * componentes de cliente ni exponer la clave con el prefijo NEXT_PUBLIC_.
 */
let cached: SupabaseClient | null | undefined;

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (cached !== undefined) return cached;
  const cfg = getPublicSupabaseConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  cached =
    cfg && serviceKey
      ? createClient(cfg.url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
      : null;
  return cached;
}
