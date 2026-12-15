import type { CatalogFilters, GameModule } from './types';
import { CATEGORY_LABELS, type DurationBucket } from '@/types/domain';

export class GameRegistryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GameRegistryError';
  }
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validateGameModule(mod: GameModule): void {
  if (!mod.id.trim()) {
    throw new GameRegistryError('Todo módulo de juego requiere un id no vacío.');
  }
  if (!SLUG_REGEX.test(mod.slug)) {
    throw new GameRegistryError(`El slug '${mod.slug}' debe ser kebab-case en minúsculas.`);
  }
  if (!mod.name.trim()) {
    throw new GameRegistryError(`El juego '${mod.id}' requiere un nombre.`);
  }
  if (mod.minPlayers < 1 || mod.maxPlayers < mod.minPlayers) {
    throw new GameRegistryError(`Rango de jugadores inválido en '${mod.id}'.`);
  }
  if (mod.estimatedMinutes <= 0) {
    throw new GameRegistryError(`La duración estimada debe ser positiva en '${mod.id}'.`);
  }
  if (mod.categories.length === 0) {
    throw new GameRegistryError(`El juego '${mod.id}' requiere al menos una categoría.`);
  }
  if (mod.modalities.length === 0) {
    throw new GameRegistryError(`El juego '${mod.id}' requiere al menos una modalidad.`);
  }
  if (mod.ageGroups.length === 0) {
    throw new GameRegistryError(`El juego '${mod.id}' requiere al menos un grupo etario.`);
  }
  if (mod.runtime.answerValidation !== 'server_authoritative') {
    throw new GameRegistryError(`El juego '${mod.id}' debe validar respuestas en servidor.`);
  }

  for (const field of mod.configSchema) {
    if (field.type === 'number') {
      if (typeof field.defaultValue !== 'number') {
        throw new GameRegistryError(
          `El campo '${field.key}' de '${mod.id}' debe tener defaultValue numérico.`,
        );
      }
      if (field.min !== undefined && field.defaultValue < field.min) {
        throw new GameRegistryError(`defaultValue menor a min en '${field.key}' (${mod.id}).`);
      }
      if (field.max !== undefined && field.defaultValue > field.max) {
        throw new GameRegistryError(`defaultValue mayor a max en '${field.key}' (${mod.id}).`);
      }
    }
    if (field.type === 'select') {
      const validValues = new Set((field.options ?? []).map((o) => o.value));
      if (!validValues.has(String(field.defaultValue))) {
        throw new GameRegistryError(
          `defaultValue '${String(field.defaultValue)}' no existe en options de '${field.key}' (${mod.id}).`,
        );
      }
    }
  }
}

export interface GameRegistry {
  list(includeDrafts?: boolean): readonly GameModule[];
  getBySlug(slug: string): GameModule | undefined;
  getById(id: string): GameModule | undefined;
}

export function createGameRegistry(modules: readonly GameModule[]): GameRegistry {
  const byId = new Map<string, GameModule>();
  const bySlug = new Map<string, GameModule>();

  for (const mod of modules) {
    validateGameModule(mod);
    if (byId.has(mod.id)) {
      throw new GameRegistryError(`ID de juego duplicado: '${mod.id}'.`);
    }
    if (bySlug.has(mod.slug)) {
      throw new GameRegistryError(`Slug de juego duplicado: '${mod.slug}'.`);
    }
    byId.set(mod.id, mod);
    bySlug.set(mod.slug, mod);
  }

  const all = Object.freeze([...modules]);

  return {
    list(includeDrafts = true) {
      return includeDrafts ? all : all.filter((m) => m.status === 'publicado');
    },
    getBySlug(slug: string) {
      return bySlug.get(slug);
    },
    getById(id: string) {
      return byId.get(id);
    },
  };
}

export function matchesDurationBucket(minutes: number, bucket: DurationBucket): boolean {
  switch (bucket) {
    case 'lt5':
      return minutes < 5;
    case 'lte15':
      return minutes <= 15;
    case 'lte30':
      return minutes <= 30;
    case 'gt30':
      return minutes > 30;
  }
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filterGames(
  games: readonly GameModule[],
  filters: CatalogFilters,
): GameModule[] {
  const q = filters.query ? normalizeText(filters.query) : '';

  return games.filter((game) => {
    if (filters.includeDrafts === false && game.status !== 'publicado') {
      return false;
    }
    if (filters.category && filters.category !== 'all' && !game.categories.includes(filters.category)) {
      return false;
    }
    if (filters.ageGroup && filters.ageGroup !== 'all' && !game.ageGroups.includes(filters.ageGroup)) {
      return false;
    }
    if (filters.difficulty && filters.difficulty !== 'all' && game.difficulty !== filters.difficulty) {
      return false;
    }
    if (filters.modality && filters.modality !== 'all' && !game.modalities.includes(filters.modality)) {
      return false;
    }
    if (
      filters.duration &&
      filters.duration !== 'all' &&
      !matchesDurationBucket(game.estimatedMinutes, filters.duration)
    ) {
      return false;
    }
    if (q) {
      const categoryText = game.categories.map((c) => CATEGORY_LABELS[c]).join(' ');
      const haystack = normalizeText(
        `${game.name} ${game.shortDescription} ${game.description} ${categoryText} ${game.engine}`,
      );
      if (!haystack.includes(q)) {
        return false;
      }
    }
    return true;
  });
}
