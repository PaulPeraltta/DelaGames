import { NextResponse } from 'next/server';
import { createRateLimiter, validateFeedbackInput } from '@/services/feedback';
import { isSupabaseConfigured } from '@/services/supabase/config';
import { getSupabaseServerClient } from '@/services/supabase/server';

const feedbackLimiter = createRateLimiter({
  maxRequests: 5,
  windowMs: 10 * 60 * 1000, // 5 envíos cada 10 minutos por IP
});

function getClientKey(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) {
    const first = fwd.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'local';
}

export async function POST(request: Request) {
  const limit = feedbackLimiter.check(getClientKey(request));
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Enviaste demasiados mensajes seguidos. Esperá ${limit.retryAfterSeconds} s e intentá de nuevo.`,
      },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Formato JSON inválido.' }, { status: 400 });
  }

  const parsed = validateFeedbackInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error ?? 'Datos inválidos.' }, { status: 400 });
  }

  // Bot detectado por honeypot: respondemos ok silenciosamente sin guardar.
  if (parsed.isSpam || !parsed.data) {
    return NextResponse.json({ ok: true });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        ok: true,
        mode: 'local_preview',
        message:
          'Feedback validado en servidor (modo local sin Supabase). Al conectar `.env.local` se guardará automáticamente en `public.feedback`.',
      },
      { status: 202 },
    );
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Servicio de base de datos no disponible.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from('feedback').insert({
    user_id: user?.id ?? null,
    sender_nickname: parsed.data.nickname || null,
    congregation_name: parsed.data.congregation || null,
    category: parsed.data.category,
    message: parsed.data.message,
  });

  if (error) {
    return NextResponse.json({ error: 'No se pudo registrar tu mensaje. Probá más tarde.' }, { status: 500 });
  }

  return NextResponse.json(
    {
      ok: true,
      mode: 'persisted',
      message: '¡Gracias! Recibimos tu mensaje y el equipo lo va a revisar.',
    },
    { status: 201 },
  );
}
