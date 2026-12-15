import { getCatalog } from './catalog';
import { CATEGORY_LABELS, type GameCategory } from '@/types/domain';
import type { GameModule } from '@/game-engine/types';

export interface CategoryMeta {
  id: GameCategory;
  label: string;
  description: string;
  gradient: string;
  emoji: string;
}

export const CATEGORY_CATALOG: readonly CategoryMeta[] = [
  {
    id: 'conocimiento_biblico',
    label: CATEGORY_LABELS.conocimiento_biblico,
    description: 'Trivias, versículos, personajes y desafíos sobre la Biblia.',
    gradient: 'from-[#35297f] via-[#4a3f94] to-[#6b5fc4]',
    emoji: '📖',
  },
  {
    id: 'logica_estrategia',
    label: CATEGORY_LABELS.logica_estrategia,
    description: 'Códigos, deducción y acertijos para pensar en equipo o contra reloj.',
    gradient: 'from-[#0f5e56] via-[#1c7c6e] to-[#3fae94]',
    emoji: '🔐',
  },
  {
    id: 'rompehielos',
    label: CATEGORY_LABELS.rompehielos,
    description: 'Partidas cortas y dinámicas para abrir reuniones o romper el hielo.',
    gradient: 'from-[#b8563c] via-[#d96f4e] to-[#ff8a6b]',
    emoji: '⚡',
  },
  {
    id: 'dinamicas_grupales',
    label: CATEGORY_LABELS.dinamicas_grupales,
    description: 'Juegos para proyectar en pantalla grande con celulares en vivo.',
    gradient: 'from-[#8c6419] via-[#b8892a] to-[#e0aa3a]',
    emoji: '🎤',
  },
  {
    id: 'palabras',
    label: CATEGORY_LABELS.palabras,
    description: 'Anagramas, letras ocultas, ahorcado y vocabulario temático.',
    gradient: 'from-[#3d2378] via-[#5e38a8] to-[#875be0]',
    emoji: '🔤',
  },
  {
    id: 'misterio_investigacion',
    label: CATEGORY_LABELS.misterio_investigacion,
    description: 'Pistas, expedientes, detectives y escapes cooperativos.',
    gradient: 'from-[#1f294a] via-[#2f4273] to-[#4963a3]',
    emoji: '🕵️',
  },
  {
    id: 'trabajo_en_equipo',
    label: CATEGORY_LABELS.trabajo_en_equipo,
    description: 'Retos colaborativos donde todos suman para alcanzar la meta.',
    gradient: 'from-[#185a49] via-[#277a63] to-[#3fae94]',
    emoji: '🤝',
  },
  {
    id: 'memoria',
    label: CATEGORY_LABELS.memoria,
    description: 'Cartas, secuencias y desafíos visuales para todas las edades.',
    gradient: 'from-[#6d2b6c] via-[#943b91] to-[#bf59bb]',
    emoji: '🧠',
  },
];

export interface CategoryWithGames extends CategoryMeta {
  games: GameModule[];
  count: number;
}

export function getCategoriesWithGames(): CategoryWithGames[] {
  const allGames = getCatalog({ includeDrafts: true }).games;

  return CATEGORY_CATALOG.map((cat) => {
    const games = allGames.filter((g) => g.categories.includes(cat.id));
    return {
      ...cat,
      games,
      count: games.length,
    };
  });
}

export function getCategoryById(id: string): CategoryWithGames | undefined {
  return getCategoriesWithGames().find((c) => c.id === id);
}
