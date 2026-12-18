import { NextResponse } from 'next/server';
import { getEngineAdapter } from '@/game-engine/adapters';
import { roomErrorResponse } from '@/multiplayer/http';
import { RoomError, getLiveRoomSnapshot } from '@/multiplayer/room-engine';
import {
  findParticipantByToken,
  mutateRoom,
  safeCompareToken,
} from '@/multiplayer/room-store';

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const { code } = await context.params;
  const hostToken = request.headers.get('x-host-token');
  const playerToken = request.headers.get('x-player-token');

  try {
    const nowMs = Date.now();
    const out = await mutateRoom(code, (room) => {
      const adapter = getEngineAdapter(room.gameId);
      if (!adapter) throw new RoomError('Adaptador no disponible.', 500);
      if (safeCompareToken(room.hostToken, hostToken)) {
        return getLiveRoomSnapshot(room, adapter, { role: 'host' }, nowMs);
      }
      const participantId = findParticipantByToken(room, playerToken);
      if (participantId) {
        return getLiveRoomSnapshot(room, adapter, { role: 'player', participantId }, nowMs);
      }
      return getLiveRoomSnapshot(room, adapter, { role: 'spectator' }, nowMs);
    });
    if (!out) {
      return NextResponse.json({ error: 'Sala no encontrada o expirada.' }, { status: 404 });
    }
    return NextResponse.json({ snapshot: out.result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return roomErrorResponse(err, 'No se pudo leer la sala.');
  }
}
