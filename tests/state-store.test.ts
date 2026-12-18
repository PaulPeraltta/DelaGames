import { describe, expect, it } from 'vitest';
import { milRazonesAdapter } from '@/games/mil-razones/adapter';
import {
  createLiveRoom,
  getLiveRoomSnapshot,
  joinLiveRoom,
  submitLiveRoomAnswer,
  type LiveRoom,
} from '@/multiplayer/room-engine';
import { StateConflictError, mutateRecord, readRecord } from '@/storage/mutate';
import { reviveState, serializeState } from '@/storage/serialize';
import {
  createMemoryStateStore,
  createSupabaseStateStore,
  type StateStore,
  type SupabaseLike,
} from '@/storage/state-store';

describe('serialización del estado', () => {
  it('conserva Map anidados y el comportamiento de una sala real tras guardar y leer', () => {
    const nowMs = 1_000_000;
    const room = createLiveRoom(
      milRazonesAdapter,
      { roomId: 'r1', code: '123456', hostToken: 'h-token', rawConfig: {} },
      nowMs,
    );
    joinLiveRoom(room, { participantId: 'p1', playerToken: 't1', nickname: 'Ana' }, nowMs);

    const json = serializeState(room);
    const back = reviveState<LiveRoom>(json);

    expect(back.participants).toBeInstanceOf(Map);
    expect(back.participants.get('p1')?.answersByRound).toBeInstanceOf(Map);
    expect(serializeState(back)).toBe(json);

    const a = getLiveRoomSnapshot(room, milRazonesAdapter, { role: 'host' }, nowMs);
    const b = getLiveRoomSnapshot(back, milRazonesAdapter, { role: 'host' }, nowMs);
    expect(b).toEqual(a);
  });

  it('una respuesta enviada sobre la copia leída se conserva al volver a guardar', () => {
    const nowMs = 2_000_000;
    const room = createLiveRoom(
      milRazonesAdapter,
      { roomId: 'r2', code: '654321', hostToken: 'h', rawConfig: {} },
      nowMs,
    );
    joinLiveRoom(room, { participantId: 'p1', playerToken: 't1', nickname: 'Luis' }, nowMs);
    const copy = reviveState<LiveRoom>(serializeState(room));
    expect(copy.participants.get('p1')?.nickname).toBe('Luis');
    expect(() =>
      submitLiveRoomAnswer(copy, milRazonesAdapter, { participantId: 'p1', roundId: 'x', submissionId: 's', payload: { text: 'x' } }, nowMs),
    ).toThrow();
  });
});

describe('almacén en memoria', () => {
  it('insert no pisa un registro vigente y update exige la versión correcta', async () => {
    const store = createMemoryStateStore();
    expect(await store.insert('room', 'a', '{"n":1}', Date.now() + 1000)).toBe(true);
    expect(await store.insert('room', 'a', '{"n":2}', Date.now() + 1000)).toBe(false);
    expect(await store.update('room', 'a', '{"n":2}', 99, Date.now() + 1000)).toBe(false);
    expect(await store.update('room', 'a', '{"n":2}', 1, Date.now() + 1000)).toBe(true);
    expect(await store.get('room', 'a')).toEqual({ value: '{"n":2}', version: 2 });
  });

  it('los registros vencidos desaparecen y permiten reutilizar la clave', async () => {
    let t = 1000;
    const store = createMemoryStateStore(() => t);
    await store.insert('room', 'a', '{}', 1500);
    t = 2000;
    expect(await store.get('room', 'a')).toBeNull();
    expect(await store.count('room')).toBe(0);
    expect(await store.insert('room', 'a', '{}', 5000)).toBe(true);
  });
});

describe('mutateRecord', () => {
  const opts = (store: StateStore) => ({ store, expiresAtMs: () => Date.now() + 60_000 });

  it('devuelve null si no existe y no escribe si no hubo cambios', async () => {
    const store = createMemoryStateStore();
    expect(await mutateRecord('room', 'x', () => 1, opts(store))).toBeNull();
    await store.insert('room', 'x', serializeState({ n: 1 }), Date.now() + 60_000);
    const out = await mutateRecord<{ n: number }, number>('room', 'x', (s) => s.n, opts(store));
    expect(out).toEqual({ result: 1, written: false });
    expect((await store.get('room', 'x'))?.version).toBe(1);
  });

  it('no escribe nada si la función lanza', async () => {
    const store = createMemoryStateStore();
    await store.insert('room', 'x', serializeState({ n: 1 }), Date.now() + 60_000);
    await expect(
      mutateRecord<{ n: number }, void>('room', 'x', (s) => { s.n = 99; throw new Error('boom'); }, opts(store)),
    ).rejects.toThrow('boom');
    expect(await readRecord('room', 'x', store)).toEqual({ n: 1 });
  });

  it('dos escrituras simultáneas no se pierden (control de versión con reintento)', async () => {
    const store = createMemoryStateStore();
    await store.insert('room', 'c', serializeState({ n: 0 }), Date.now() + 60_000);
    const inc = () => mutateRecord<{ n: number }, void>('room', 'c', (s) => { s.n += 1; }, opts(store));
    await Promise.all([inc(), inc(), inc(), inc(), inc()]);
    expect(await readRecord('room', 'c', store)).toEqual({ n: 5 });
  });

  it('lanza StateConflictError si el conflicto no se resuelve', async () => {
    const base = createMemoryStateStore();
    await base.insert('room', 'k', serializeState({ n: 0 }), Date.now() + 60_000);
    const hostile: StateStore = { ...base, update: async () => false };
    await expect(
      mutateRecord<{ n: number }, void>('room', 'k', (s) => { s.n += 1; }, opts(hostile)),
    ).rejects.toThrow(StateConflictError);
  });
});

// --- Supabase simulado: valida la lógica de consultas sin una base real ---------------------

function createFakeSupabase() {
  type Row = Record<string, unknown>;
  const rows: Row[] = [];
  type Filter = { col: string; op: 'eq' | 'gt' | 'lte'; val: unknown };
  const matches = (r: Row, fs: Filter[]) =>
    fs.every((f) =>
      f.op === 'eq' ? r[f.col] === f.val : f.op === 'gt' ? (r[f.col] as string) > (f.val as string) : (r[f.col] as string) <= (f.val as string),
    );

  function builder(op: 'select' | 'insert' | 'update' | 'delete', payload?: Row) {
    const filters: Filter[] = [];
    let opts: { head?: boolean } | undefined;
    let single = false;
    const exec = () => {
      if (op === 'insert') {
        if (rows.some((r) => r.namespace === payload!.namespace && r.key === payload!.key)) {
          return { data: null, error: { code: '23505', message: 'duplicate key' } };
        }
        rows.push({ ...payload });
        return { data: null, error: null };
      }
      const m = rows.filter((r) => matches(r, filters));
      if (op === 'update') {
        m.forEach((r) => Object.assign(r, payload));
        return { data: m.map((r) => ({ version: r.version })), error: null };
      }
      if (op === 'delete') {
        for (const r of m) rows.splice(rows.indexOf(r), 1);
        return { data: null, error: null };
      }
      if (opts?.head) return { count: m.length, data: null, error: null };
      return { data: single ? (m[0] ?? null) : m, error: null };
    };
    const b: Record<string, unknown> = {
      select: (_c?: string, o?: { head?: boolean }) => { opts = o; return b; },
      eq: (col: string, val: unknown) => { filters.push({ col, op: 'eq', val }); return b; },
      gt: (col: string, val: unknown) => { filters.push({ col, op: 'gt', val }); return b; },
      lte: (col: string, val: unknown) => { filters.push({ col, op: 'lte', val }); return b; },
      maybeSingle: () => { single = true; return b; },
      then: (resolve: (v: unknown) => void) => resolve(exec()),
    };
    return b;
  }

  const client = {
    from: () => ({
      select: (c?: string, o?: { head?: boolean }) => (builder('select').select as (c?: string, o?: { head?: boolean }) => unknown)(c, o),
      insert: (p: Row) => builder('insert', p),
      update: (p: Row) => builder('update', p),
      delete: () => builder('delete'),
    }),
  };
  return { rows, client: client as unknown as SupabaseLike };
}

describe('almacén Supabase (simulado)', () => {
  it('insert, get, update con versión, conteo y vencimiento', async () => {
    let t = Date.parse('2026-12-18T10:00:00Z');
    const { client, rows } = createFakeSupabase();
    const store = createSupabaseStateStore(client, () => t);

    expect(await store.insert('room', 'a', '{"n":1}', t + 60_000)).toBe(true);
    expect(await store.insert('room', 'a', '{"n":9}', t + 60_000)).toBe(false); // clave duplicada
    expect(await store.get('room', 'a')).toEqual({ value: '{"n":1}', version: 1 });
    expect(await store.count('room')).toBe(1);

    expect(await store.update('room', 'a', '{"n":2}', 7, t + 60_000)).toBe(false); // versión vieja
    expect(await store.update('room', 'a', '{"n":2}', 1, t + 60_000)).toBe(true);
    expect(await store.get('room', 'a')).toEqual({ value: '{"n":2}', version: 2 });
    expect(rows).toHaveLength(1);

    t += 120_000; // vence
    expect(await store.get('room', 'a')).toBeNull();
    expect(await store.count('room')).toBe(0);
    expect(await store.update('room', 'a', '{"n":3}', 2, t + 60_000)).toBe(false);
    expect(await store.insert('room', 'a', '{"n":4}', t + 60_000)).toBe(true); // reutiliza la clave
  });

  it('mutateRecord funciona igual sobre el almacén de Supabase', async () => {
    const { client } = createFakeSupabase();
    const store = createSupabaseStateStore(client);
    await store.insert('session', 's1', serializeState({ n: 0, m: new Map([['a', 1]]) }), Date.now() + 60_000);
    const inc = () =>
      mutateRecord<{ n: number; m: Map<string, number> }, void>('session', 's1', (s) => { s.n += 1; s.m.set('b', s.n); }, {
        store,
        expiresAtMs: () => Date.now() + 60_000,
      });
    await Promise.all([inc(), inc(), inc()]);
    const final = await readRecord<{ n: number; m: Map<string, number> }>('session', 's1', store);
    expect(final?.n).toBe(3);
    expect(final?.m.get('a')).toBe(1);
  });
});
