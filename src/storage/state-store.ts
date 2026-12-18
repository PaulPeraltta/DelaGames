import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdminClient } from '@/services/supabase/admin';

/**
 * Almacén de estado vivo (salas y partidas) con control de versión.
 *
 * Dos implementaciones:
 * - Memoria: desarrollo y servidor de una sola instancia. Se pierde al reiniciar.
 * - Supabase (tabla `live_state`): producción; sobrevive a reinicios y a varias instancias.
 *
 * Las escrituras son optimistas: `update` solo se aplica si la versión sigue siendo la leída
 * (compare-and-set). Quien pierde la carrera vuelve a leer y reintenta (ver `mutateRecord`).
 */
export type StateNamespace = 'room' | 'session';

export interface StateRecord {
  /** Estado serializado (ver `serializeState`). */
  value: string;
  version: number;
}

export interface StateStore {
  readonly kind: 'memory' | 'supabase';
  /** Devuelve el registro vigente (ignora los vencidos) o null. */
  get(ns: StateNamespace, key: string): Promise<StateRecord | null>;
  /** Crea el registro; false si ya existe uno vigente con esa clave. */
  insert(ns: StateNamespace, key: string, value: string, expiresAtMs: number): Promise<boolean>;
  /** Escribe solo si la versión actual es `expectedVersion`; false si hubo conflicto. */
  update(
    ns: StateNamespace,
    key: string,
    value: string,
    expectedVersion: number,
    expiresAtMs: number,
  ): Promise<boolean>;
  /** Cantidad de registros vigentes. */
  count(ns: StateNamespace): Promise<number>;
  /** Borra los vencidos. */
  purgeExpired(ns: StateNamespace): Promise<void>;
}

// ---------------------------------------------------------------------------
// Memoria
// ---------------------------------------------------------------------------

interface MemoryEntry {
  value: string;
  version: number;
  expiresAtMs: number;
}

export function createMemoryStateStore(now: () => number = Date.now): StateStore {
  const map = new Map<string, MemoryEntry>();
  const id = (ns: StateNamespace, key: string) => `${ns}:${key}`;
  const live = (e: MemoryEntry | undefined): e is MemoryEntry => !!e && e.expiresAtMs > now();

  return {
    kind: 'memory',
    async get(ns, key) {
      const e = map.get(id(ns, key));
      return live(e) ? { value: e.value, version: e.version } : null;
    },
    async insert(ns, key, value, expiresAtMs) {
      if (live(map.get(id(ns, key)))) return false;
      map.set(id(ns, key), { value, version: 1, expiresAtMs });
      return true;
    },
    async update(ns, key, value, expectedVersion, expiresAtMs) {
      const e = map.get(id(ns, key));
      if (!live(e) || e.version !== expectedVersion) return false;
      map.set(id(ns, key), { value, version: expectedVersion + 1, expiresAtMs });
      return true;
    },
    async count(ns) {
      let n = 0;
      for (const [k, e] of map) if (k.startsWith(`${ns}:`) && live(e)) n++;
      return n;
    },
    async purgeExpired(ns) {
      for (const [k, e] of map) if (k.startsWith(`${ns}:`) && !live(e)) map.delete(k);
    },
  };
}

// ---------------------------------------------------------------------------
// Supabase (tabla public.live_state, solo accesible con la clave de servicio)
// ---------------------------------------------------------------------------

/** Subconjunto del cliente de Supabase que usamos (facilita las pruebas). */
export type SupabaseLike = Pick<SupabaseClient, 'from'>;

const TABLE = 'live_state';

export function createSupabaseStateStore(
  client: SupabaseLike,
  now: () => number = Date.now,
): StateStore {
  const iso = (ms: number) => new Date(ms).toISOString();

  return {
    kind: 'supabase',
    async get(ns, key) {
      const { data, error } = await client
        .from(TABLE)
        .select('value, version')
        .eq('namespace', ns)
        .eq('key', key)
        .gt('expires_at', iso(now()))
        .maybeSingle();
      if (error) throw new Error(`live_state.get: ${error.message}`);
      if (!data) return null;
      return { value: JSON.stringify(data.value), version: data.version as number };
    },
    async insert(ns, key, value, expiresAtMs) {
      // Un registro vencido con la misma clave no debe bloquear la creación.
      await client.from(TABLE).delete().eq('namespace', ns).eq('key', key).lte('expires_at', iso(now()));
      const { error } = await client.from(TABLE).insert({
        namespace: ns,
        key,
        value: JSON.parse(value),
        version: 1,
        expires_at: iso(expiresAtMs),
        updated_at: iso(now()),
      });
      if (!error) return true;
      if (error.code === '23505') return false; // clave duplicada
      throw new Error(`live_state.insert: ${error.message}`);
    },
    async update(ns, key, value, expectedVersion, expiresAtMs) {
      const { data, error } = await client
        .from(TABLE)
        .update({
          value: JSON.parse(value),
          version: expectedVersion + 1,
          expires_at: iso(expiresAtMs),
          updated_at: iso(now()),
        })
        .eq('namespace', ns)
        .eq('key', key)
        .eq('version', expectedVersion)
        .gt('expires_at', iso(now()))
        .select('version');
      if (error) throw new Error(`live_state.update: ${error.message}`);
      return Array.isArray(data) && data.length === 1;
    },
    async count(ns) {
      const { count, error } = await client
        .from(TABLE)
        .select('key', { count: 'exact', head: true })
        .eq('namespace', ns)
        .gt('expires_at', iso(now()));
      if (error) throw new Error(`live_state.count: ${error.message}`);
      return count ?? 0;
    },
    async purgeExpired(ns) {
      await client.from(TABLE).delete().eq('namespace', ns).lte('expires_at', iso(now()));
    },
  };
}

// ---------------------------------------------------------------------------
// Selección
// ---------------------------------------------------------------------------

const g = globalThis as typeof globalThis & { __delagamesStateStore?: StateStore };

/**
 * Supabase si hay clave de servicio configurada; si no, memoria (con aviso en producción,
 * porque solo es válida con una única instancia persistente).
 */
export function getStateStore(): StateStore {
  if (g.__delagamesStateStore) return g.__delagamesStateStore;
  const admin = getSupabaseAdminClient();
  if (admin) {
    g.__delagamesStateStore = createSupabaseStateStore(admin);
  } else {
    if (process.env.NODE_ENV === 'production') {
      console.warn(
        '[DelaGames] SUPABASE_SERVICE_ROLE_KEY no está configurada: las salas y partidas viven en memoria ' +
          '(se pierden al reiniciar y no funcionan con varias instancias).',
      );
    }
    g.__delagamesStateStore = createMemoryStateStore();
  }
  return g.__delagamesStateStore;
}

/** Solo para pruebas: reemplaza (o limpia) el almacén activo. */
export function setStateStoreForTests(store: StateStore | null): void {
  g.__delagamesStateStore = store ?? undefined;
}
