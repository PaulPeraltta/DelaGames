export const FEEDBACK_CATEGORIES = [
  { value: 'sugerencia', label: 'Sugerencia' },
  { value: 'nuevo_juego', label: 'Idea de nuevo juego' },
  { value: 'error_tecnico', label: 'Error técnico' },
  { value: 'error_biblico', label: 'Error bíblico' },
  { value: 'contenido_inapropiado', label: 'Contenido inapropiado' },
  { value: 'agradecimiento', label: 'Agradecimiento' },
] as const;

export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number]['value'];

const VALID_CATEGORIES = new Set<string>(FEEDBACK_CATEGORIES.map((c) => c.value));
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export interface FeedbackInput {
  category: FeedbackCategory;
  nickname: string;
  congregation: string;
  message: string;
}

export interface FeedbackValidationResult {
  ok: boolean;
  isSpam?: boolean;
  data?: FeedbackInput;
  error?: string;
}

export function validateFeedbackInput(raw: unknown): FeedbackValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Datos de feedback inválidos.' };
  }
  const input = raw as Record<string, unknown>;

  // Campo honeypot antispam: los bots suelen rellenarlo; los humanos nunca lo ven.
  if (typeof input.website === 'string' && input.website.trim().length > 0) {
    return { ok: true, isSpam: true };
  }

  const rawCategory = typeof input.category === 'string' ? input.category.trim() : '';
  if (!VALID_CATEGORIES.has(rawCategory)) {
    return { ok: false, error: 'Seleccioná una categoría válida.' };
  }

  const rawMessage =
    typeof input.message === 'string' ? input.message.replace(CONTROL_CHARS, '').trim() : '';
  if (rawMessage.length < 5) {
    return { ok: false, error: 'El mensaje debe tener al menos 5 caracteres.' };
  }
  if (rawMessage.length > 2000) {
    return { ok: false, error: 'El mensaje no puede superar los 2000 caracteres.' };
  }

  const nickname =
    typeof input.nickname === 'string'
      ? input.nickname.replace(CONTROL_CHARS, '').trim().slice(0, 40)
      : '';
  const congregation =
    typeof input.congregation === 'string'
      ? input.congregation.replace(CONTROL_CHARS, '').trim().slice(0, 120)
      : '';

  return {
    ok: true,
    isSpam: false,
    data: {
      category: rawCategory as FeedbackCategory,
      nickname,
      congregation,
      message: rawMessage,
    },
  };
}

export interface RateLimitCheck {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function createRateLimiter(options: { maxRequests: number; windowMs: number }) {
  const buckets = new Map<string, number[]>();

  return {
    check(key: string, nowMs = Date.now()): RateLimitCheck {
      const cutoff = nowMs - options.windowMs;
      const recent = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);

      if (recent.length >= options.maxRequests) {
        const oldest = recent[0] ?? nowMs;
        const retryAfterSeconds = Math.max(1, Math.ceil((oldest + options.windowMs - nowMs) / 1000));
        buckets.set(key, recent);
        return { allowed: false, retryAfterSeconds };
      }

      recent.push(nowMs);
      buckets.set(key, recent);

      // Limpieza acotada para evitar crecimiento ilimitado en memoria
      if (buckets.size > 500) {
        for (const [k, list] of buckets.entries()) {
          if (list.every((ts) => ts <= cutoff)) {
            buckets.delete(k);
          }
        }
      }

      return { allowed: true, retryAfterSeconds: 0 };
    },
  };
}
