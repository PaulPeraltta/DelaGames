import { NextResponse } from 'next/server';
import { getEngineAdapter } from '@/game-engine/adapters';
import { GameEngineError, advanceEngineRound } from '@/game-engine/runtime';
import { loadEngineSession } from '@/game-engine/session-store';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const token = request.headers.get('x-session-token');
  const session = loadEngineSession(id, token);

  if (!session) {
    return NextResponse.json({ error: 'Sesión no encontrada o expirada.' }, { status: 404 });
  }

  const adapter = getEngineAdapter(session.gameId);
  if (!adapter) {
    return NextResponse.json({ error: 'Adaptador no disponible.' }, { status: 500 });
  }

  try {
    const snapshot = advanceEngineRound(session, adapter, Date.now());
    return NextResponse.json({ snapshot }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    if (err instanceof GameEngineError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: 'No se pudo avanzar de ronda.' }, { status: 500 });
  }
}
