import { DEFAULT_AVATAR_KEY, isValidAvatarKey } from './avatars';

export type PreferredTheme = 'system' | 'light' | 'dark';

export interface UserProfileData {
  nickname: string;
  avatarKey: string;
  congregationName: string;
  congregationPublic: boolean;
  country: string;
  region: string;
  rankingOptIn: boolean;
  preferredTheme: PreferredTheme;
  reducedMotion: boolean;
}

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;

function cleanOptionalText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(CONTROL_CHARS, '').trim().slice(0, maxLen);
}

export function validateNickname(raw: unknown): ValidationResult<string> {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'El apodo es obligatorio.' };
  }
  const clean = raw.replace(CONTROL_CHARS, '').trim();
  if (clean.length < 2) {
    return { ok: false, error: 'El apodo debe tener al menos 2 caracteres.' };
  }
  if (clean.length > 25) {
    return { ok: false, error: 'El apodo no puede superar los 25 caracteres.' };
  }
  return { ok: true, data: clean };
}

/**
 * Valida y normaliza el perfil respetando minimización de datos y privacidad
 * por defecto (§2.2). Nunca requiere nombre legal, DNI, teléfono ni domicilio.
 */
export function validateProfileInput(raw: unknown): ValidationResult<UserProfileData> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Datos de perfil inválidos.' };
  }
  const input = raw as Record<string, unknown>;

  const nickCheck = validateNickname(input.nickname);
  if (!nickCheck.ok || !nickCheck.data) {
    return { ok: false, error: nickCheck.error };
  }

  const rawAvatar = typeof input.avatarKey === 'string' ? input.avatarKey.trim() : '';
  const avatarKey = isValidAvatarKey(rawAvatar) ? rawAvatar : DEFAULT_AVATAR_KEY;

  const rawTheme = input.preferredTheme;
  const preferredTheme: PreferredTheme =
    rawTheme === 'light' || rawTheme === 'dark' || rawTheme === 'system'
      ? rawTheme
      : 'system';

  return {
    ok: true,
    data: {
      nickname: nickCheck.data,
      avatarKey,
      congregationName: cleanOptionalText(input.congregationName, 120),
      congregationPublic: Boolean(input.congregationPublic),
      country: cleanOptionalText(input.country, 80),
      region: cleanOptionalText(input.region, 80),
      rankingOptIn: Boolean(input.rankingOptIn),
      preferredTheme,
      reducedMotion: Boolean(input.reducedMotion),
    },
  };
}

export function createDefaultProfile(nickname: string, avatarKey = DEFAULT_AVATAR_KEY): UserProfileData {
  return {
    nickname,
    avatarKey: isValidAvatarKey(avatarKey) ? avatarKey : DEFAULT_AVATAR_KEY,
    congregationName: '',
    congregationPublic: false,
    country: '',
    region: '',
    rankingOptIn: false,
    preferredTheme: 'system',
    reducedMotion: false,
  };
}
