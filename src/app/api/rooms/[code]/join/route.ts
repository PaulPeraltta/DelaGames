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
  getLiveRoomByCode,
} from '@/multiplayer/room-store';
import { createRateLimiter } from '@/services/feedback';

const joinLimiter = createRateLimiter({
  maxRequests: 20,
  windowMs: 60 * 1000, // máximo 20 intentos de ingreso por minuto por IP
});

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'local';
  const limit = joinLimiter.check(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Demasiados intentos. Esperá ${limit.retryAfterSeconds} s.` },
      { status: 429 },
    );
  }

  const { code } = await context.params;
  const room = getLiveRoomByCode(code);
  if (!room) {
    return NextResponse.json(
      { error: 'No existe ninguna sala activa con ese código.' },
      { status: 404 },
    );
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
  try {
    const nowMs = Date.now();
    const participantId = generateId();
    const playerToken = generateSecretToken();
    const participant = joinLiveRoom(
      room,
      {
        participantId,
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

    return NextResponse.json(
      { participantId: participant.participantId, playerToken, snapshot },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    if (err instanceof RoomError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: 'No se pudo ingresar a la sala.' }, { status: 500 });
  }
}
