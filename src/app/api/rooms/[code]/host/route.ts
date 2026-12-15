import { NextResponse } from 'next/server';
import { getEngineAdapter } from '@/game-engine/adapters';
import {
  RoomError,
  applyHostAction,
  getLiveRoomSnapshot,
  type HostAction,
} from '@/multiplayer/room-engine';
import { getLiveRoomByCode, safeCompareToken } from '@/multiplayer/room-store';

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
  const room = getLiveRoomByCode(code);
  if (!room) {
    return NextResponse.json({ error: 'Sala no encontrada.' }, { status: 404 });
  }

  const hostToken = request.headers.get('x-host-token');
  if (!safeCompareToken(room.hostToken, hostToken)) {
    return NextResponse.json(
      { error: 'No tenés autorización de anfitrión para esta sala.' },
      { status: 403 },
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
    applyHostAction(room, adapter, command, nowMs);
    const snapshot = getLiveRoomSnapshot(room, adapter, { role: 'host' }, nowMs);
    return NextResponse.json({ ok: true, snapshot }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    if (err instanceof RoomError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: 'No se pudo ejecutar la acción.' }, { status: 500 });
  }
}
