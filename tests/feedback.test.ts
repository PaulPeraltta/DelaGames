import { describe, expect, it } from 'vitest';
import { createRateLimiter, validateFeedbackInput } from '@/services/feedback';

describe('Validación de feedback y antispam (§5.5)', () => {
  it('acepta feedback válido y normaliza espacios', () => {
    const res = validateFeedbackInput({
      category: 'sugerencia',
      nickname: '  Sofía  ',
      congregation: '  Del.A San Miguel  ',
      message: '  Me encantó el diseño mobile  ',
      website: '',
    });

    expect(res.ok).toBe(true);
    expect(res.isSpam).toBe(false);
    expect(res.data).toEqual({
      category: 'sugerencia',
      nickname: 'Sofía',
      congregation: 'Del.A San Miguel',
      message: 'Me encantó el diseño mobile',
    });
  });

  it('rechaza categorías inválidas y mensajes muy cortos', () => {
    expect(
      validateFeedbackInput({ category: 'otra', message: 'Mensaje suficientemente largo' }).ok,
    ).toBe(false);
    expect(validateFeedbackInput({ category: 'sugerencia', message: 'hola' }).ok).toBe(false);
  });

  it('marca como spam silencioso cuando se completa el campo honeypot', () => {
    const res = validateFeedbackInput({
      category: 'sugerencia',
      message: 'Compra enlaces baratos',
      website: 'https://spam.example',
    });
    expect(res.ok).toBe(true);
    expect(res.isSpam).toBe(true);
  });

  it('aplica rate limiting por ventana deslizante', () => {
    const limiter = createRateLimiter({ maxRequests: 2, windowMs: 10_000 });
    expect(limiter.check('ip-1', 1_000).allowed).toBe(true);
    expect(limiter.check('ip-1', 2_000).allowed).toBe(true);

    const blocked = limiter.check('ip-1', 3_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(8);

    // Pasada la ventana de 10s, vuelve a permitir
    expect(limiter.check('ip-1', 12_000).allowed).toBe(true);
  });
});
