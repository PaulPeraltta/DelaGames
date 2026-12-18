import { getStateStore, type StateNamespace, type StateStore } from './state-store';
import { reviveState, serializeState } from './serialize';

/** Otra instancia modificó el registro a la vez y se agotaron los reintentos. */
export class StateConflictError extends Error {
  constructor() {
    super('La sala está muy ocupada en este momento. Probá de nuevo.');
    this.name = 'StateConflictError';
  }
}

const MAX_ATTEMPTS = 6;

export interface MutateOptions<T> {
  /** Vencimiento del registro tras escribir. Recibe el estado ya modificado. */
  expiresAtMs: (value: T) => number;
  /**
   * Se llama con el estado ya modificado y el original (antes de la función). Permite
   * descartar cambios que no valen una escritura (por ejemplo, el latido de conexión).
   */
  normalize?: (next: T, previous: T) => void;
  store?: StateStore;
}

export interface MutateResult<R> {
  result: R;
  /** true si se escribió en el almacén. */
  written: boolean;
}

/**
 * Lee el registro, aplica `fn` sobre una copia y lo guarda solo si cambió, con control de
 * versión. Si otra instancia escribió en el medio, vuelve a leer y reintenta `fn` completo
 * (por eso `fn` no debe tener efectos fuera del estado que recibe).
 * Devuelve null si el registro no existe o venció. Si `fn` lanza, no se escribe nada.
 */
export async function mutateRecord<T, R>(
  ns: StateNamespace,
  key: string,
  fn: (state: T) => R,
  options: MutateOptions<T>,
): Promise<MutateResult<R> | null> {
  const store = options.store ?? getStateStore();

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const record = await store.get(ns, key);
    if (!record) return null;

    const state = reviveState<T>(record.value);
    const previous = options.normalize ? reviveState<T>(record.value) : undefined;
    const result = fn(state);
    if (options.normalize && previous !== undefined) options.normalize(state, previous);

    const nextJson = serializeState(state);
    if (nextJson === record.value) return { result, written: false };

    const ok = await store.update(ns, key, nextJson, record.version, options.expiresAtMs(state));
    if (ok) return { result, written: true };

    // Conflicto: espera breve con variación para no chocar de nuevo con la misma instancia.
    await new Promise((r) => setTimeout(r, 5 + Math.random() * 25 * (attempt + 1)));
  }
  throw new StateConflictError();
}

/** Lee un registro sin escribir. */
export async function readRecord<T>(
  ns: StateNamespace,
  key: string,
  store: StateStore = getStateStore(),
): Promise<T | null> {
  const record = await store.get(ns, key);
  return record ? reviveState<T>(record.value) : null;
}
