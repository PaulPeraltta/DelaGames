import { NextResponse } from 'next/server';
import { getEngineAdapter } from '@/game-engine/adapters';
import { getLiveRoomSnapshot } from '@/multiplayer/room-engine';
import {
  findParticipantByToken,
  getLiveRoomByCode,
  safeCompareToken,
} from '@/multiplayer/room-store';

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const { code } = await context.params;
  const room = getLiveRoomByCode(code);
  if (!room) {
    return NextResponse.json({ error: 'Sala no encontrada o expirada.' }, { status: 404 });
  }

  const adapter = getEngineAdapter(room.gameId);
  if (!adapter) {
    return NextResponse.json({ error: 'Adaptador no disponible.' }, { status: 500 });
  }

  const hostToken = request.headers.get('x-host-token');
  const playerToken = request.headers.get('x-player-token');

  if (safeCompareToken(room.hostToken, hostToken)) {
    const snapshot = getLiveRoomSnapshot(room, adapter, { role: 'host' }, Date.now());
    return NextResponse.json({ snapshot }, { headers: { 'Cache-Control': 'no-store' } });
  }

  const participantId = findParticipantByToken(room, playerToken);
  if (participantId) {
    const snapshot = getLiveRoomSnapshot(
      room,
      adapter,
      { role: 'player', participantId },
      Date.now(),
    );
    return NextResponse.json({ snapshot }, { headers: { 'Cache-Control': 'no-store' } });
  }

  const snapshot = getLiveRoomSnapshot(room, adapter, { role: 'spectator' }, Date.now());
  return NextResponse.json({ snapshot }, { headers: { 'Cache-Control': 'no-store' } });
}
