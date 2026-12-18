import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { POST as createGameSession } from '@/app/api/game-sessions/route';
import { GET as getGameSession } from '@/app/api/game-sessions/[id]/route';
import { POST as answerGameSession } from '@/app/api/game-sessions/[id]/answer/route';
import { POST as joinRoom } from '@/app/api/rooms/[code]/join/route';
import { POST as hostAction } from '@/app/api/rooms/[code]/host/route';
import { GET as getRoom } from '@/app/api/rooms/[code]/route';
import { POST as createRoom } from '@/app/api/rooms/route';
import { createMemoryStateStore, setStateStoreForTests } from '@/storage/state-store';

/**
 * Flujo completo por las rutas /api contra el almacén (memoria): crea, une, lee y actúa.
 * Verifica que el estado sobrevive a guardar y leer (serialización) en cada petición.
 */
const ORIGINAL_BYPASS = process.env.NEXT_PUBLIC_DELAGAMES_ALLOW_NONCONFORMING;

beforeEach(() => {
  process.env.NEXT_PUBLIC_DELAGAMES_ALLOW_NONCONFORMING = '1'; // Mil Razones aún no cumple toda la conformidad
  setStateStoreForTests(createMemoryStateStore());
});

afterEach(() => {
  setStateStoreForTests(null);
  if (ORIGINAL_BYPASS === undefined) delete process.env.NEXT_PUBLIC_DELAGAMES_ALLOW_NONCONFORMING;
  else process.env.NEXT_PUBLIC_DELAGAMES_ALLOW_NONCONFORMING = ORIGINAL_BYPASS;
});

let ipCounter = 0;
const req = (url: string, init: { method?: string; headers?: Record<string, string>; body?: unknown } = {}) =>
  new Request(`http://localhost${url}`, {
    method: init.method ?? 'GET',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `20.0.0.${++ipCounter}`, ...init.headers },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
const ctx = (code: string) => ({ params: Promise.resolve({ code }) });

async function newRoom() {
  const res = await createRoom(req('/api/rooms', { method: 'POST', body: { gameId: 'mil-razones' } }));
  expect(res.status).toBe(201);
  return (await res.json()) as { code: string; hostToken: string };
}

describe('salas por /api', () => {
  it('crea, une jugadores, lee y ejecuta acciones del anfitrión', async () => {
    const { code, hostToken } = await newRoom();

    const join = await joinRoom(
      req(`/api/rooms/${code}/join`, { method: 'POST', body: { nickname: 'Ana' } }),
      ctx(code),
    );
    expect(join.status).toBe(201);
    const joined = (await join.json()) as { playerToken: string };

    const asHost = await getRoom(req(`/api/rooms/${code}`, { headers: { 'x-host-token': hostToken } }), ctx(code));
    const hostSnap = (await asHost.json()) as { snapshot: { players: unknown[]; state: string } };
    expect(hostSnap.snapshot.players).toHaveLength(1);
    expect(hostSnap.snapshot.state).toBe('espera');

    const asPlayer = await getRoom(req(`/api/rooms/${code}`, { headers: { 'x-player-token': joined.playerToken } }), ctx(code));
    expect(asPlayer.status).toBe(200);

    const start = await hostAction(
      req(`/api/rooms/${code}/host`, { method: 'POST', headers: { 'x-host-token': hostToken }, body: { action: 'start' } }),
      ctx(code),
    );
    expect(start.status).toBe(200);
    const after = await getRoom(req(`/api/rooms/${code}`, { headers: { 'x-host-token': hostToken } }), ctx(code));
    expect(((await after.json()) as { snapshot: { state: string } }).snapshot.state).not.toBe('espera');
  });

  it('rechaza acciones con un token de anfitrión incorrecto y no cambia la sala', async () => {
    const { code, hostToken } = await newRoom();
    const bad = await hostAction(
      req(`/api/rooms/${code}/host`, { method: 'POST', headers: { 'x-host-token': 'falso' }, body: { action: 'start' } }),
      ctx(code),
    );
    expect(bad.status).toBe(403);
    const snap = await getRoom(req(`/api/rooms/${code}`, { headers: { 'x-host-token': hostToken } }), ctx(code));
    expect(((await snap.json()) as { snapshot: { state: string } }).snapshot.state).toBe('espera');
  });

  it('varios jugadores que entran a la vez quedan todos en la sala', async () => {
    const { code, hostToken } = await newRoom();
    const names = ['Ana', 'Beto', 'Caro', 'Dani', 'Eli'];
    const results = await Promise.all(
      names.map((nickname) =>
        joinRoom(req(`/api/rooms/${code}/join`, { method: 'POST', body: { nickname } }), ctx(code)),
      ),
    );
    expect(results.map((r) => r.status)).toEqual([201, 201, 201, 201, 201]);
    const snap = await getRoom(req(`/api/rooms/${code}`, { headers: { 'x-host-token': hostToken } }), ctx(code));
    const players = ((await snap.json()) as { snapshot: { players: Array<{ nickname: string }> } }).snapshot.players;
    expect(players.map((p) => p.nickname).sort()).toEqual([...names].sort());
  });

  it('responde 404 para una sala inexistente', async () => {
    const res = await getRoom(req('/api/rooms/000000'), ctx('000000'));
    expect(res.status).toBe(404);
  });
});

describe('partida individual por /api', () => {
  it('crea una partida, la lee con su token y rechaza un token ajeno', async () => {
    const created = await createGameSession(req('/api/game-sessions', { method: 'POST', body: { gameId: 'mil-razones' } }));
    expect(created.status).toBe(201);
    const { sessionId, token } = (await created.json()) as { sessionId: string; token: string };
    const idCtx = { params: Promise.resolve({ id: sessionId }) };

    const ok = await getGameSession(req(`/api/game-sessions/${sessionId}`, { headers: { 'x-session-token': token } }), idCtx);
    expect(ok.status).toBe(200);
    const snap = ((await ok.json()) as { snapshot: { phase: string; roundId: string; reveal: unknown } }).snapshot;
    expect(snap.phase).toBe('activa');
    expect(snap.reveal).toBeNull(); // sin filtrar la respuesta mientras la ronda está activa

    const bad = await getGameSession(req(`/api/game-sessions/${sessionId}`, { headers: { 'x-session-token': 'otro' } }), idCtx);
    expect(bad.status).toBe(404);

    const answered = await answerGameSession(
      req(`/api/game-sessions/${sessionId}/answer`, {
        method: 'POST',
        headers: { 'x-session-token': token },
        body: { roundId: snap.roundId, submissionId: 'sub-1', payload: { text: 'respuesta' } },
      }),
      idCtx,
    );
    expect(answered.status).toBe(200);
  });
});
