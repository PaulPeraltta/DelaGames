import crypto from 'node:crypto';
import type { EngineSession } from './runtime';

interface StoredSession {
  token: string;
  session: EngineSession;
}

const SESSION_TTL_MS = 30 * 60 * 1000;
const MAX_SESSIONS = 200;

const globalStore = globalThis as typeof globalThis & {
  __delagamesEngineSessions?: Map<string, StoredSession>;
};

function getMap(): Map<string, StoredSession> {
  if (!globalStore.__delagamesEngineSessions) {
    globalStore.__delagamesEngineSessions = new Map();
  }
  return globalStore.__delagamesEngineSessions;
}

function purgeExpired(nowMs = Date.now()): void {
  const map = getMap();
  for (const [id, entry] of map.entries()) {
    if (nowMs - entry.session.updatedAtMs > SESSION_TTL_MS) {
      map.delete(id);
    }
  }
  if (map.size > MAX_SESSIONS) {
    const oldest = [...map.entries()]
      .sort((a, b) => a[1].session.updatedAtMs - b[1].session.updatedAtMs)
      .slice(0, map.size - MAX_SESSIONS);
    for (const [id] of oldest) {
      map.delete(id);
    }
  }
}

export function createSessionId(): string {
  return crypto.randomBytes(12).toString('base64url');
}

export function saveEngineSession(session: EngineSession): string {
  purgeExpired();
  const token = crypto.randomBytes(24).toString('base64url');
  getMap().set(session.sessionId, { token, session });
  return token;
}

export function loadEngineSession(sessionId: string, providedToken: string | null): EngineSession | null {
  purgeExpired();
  if (!providedToken) return null;

  const entry = getMap().get(sessionId);
  if (!entry) return null;

  const expectedBuf = Buffer.from(entry.token, 'utf8');
  const providedBuf = Buffer.from(providedToken, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return null;
  if (!crypto.timingSafeEqual(expectedBuf, providedBuf)) return null;

  return entry.session;
}
