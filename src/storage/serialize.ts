/**
 * Serialización del estado de salas y partidas a JSON puro. El estado usa `Map`
 * (participantes, respuestas por ronda), que JSON no soporta: se codifican como
 * `{ "__map": [[clave, valor], ...] }` y se reconstruyen al leer.
 */
export function serializeState(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v instanceof Map ? { __map: Array.from(v.entries()) } : v,
  );
}

export function reviveState<T>(json: string): T {
  return JSON.parse(json, (_key, v) => {
    if (v && typeof v === 'object' && !Array.isArray(v) && Array.isArray((v as { __map?: unknown }).__map)) {
      return new Map((v as { __map: Array<[unknown, unknown]> }).__map);
    }
    return v;
  }) as T;
}
