import { describe, expect, it } from 'vitest';
import { DEFAULT_AVATAR_KEY, PRESET_AVATARS, getAvatarByKey } from '@/auth/avatars';
import {
  createDefaultProfile,
  validateNickname,
  validateProfileInput,
} from '@/auth/profile-validation';

describe('Validación de perfil y privacidad por defecto (§2.2)', () => {
  it('rechaza apodos vacíos, demasiado cortos o mayores a 25 caracteres', () => {
    expect(validateNickname('').ok).toBe(false);
    expect(validateNickname('A').ok).toBe(false);
    expect(validateNickname('A'.repeat(26)).ok).toBe(false);
    expect(validateNickname('  Pastora Marcela  ')).toEqual({
      ok: true,
      data: 'Pastora Marcela',
    });
  });

  it('crea perfiles con congregación privada y ranking desactivado por defecto', () => {
    const def = createDefaultProfile('Lucas');
    expect(def.congregationPublic).toBe(false);
    expect(def.rankingOptIn).toBe(false);
    expect(def.avatarKey).toBe(DEFAULT_AVATAR_KEY);
  });

  it('normaliza avatares desconocidos al prediseñado seguro y limpia caracteres de control', () => {
    const res = validateProfileInput({
      nickname: '  Sofía\u0000  ',
      avatarKey: 'foto-externa-no-permitida',
      congregationName: 'Del.A San Miguel',
      preferredTheme: 'dark',
    });

    expect(res.ok).toBe(true);
    expect(res.data?.nickname).toBe('Sofía');
    expect(res.data?.avatarKey).toBe(DEFAULT_AVATAR_KEY);
    expect(res.data?.congregationPublic).toBe(false);
    expect(res.data?.rankingOptIn).toBe(false);
    expect(res.data?.preferredTheme).toBe('dark');
    expect(PRESET_AVATARS.length).toBeGreaterThanOrEqual(6);
    expect(getAvatarByKey('inexistente').key).toBe(DEFAULT_AVATAR_KEY);
  });
});
