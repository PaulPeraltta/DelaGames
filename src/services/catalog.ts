import { filterGames } from '@/game-engine/registry';
import type { CatalogFilters, GameModule } from '@/game-engine/types';
import { gameRegistry } from '@/games/registry';

export interface CatalogResult {
  games: GameModule[];
  source: 'local_registry_sample';
  hasSampleData: boolean;
}

/**
 * En Fase 01 (Foundation), el catálogo lee el registro modular validado con
 * datos de prueba claramente marcados. En Fase 02 se complementará con
 * metadatos editoriales desde Supabase.
 */
export function getCatalog(filters: CatalogFilters = {}): CatalogResult {
  const all = gameRegistry.list(filters.includeDrafts ?? true);
  const games = filterGames(all, filters);
  return {
    games,
    source: 'local_registry_sample',
    hasSampleData: games.some((g) => g.isSampleData),
  };
}

export function getGameBySlug(slug: string): GameModule | undefined {
  return gameRegistry.getBySlug(slug);
}
