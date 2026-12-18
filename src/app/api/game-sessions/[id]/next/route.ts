import { NextResponse } from 'next/server';
import { getEngineAdapter } from '@/game-engine/adapters';
import { GameEngineError, advanceEngineRound } from '@/game-engine/runtime';
import { mutateEngineSession } from '@/game-engine/session-store';
import { StateConflictError } from '@/storage/mutate';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const token = request.headers.get('x-session-token');

  try {
    const out = await mutateEngineSession(id, token, (session) => {
      const adapter = getEngineAdapter(session.gameId);
      if (!adapter) throw new GameEngineError('Adaptador no disponible.', 500);
      return advanceEngineRound(session, adapter, Date.now());
    });
    if (!out) {
      return NextResponse.json({ error: 'Sesión no encontrada o expirada.' }, { status: 404 });
    }
    return NextResponse.json({ snapshot: out.result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    if (err instanceof GameEngineError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    if (err instanceof StateConflictError) {
      return NextResponse.json({ error: err.message }, { status: 503, headers: { 'Retry-After': '1' } });
    }
    return NextResponse.json({ error: 'No se pudo avanzar de ronda.' }, { status: 500 });
  }
}
