import { afterEach, describe, expect, it } from 'vitest';
import { POST as createGameSession } from '@/app/api/game-sessions/route';
import { POST as createRoom } from '@/app/api/rooms/route';
import type { EngineSession } from '@/game-engine/runtime';
import { SessionCapacityError, saveEngineSession } from '@/game-engine/session-store';
import type { LiveRoom } from '@/multiplayer/room-engine';
import {
  RoomCapacityError,
  generateUniqueRoomCode,
  saveLiveRoom,
} from '@/multiplayer/room-store';
import { createRateLimiter } from '@/services/feedback';
import { getClientKey } from '@/utils/client-key';

const g = globalThis as typeof globalThis & {
  __delagamesLiveRooms?: Map<string, LiveRoom>;
  __delagamesEngineSessions?: Map<string, unknown>;
};

afterEach(() => {
  g.__delagamesLiveRooms?.clear();
  g.__delagamesEngineSessions?.clear();
});

function post(url: string, ip: string, body: unknown = { gameId: 'inexistente' }) {
  return new Request(`http://localhost${url}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  });
}

describe('getClientKey', () => {
  it('usa la primera IP de x-forwarded-for', () => {
    const req = new Request('http://x', { headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' } });
    expect(getClientKey(req)).toBe('1.2.3.4');
  });
  it('usa x-real-ip y, sin encabezados, la clave local', () => {
    expect(getClientKey(new Request('http://x', { headers: { 'x-real-ip': '9.9.9.9' } }))).toBe('9.9.9.9');
    expect(getClientKey(new Request('http://x'))).toBe('local');
  });
});

describe('createRateLimiter', () => {
  it('bloquea al superar el máximo y vuelve a permitir al terminar la ventana', () => {
    const limiter = createRateLimiter({ maxRequests: 2, windowMs: 1000 });
    expect(limiter.check('a', 0).allowed).toBe(true);
    expect(limiter.check('a', 100).allowed).toBe(true);
    const blocked = limiter.check('a', 200);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
    expect(limiter.check('b', 200).allowed).toBe(true);
    expect(limiter.check('a', 1500).allowed).toBe(true);
  });
});

describe('creación de salas y partidas', () => {
  it('POST /api/rooms responde 429 con Retry-After tras 10 intentos de una misma IP', async () => {
    for (let i = 0; i < 10; i++) {
      const res = await createRoom(post('/api/rooms', '10.0.0.1'));
      expect(res.status).not.toBe(429);
    }
    const res = await createRoom(post('/api/rooms', '10.0.0.1'));
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBeTruthy();
    const other = await createRoom(post('/api/rooms', '10.0.0.2'));
    expect(other.status).not.toBe(429);
  });

  it('POST /api/game-sessions responde 429 tras 30 intentos de una misma IP', async () => {
    for (let i = 0; i < 30; i++) {
      const res = await createGameSession(post('/api/game-sessions', '10.0.1.1'));
      expect(res.status).not.toBe(429);
    }
    const res = await createGameSession(post('/api/game-sessions', '10.0.1.1'));
    expect(res.status).toBe(429);
  });
});

describe('capacidad sin desalojar partidas en curso', () => {
  it('con 150 salas activas no crea más ni borra las existentes', () => {
    for (let i = 0; i < 150; i++) {
      saveLiveRoom({
        code: String(100000 + i),
        state: 'partida',
        updatedAtMs: Date.now(),
      } as unknown as LiveRoom);
    }
    expect(() => generateUniqueRoomCode()).toThrow(RoomCapacityError);
    expect(g.__delagamesLiveRooms?.size).toBe(150);
  });

  it('una sala finalizada hace más de 10 minutos libera su lugar', () => {
    for (let i = 0; i < 150; i++) {
      saveLiveRoom({
        code: String(100000 + i),
        state: i === 0 ? 'finalizada' : 'partida',
        updatedAtMs: i === 0 ? Date.now() - 11 * 60 * 1000 : Date.now(),
      } as unknown as LiveRoom);
    }
    expect(() => generateUniqueRoomCode()).not.toThrow();
  });

  it('con 200 sesiones activas no crea más ni borra las existentes', () => {
    const fake = (i: number) =>
      ({ sessionId: `s${i}`, updatedAtMs: Date.now() }) as unknown as EngineSession;
    for (let i = 0; i < 200; i++) saveEngineSession(fake(i));
    expect(() => saveEngineSession(fake(999))).toThrow(SessionCapacityError);
    expect(g.__delagamesEngineSessions?.size).toBe(200);
  });
});
