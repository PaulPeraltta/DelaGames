import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseServerClient } from '@/services/supabase/server';

function getSafeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/perfil';
  }
  return raw;
}

/**
 * Callback OAuth (Google) y confirmación de correo de Supabase Auth.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const nextPath = getSafeNextPath(url.searchParams.get('next'));

  if (!code) {
    return NextResponse.redirect(new URL('/acceder?error=codigo_faltante', url.origin));
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(new URL('/acceder?error=supabase_no_configurado', url.origin));
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL('/acceder?error=auth_fallida', url.origin));
  }

  return NextResponse.redirect(new URL(nextPath, url.origin));
}
