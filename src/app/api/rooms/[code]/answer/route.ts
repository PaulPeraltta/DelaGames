import { NextResponse } from 'next/server';
import { getEngineAdapter } from '@/game-engine/adapters';
import {
  RoomError,
  getLiveRoomSnapshot,
  submitLiveRoomAnswer,
} from '@/multiplayer/room-engine';
import { findParticipantByToken, getLiveRoomByCode } from '@/multiplayer/room-store';

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { code } = await context.params;
  const room = getLiveRoomByCode(code);
  if (!room) {
    return NextResponse.json({ error: 'Sala no encontrada.' }, { status: 404 });
  }

  const playerToken = request.headers.get('x-player-token');
  const participantId = findParticipantByToken(room, playerToken);
  if (!participantId) {
    return NextResponse.json({ error: 'Sesión de jugador inválida.' }, { status: 403 });
  }

  const adapter = getEngineAdapter(room.gameId);
  if (!adapter) {
    return NextResponse.json({ error: 'Adaptador no disponible.' }, { status: 500 });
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
  const roundId = typeof input.roundId === 'string' ? input.roundId : '';
  const submissionId = typeof input.submissionId === 'string' ? input.submissionId : '';
  if (!roundId || !submissionId) {
    return NextResponse.json({ error: 'Faltan roundId o submissionId.' }, { status: 400 });
  }

  try {
    const nowMs = Date.now();
    const out = submitLiveRoomAnswer(
      room,
      adapter,
      { participantId, roundId, submissionId, payload: input.payload },
      nowMs,
    );
    const snapshot = getLiveRoomSnapshot(
      room,
      adapter,
      { role: 'player', participantId },
      nowMs,
    );
    return NextResponse.json(
      { ok: true, idempotentReplay: out.idempotentReplay, snapshot },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    if (err instanceof RoomError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: 'No se pudo procesar tu respuesta.' }, { status: 500 });
  }
}
