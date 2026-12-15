import { NextResponse } from 'next/server';
import { validateProfileInput } from '@/auth/profile-validation';
import { getServerSession } from '@/auth/session';
import { getSupabaseServerClient } from '@/services/supabase/server';

export async function GET() {
  const session = await getServerSession();
  if (!session.supabaseReady) {
    return NextResponse.json(
      { error: 'Supabase no configurado en este entorno.', supabaseReady: false },
      { status: 503 },
    );
  }
  if (!session.authenticated) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  }
  return NextResponse.json({
    email: session.email,
    roles: session.roles,
    profile: session.profile,
  });
}

export async function PUT(request: Request) {
  const session = await getServerSession();
  if (!session.supabaseReady) {
    return NextResponse.json(
      { error: 'Supabase no configurado en este entorno.', supabaseReady: false },
      { status: 503 },
    );
  }
  if (!session.authenticated || !session.userId) {
    return NextResponse.json({ error: 'Debés iniciar sesión para guardar tu perfil.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo JSON inválido.' }, { status: 400 });
  }

  const parsed = validateProfileInput(body);
  if (!parsed.ok || !parsed.data) {
    return NextResponse.json({ error: parsed.error ?? 'Datos de perfil inválidos.' }, { status: 400 });
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Cliente Supabase no disponible.' }, { status: 503 });
  }

  const data = parsed.data;
  let congregationId: string | null = null;

  if (data.congregationName) {
    const { data: existing } = await supabase
      .from('congregations')
      .select('id')
      .eq('name', data.congregationName)
      .maybeSingle();

    if (existing?.id) {
      congregationId = existing.id;
    }
  }

  const { error } = await supabase.from('profiles').upsert(
    {
      id: session.userId,
      nickname: data.nickname,
      avatar_key: data.avatarKey,
      congregation_id: congregationId,
      congregation_public: data.congregationPublic,
      country: data.country || null,
      region: data.region || null,
      ranking_opt_in: data.rankingOptIn,
      preferred_theme: data.preferredTheme,
      reduced_motion: data.reducedMotion,
    },
    { onConflict: 'id' },
  );

  if (error) {
    return NextResponse.json({ error: 'No se pudo guardar el perfil.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, profile: data });
}
