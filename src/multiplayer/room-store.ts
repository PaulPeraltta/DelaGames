import crypto from 'node:crypto';
import type { LiveRoom } from './room-engine';

const ROOM_TTL_MS = 2 * 60 * 60 * 1000; // 2 horas de inactividad
const FINISHED_TTL_MS = 10 * 60 * 1000; // una sala finalizada libera su lugar tras 10 min
const MAX_ROOMS = 150;

/** Se alcanzó el máximo de salas activas; no se desaloja ninguna sala en curso. */
export class RoomCapacityError extends Error {
  constructor() {
    super('Hay demasiadas salas activas en este momento. Probá de nuevo en unos minutos.');
    this.name = 'RoomCapacityError';
  }
}

const globalRooms = globalThis as typeof globalThis & {
  __delagamesLiveRooms?: Map<string, LiveRoom>;
};

function getRoomMap(): Map<string, LiveRoom> {
  if (!globalRooms.__delagamesLiveRooms) {
    globalRooms.__delagamesLiveRooms = new Map();
  }
  return globalRooms.__delagamesLiveRooms;
}

function purgeExpiredRooms(nowMs = Date.now()): void {
  const map = getRoomMap();
  for (const [code, room] of map.entries()) {
    const idle = nowMs - room.updatedAtMs;
    const expired = idle > ROOM_TTL_MS;
    const closed = room.state === 'cancelada' || room.state === 'finalizada';
    if ((expired || closed) && idle > (room.state === 'finalizada' ? FINISHED_TTL_MS : 5 * 60 * 1000)) {
      map.delete(code);
    }
  }
}

export function generateUniqueRoomCode(): string {
  purgeExpiredRooms();
  const map = getRoomMap();
  if (map.size >= MAX_ROOMS) {
    throw new RoomCapacityError();
  }
  for (let attempt = 0; attempt < 40; attempt++) {
    const code = String(crypto.randomInt(100_000, 1_000_000));
    if (!map.has(code)) {
      return code;
    }
  }
  throw new Error('No se pudo generar un código de sala libre.');
}

export function generateSecretToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export function generateId(): string {
  return crypto.randomBytes(10).toString('base64url');
}

export function saveLiveRoom(room: LiveRoom): void {
  purgeExpiredRooms();
  getRoomMap().set(room.code, room);
}

export function getLiveRoomByCode(rawCode: string): LiveRoom | null {
  purgeExpiredRooms();
  const code = rawCode.trim().toUpperCase();
  return getRoomMap().get(code) ?? null;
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
