import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { POST as createGameSession } from '@/app/api/game-sessions/route';
import { POST as createRoom } from '@/app/api/rooms/route';
import type { EngineSession } from '@/game-engine/runtime';
import { SessionCapacityError, saveEngineSession } from '@/game-engine/session-store';
import { createMemoryStateStore, setStateStoreForTests } from '@/storage/state-store';
import { serializeState } from '@/storage/serialize';
import type { LiveRoom } from '@/multiplayer/room-engine';
import { RoomCapacityError, createRoomRecord } from '@/multiplayer/room-store';
import { createRateLimiter } from '@/services/feedback';
import { getClientKey } from '@/utils/client-key';

let store = createMemoryStateStore();
let clock = Date.now();

beforeEach(() => {
  clock = Date.now();
  store = createMemoryStateStore(() => clock);
  setStateStoreForTests(store);
});

afterEach(() => {
  setStateStoreForTests(null);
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
  const fakeRoom = (code: string, state = 'partida') =>
    ({ code, state, updatedAtMs: Date.now(), participants: new Map() }) as unknown as LiveRoom;

  async function fillRooms(n: number) {
    for (let i = 0; i < n; i++) {
      await store.insert('room', String(100000 + i), serializeState(fakeRoom(String(100000 + i))), clock + 3_600_000);
    }
  }

  it('con 150 salas activas no crea más ni borra las existentes', async () => {
    await fillRooms(150);
    await expect(createRoomRecord((code) => fakeRoom(code))).rejects.toThrow(RoomCapacityError);
    expect(await store.count('room')).toBe(150);
  });

  it('una sala vencida libera su lugar', async () => {
    await store.insert('room', '999999', serializeState(fakeRoom('999999')), clock + 1000);
    await fillRooms(149);
    clock += 2000; // la sala de 1 s venció
    const room = await createRoomRecord((code) => fakeRoom(code));
    expect(room.code).toMatch(/^\d{6}$/);
    expect(await store.count('room')).toBe(150);
  });

  it('con 200 sesiones activas no crea más ni borra las existentes', async () => {
    const fake = (i: number) =>
      ({ sessionId: `s${i}`, updatedAtMs: Date.now() }) as unknown as EngineSession;
    for (let i = 0; i < 200; i++) await saveEngineSession(fake(i));
    await expect(saveEngineSession(fake(999))).rejects.toThrow(SessionCapacityError);
    expect(await store.count('session')).toBe(200);
  });
});
