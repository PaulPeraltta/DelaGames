import crypto from 'node:crypto';
import { StateConflictError, mutateRecord, readRecord } from '@/storage/mutate';
import { getStateStore } from '@/storage/state-store';
import { serializeState } from '@/storage/serialize';
import type { LiveRoom } from './room-engine';

const ROOM_TTL_MS = 2 * 60 * 60 * 1000; // 2 horas de inactividad
const CLOSED_ROOM_TTL_MS = 10 * 60 * 1000; // una sala finalizada o cancelada libera su lugar a los 10 min
const MAX_ROOMS = 150;
/** El latido de conexión se escribe como máximo cada 5 s (la ventana de "conectado" es de 12 s). */
const HEARTBEAT_WRITE_INTERVAL_MS = 5_000;

/** Se alcanzó el máximo de salas activas; no se desaloja ninguna sala en curso. */
export class RoomCapacityError extends Error {
  constructor() {
    super('Hay demasiadas salas activas en este momento. Probá de nuevo en unos minutos.');
    this.name = 'RoomCapacityError';
  }
}

export { StateConflictError };

function expiryFor(room: LiveRoom, nowMs = Date.now()): number {
  const closed = room.state === 'cancelada' || room.state === 'finalizada';
  return nowMs + (closed ? CLOSED_ROOM_TTL_MS : ROOM_TTL_MS);
}

/**
 * Crea y guarda una sala con un código libre. `build` recibe el código y devuelve la sala.
 * Lanza RoomCapacityError si ya hay `MAX_ROOMS` salas vigentes.
 */
export async function createRoomRecord(build: (code: string) => LiveRoom): Promise<LiveRoom> {
  const store = getStateStore();
  await store.purgeExpired('room');
  if ((await store.count('room')) >= MAX_ROOMS) {
    throw new RoomCapacityError();
  }
  for (let attempt = 0; attempt < 40; attempt++) {
    const code = String(crypto.randomInt(100_000, 1_000_000));
    const room = build(code);
    const created = await store.insert('room', code, serializeState(room), expiryFor(room));
    if (created) return room;
  }
  throw new Error('No se pudo generar un código de sala libre.');
}

function normalizeCode(rawCode: string): string {
  return rawCode.trim().toUpperCase();
}

/** Lectura sin efectos (no escribe). */
export async function loadRoom(rawCode: string): Promise<LiveRoom | null> {
  return readRecord<LiveRoom>('room', normalizeCode(rawCode));
}

/**
 * Aplica `fn` a la sala y la guarda si cambió (con control de versión; ver `mutateRecord`).
 * Devuelve null si la sala no existe o venció.
 */
export async function mutateRoom<R>(
  rawCode: string,
  fn: (room: LiveRoom) => R,
): Promise<{ result: R } | null> {
  const out = await mutateRecord<LiveRoom, R>('room', normalizeCode(rawCode), fn, {
    expiresAtMs: (room) => expiryFor(room),
    normalize: (next, previous) => {
      // Un sondeo de lectura solo actualiza el latido: no vale una escritura por cada consulta.
      for (const [id, p] of next.participants) {
        const before = previous.participants.get(id);
        if (before && p.lastSeenMs - before.lastSeenMs < HEARTBEAT_WRITE_INTERVAL_MS) {
          p.lastSeenMs = before.lastSeenMs;
        }
      }
    },
  });
  return out ? { result: out.result } : null;
}

export function generateSecretToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export function generateId(): string {
  return crypto.randomBytes(10).toString('base64url');
}

export function safeCompareToken(expected: string, provided: string | null): boolean {
  if (!provided) return false;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function findParticipantByToken(room: LiveRoom, providedToken: string | null): string | null {
  if (!providedToken) return null;
  for (const p of room.participants.values()) {
    if (safeCompareToken(p.token, providedToken)) {
      return p.participantId;
    }
  }
  return null;
}
