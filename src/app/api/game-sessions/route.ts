import { NextResponse } from 'next/server';
import { getEngineAdapter } from '@/game-engine/adapters';
import { getLaunchBlock } from '@/game-engine/launch-gate';
import {
  GameEngineError,
  createEngineSession,
  getEngineSnapshot,
} from '@/game-engine/runtime';
import { SessionCapacityError, createSessionId, saveEngineSession } from '@/game-engine/session-store';
import { createRateLimiter } from '@/services/feedback';
import { getClientKey } from '@/utils/client-key';

const createSessionLimiter = createRateLimiter({
  maxRequests: 30,
  windowMs: 10 * 60 * 1000, // 30 partidas individuales cada 10 minutos por IP
});

export async function POST(request: Request) {
  const limit = createSessionLimiter.check(getClientKey(request));
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Iniciaste muchas partidas seguidas. Esperá ${limit.retryAfterSeconds} s.` },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }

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
  const gameId = typeof input.gameId === 'string' ? input.gameId.trim() : '';
  const adapter = getEngineAdapter(gameId);

  if (!adapter) {
    return NextResponse.json(
      { error: `El juego '${gameId || 'desconocido'}' todavía no tiene motor jugable activo.` },
      { status: 404 },
    );
  }

  const block = getLaunchBlock(gameId);
  if (block) {
    return NextResponse.json({ error: block.message }, { status: block.status });
  }

  const rawConfig =
    input.config && typeof input.config === 'object'
      ? (input.config as Record<string, unknown>)
      : {};

  try {
    const nowMs = Date.now();
    const sessionId = createSessionId();
    const session = createEngineSession(adapter, { sessionId, rawConfig }, nowMs);
    const token = await saveEngineSession(session);
    const snapshot = getEngineSnapshot(session, adapter, nowMs);

    return NextResponse.json({ sessionId, token, snapshot }, { status: 201 });
  } catch (err) {
    if (err instanceof SessionCapacityError) {
      return NextResponse.json(
        { error: err.message },
        { status: 503, headers: { 'Retry-After': '60' } },
      );
    }
    if (err instanceof GameEngineError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: 'No se pudo iniciar la sesión de juego.' }, { status: 500 });
  }
}
