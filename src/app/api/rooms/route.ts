import os from 'node:os';
import { NextResponse } from 'next/server';
import { getEngineAdapter } from '@/game-engine/adapters';
import { getLaunchBlock } from '@/game-engine/launch-gate';
import {
  RoomError,
  createLiveRoom,
  getLiveRoomSnapshot,
} from '@/multiplayer/room-engine';
import {
  generateId,
  generateSecretToken,
  RoomCapacityError,
  generateUniqueRoomCode,
  saveLiveRoom,
} from '@/multiplayer/room-store';
import { createRateLimiter } from '@/services/feedback';
import type { GameModality } from '@/types/domain';
import { getClientKey } from '@/utils/client-key';

const createRoomLimiter = createRateLimiter({
  maxRequests: 10,
  windowMs: 10 * 60 * 1000, // 10 salas cada 10 minutos por IP
});

function detectLanOrigins(port: string): string[] {
  const origins: string[] = [];
  const ifaces = os.networkInterfaces();
  for (const list of Object.values(ifaces)) {
    if (!list) continue;
    for (const addr of list) {
      if (addr.family === 'IPv4' && !addr.internal && !addr.address.startsWith('169.254.')) {
        const origin = `http://${addr.address}${port ? `:${port}` : ''}`;
        if (!origins.includes(origin)) {
          origins.push(origin);
        }
      }
    }
  }
  return origins;
}

function buildJoinOrigins(request: Request): string[] {
  const publicUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, '');
  const reqUrl = new URL(request.url);
  const host = reqUrl.hostname;
  const isLocal = host === 'localhost' || host === '127.0.0.1';

  if (publicUrl && !publicUrl.includes('localhost') && !publicUrl.includes('127.0.0.1')) {
    return [publicUrl];
  }
  if (isLocal) {
    const lan = detectLanOrigins(reqUrl.port || '3000');
    return lan.length > 0 ? lan : [reqUrl.origin];
  }
  return [reqUrl.origin];
}

export async function POST(request: Request) {
  const limit = createRoomLimiter.check(getClientKey(request));
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Creaste muchas salas seguidas. Esperá ${limit.retryAfterSeconds} s.` },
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
      { error: `El juego '${gameId || 'desconocido'}' todavía no tiene motor multijugador activo.` },
      { status: 404 },
    );
  }

  const block = getLaunchBlock(gameId);
  if (block) {
    return NextResponse.json({ error: block.message }, { status: block.status });
  }

  try {
    const nowMs = Date.now();
    const code = generateUniqueRoomCode();
    const hostToken = generateSecretToken();
    const room = createLiveRoom(
      adapter,
      {
        roomId: generateId(),
        code,
        hostToken,
        hostNickname: typeof input.hostNickname === 'string' ? input.hostNickname : undefined,
        modality: typeof input.modality === 'string' ? (input.modality as GameModality) : undefined,
        maxPlayers: typeof input.maxPlayers === 'number' ? input.maxPlayers : undefined,
        teamsEnabled: typeof input.teamsEnabled === 'boolean' ? input.teamsEnabled : undefined,
        rawConfig:
          input.config && typeof input.config === 'object'
            ? (input.config as Record<string, unknown>)
            : {},
      },
      nowMs,
    );

    saveLiveRoom(room);
    const snapshot = getLiveRoomSnapshot(room, adapter, { role: 'host' }, nowMs);
    const joinUrls = buildJoinOrigins(request).map((o) => `${o}/unirse?code=${code}`);

    return NextResponse.json(
      { code, hostToken, joinUrls, snapshot },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    if (err instanceof RoomCapacityError) {
      return NextResponse.json(
        { error: err.message },
        { status: 503, headers: { 'Retry-After': '60' } },
      );
    }
    if (err instanceof RoomError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: 'No se pudo crear la sala.' }, { status: 500 });
  }
}
