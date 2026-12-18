import { NextResponse } from 'next/server';
import { getEngineAdapter } from '@/game-engine/adapters';
import {
  RoomError,
  getLiveRoomSnapshot,
  submitLiveRoomAnswer,
} from '@/multiplayer/room-engine';
import { roomErrorResponse } from '@/multiplayer/http';
import { findParticipantByToken, mutateRoom } from '@/multiplayer/room-store';

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { code } = await context.params;
  const playerToken = request.headers.get('x-player-token');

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
    const out = await mutateRoom(code, (room) => {
      const participantId = findParticipantByToken(room, playerToken);
      if (!participantId) throw new RoomError('Sesión de jugador inválida.', 403);
      const adapter = getEngineAdapter(room.gameId);
      if (!adapter) throw new RoomError('Adaptador no disponible.', 500);
      const submitted = submitLiveRoomAnswer(
        room,
        adapter,
        { participantId, roundId, submissionId, payload: input.payload },
        nowMs,
      );
      const snapshot = getLiveRoomSnapshot(room, adapter, { role: 'player', participantId }, nowMs);
      return { idempotentReplay: submitted.idempotentReplay, snapshot };
    });
    if (!out) {
      return NextResponse.json({ error: 'Sala no encontrada.' }, { status: 404 });
    }
    return NextResponse.json(
      { ok: true, idempotentReplay: out.result.idempotentReplay, snapshot: out.result.snapshot },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return roomErrorResponse(err, 'No se pudo procesar tu respuesta.');
  }
}
