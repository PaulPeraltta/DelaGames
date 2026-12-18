import { NextResponse } from 'next/server';
import { getEngineAdapter } from '@/game-engine/adapters';
import {
  RoomError,
  getLiveRoomSnapshot,
  joinLiveRoom,
} from '@/multiplayer/room-engine';
import {
  generateId,
  generateSecretToken,
  mutateRoom,
} from '@/multiplayer/room-store';
import { roomErrorResponse } from '@/multiplayer/http';
import { createRateLimiter } from '@/services/feedback';
import { getClientKey } from '@/utils/client-key';

const joinLimiter = createRateLimiter({
  maxRequests: 20,
  windowMs: 60 * 1000, // máximo 20 intentos de ingreso por minuto por IP
});

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const limit = joinLimiter.check(getClientKey(request));
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Demasiados intentos. Esperá ${limit.retryAfterSeconds} s.` },
      { status: 429 },
    );
  }

  const { code } = await context.params;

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
  try {
    const nowMs = Date.now();
    const playerToken = generateSecretToken();
    const out = await mutateRoom(code, (room) => {
      const adapter = getEngineAdapter(room.gameId);
      if (!adapter) throw new RoomError('Adaptador no disponible.', 500);
      const participant = joinLiveRoom(
        room,
        {
          participantId: generateId(),
          playerToken,
          nickname: typeof input.nickname === 'string' ? input.nickname : '',
          avatarKey: typeof input.avatarKey === 'string' ? input.avatarKey : undefined,
          teamId: typeof input.teamId === 'string' ? input.teamId : undefined,
        },
        nowMs,
      );
      const snapshot = getLiveRoomSnapshot(
        room,
        adapter,
        { role: 'player', participantId: participant.participantId },
        nowMs,
      );
      return { participantId: participant.participantId, snapshot };
    });
    if (!out) {
      return NextResponse.json(
        { error: 'No existe ninguna sala activa con ese código.' },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { participantId: out.result.participantId, playerToken, snapshot: out.result.snapshot },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return roomErrorResponse(err, 'No se pudo ingresar a la sala.');
  }
}
