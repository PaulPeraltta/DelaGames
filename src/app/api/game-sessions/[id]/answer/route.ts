import { NextResponse } from 'next/server';
import { getEngineAdapter } from '@/game-engine/adapters';
import { GameEngineError, submitEngineAnswer } from '@/game-engine/runtime';
import { mutateEngineSession } from '@/game-engine/session-store';
import { StateConflictError } from '@/storage/mutate';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const token = request.headers.get('x-session-token');

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo JSON inválido.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const roundId = typeof input.roundId === 'string' ? input.roundId : '';
  const submissionId = typeof input.submissionId === 'string' ? input.submissionId : '';

  try {
    const out = await mutateEngineSession(id, token, (session) => {
      const adapter = getEngineAdapter(session.gameId);
      if (!adapter) throw new GameEngineError('Adaptador no disponible.', 500);
      return submitEngineAnswer(session, adapter, { roundId, submissionId, payload: input.payload }, Date.now());
    });
    if (!out) {
      return NextResponse.json({ error: 'Sesión no encontrada o expirada.' }, { status: 404 });
    }
    return NextResponse.json(out.result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    if (err instanceof GameEngineError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    if (err instanceof StateConflictError) {
      return NextResponse.json({ error: err.message }, { status: 503, headers: { 'Retry-After': '1' } });
    }
    return NextResponse.json({ error: 'Error al procesar respuesta.' }, { status: 500 });
  }
}
