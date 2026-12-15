import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { getPublicSupabaseConfig } from './config';

/**
 * Cliente Supabase para Server Components y Route Handlers.
 * Respeta sesiones por cookies y RLS; nunca usa `SUPABASE_SERVICE_ROLE_KEY`.
 */
export async function getSupabaseServerClient(): Promise<SupabaseClient | null> {
  const cfg = getPublicSupabaseConfig();
  if (!cfg) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(cfg.url, cfg.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // En Server Components de solo lectura, Next.js ignora mutaciones de cookie.
        }
      },
    },
  });
}
