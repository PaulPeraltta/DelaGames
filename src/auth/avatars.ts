export interface PresetAvatar {
  key: string;
  label: string;
  emoji: string;
  bgClass: string;
}

/**
 * Avatares prediseñados seguros para todas las edades (§2.2: evitar subida libre
 * de fotos personales de menores).
 */
export const PRESET_AVATARS: readonly PresetAvatar[] = [
  { key: 'estrella', label: 'Estrella', emoji: '⭐', bgClass: 'bg-[#ffcf5a] text-[#1a1442]' },
  { key: 'rayo', label: 'Rayo', emoji: '⚡', bgClass: 'bg-[#8ff0d6] text-[#1a1442]' },
  { key: 'brujula', label: 'Brújula', emoji: '🧭', bgClass: 'bg-[#ff8a6b] text-[#1a1442]' },
  { key: 'libro', label: 'Libro', emoji: '📖', bgClass: 'bg-[#6b5fc4] text-white' },
  { key: 'cohete', label: 'Cohete', emoji: '🚀', bgClass: 'bg-[#3fae94] text-[#1a1442]' },
  { key: 'corona', label: 'Corona', emoji: '👑', bgClass: 'bg-[#e0aa3a] text-[#1a1442]' },
  { key: 'musica', label: 'Música', emoji: '🎵', bgClass: 'bg-[#943b91] text-white' },
  { key: 'fuego', label: 'Fuego', emoji: '🔥', bgClass: 'bg-[#d96f4e] text-white' },
] as const;

export const DEFAULT_AVATAR_KEY = 'estrella';

export function isValidAvatarKey(key: string): boolean {
  return PRESET_AVATARS.some((a) => a.key === key);
}

export function getAvatarByKey(key?: string | null): PresetAvatar {
  return (
    PRESET_AVATARS.find((a) => a.key === key) ??
    PRESET_AVATARS[0]!
  );
}
