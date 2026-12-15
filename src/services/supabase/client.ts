import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getPublicSupabaseConfig } from './config';

let browserClient: SupabaseClient | null = null;

/**
 * Cliente Supabase para componentes de navegador.
 * Devuelve null si el proyecto aún no está conectado en `.env.local`.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  const cfg = getPublicSupabaseConfig();
  if (!cfg) {
    return null;
  }
  if (!browserClient) {
    browserClient = createBrowserClient(cfg.url, cfg.anonKey);
  }
  return browserClient;
}
