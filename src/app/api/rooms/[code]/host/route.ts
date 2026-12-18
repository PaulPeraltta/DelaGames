import { NextResponse } from 'next/server';
import { getEngineAdapter } from '@/game-engine/adapters';
import {
  RoomError,
  applyHostAction,
  getLiveRoomSnapshot,
  type HostAction,
} from '@/multiplayer/room-engine';
import { roomErrorResponse } from '@/multiplayer/http';
import { mutateRoom, safeCompareToken } from '@/multiplayer/room-store';

const SIMPLE_ACTIONS = new Set([
  'start',
  'pause',
  'resume',
  'reveal',
  'next',
  'reset',
  'clear',
  'lock',
  'unlock',
  'cancel',
]);

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { code } = await context.params;
  const hostToken = request.headers.get('x-host-token');

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo JSON inválido.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Acción inválida.' }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const action = typeof input.action === 'string' ? input.action : '';

  let command: HostAction;
  if (action === 'kick') {
    const participantId = typeof input.participantId === 'string' ? input.participantId : '';
    if (!participantId) {
      return NextResponse.json({ error: 'Falta participantId para expulsar.' }, { status: 400 });
    }
    command = { action: 'kick', participantId };
  } else if (SIMPLE_ACTIONS.has(action)) {
    command = { action } as HostAction;
  } else {
    return NextResponse.json({ error: 'Acción de anfitrión desconocida.' }, { status: 400 });
  }

  try {
    const nowMs = Date.now();
    const out = await mutateRoom(code, (room) => {
      if (!safeCompareToken(room.hostToken, hostToken)) {
        throw new RoomError('No tenés autorización de anfitrión para esta sala.', 403);
      }
      const adapter = getEngineAdapter(room.gameId);
      if (!adapter) throw new RoomError('Adaptador no disponible.', 500);
      applyHostAction(room, adapter, command, nowMs);
      return getLiveRoomSnapshot(room, adapter, { role: 'host' }, nowMs);
    });
    if (!out) {
      return NextResponse.json({ error: 'Sala no encontrada.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, snapshot: out.result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return roomErrorResponse(err, 'No se pudo ejecutar la acción.');
  }
}
