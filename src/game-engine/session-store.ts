import crypto from 'node:crypto';
import { mutateRecord, readRecord } from '@/storage/mutate';
import { getStateStore } from '@/storage/state-store';
import { serializeState } from '@/storage/serialize';
import type { EngineSession } from './runtime';

interface StoredSession {
  token: string;
  session: EngineSession;
}

const SESSION_TTL_MS = 30 * 60 * 1000;
const MAX_SESSIONS = 200;

/** Se alcanzó el máximo de sesiones activas; no se desaloja ninguna sesión en curso. */
export class SessionCapacityError extends Error {
  constructor() {
    super('Hay demasiadas partidas en curso en este momento. Probá de nuevo en unos minutos.');
    this.name = 'SessionCapacityError';
  }
}

export function createSessionId(): string {
  return crypto.randomBytes(12).toString('base64url');
}

/** Guarda una sesión nueva y devuelve su token secreto. */
export async function saveEngineSession(session: EngineSession): Promise<string> {
  const store = getStateStore();
  await store.purgeExpired('session');
  if ((await store.count('session')) >= MAX_SESSIONS) {
    throw new SessionCapacityError();
  }
  const token = crypto.randomBytes(24).toString('base64url');
  const entry: StoredSession = { token, session };
  const created = await store.insert(
    'session',
    session.sessionId,
    serializeState(entry),
    Date.now() + SESSION_TTL_MS,
  );
  if (!created) throw new Error('El identificador de sesión ya existe.');
  return token;
}

function tokenMatches(expected: string, provided: string | null): boolean {
  if (!provided) return false;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/** Lectura sin efectos. Devuelve null si no existe, venció o el token no coincide. */
export async function loadEngineSession(
  sessionId: string,
  providedToken: string | null,
): Promise<EngineSession | null> {
  const entry = await readRecord<StoredSession>('session', sessionId);
  if (!entry || !tokenMatches(entry.token, providedToken)) return null;
  return entry.session;
}

/**
 * Aplica `fn` a la sesión y la guarda si cambió (con control de versión). Devuelve null si
 * la sesión no existe, venció o el token no coincide.
 */
export async function mutateEngineSession<R>(
  sessionId: string,
  providedToken: string | null,
  fn: (session: EngineSession) => R,
): Promise<{ result: R } | null> {
  let authorized = true;
  const out = await mutateRecord<StoredSession, R | undefined>(
    'session',
    sessionId,
    (entry) => {
      if (!tokenMatches(entry.token, providedToken)) {
        authorized = false;
        return undefined;
      }
      return fn(entry.session);
    },
    { expiresAtMs: () => Date.now() + SESSION_TTL_MS },
  );
  if (!out || !authorized) return null;
  return { result: out.result as R };
}
