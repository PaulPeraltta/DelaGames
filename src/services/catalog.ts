import { filterGames } from '@/game-engine/registry';
import type { CatalogFilters, GameModule } from '@/game-engine/types';
import { gameRegistry } from '@/games/registry';
import type { GameStatus } from '@/types/domain';
import { isSupabaseConfigured } from './supabase/config';
import { getSupabaseServerClient } from './supabase/server';

export interface CatalogResult {
  games: GameModule[];
  source: 'local_registry_sample' | 'supabase_merged';
  hasSampleData: boolean;
}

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

interface SupabaseGameRow {
  id: string;
  name?: string | null;
  short_description?: string | null;
  description?: string | null;
  status?: GameStatus | null;
  is_featured?: boolean | null;
  is_sample_data?: boolean | null;
  cover_url?: string | null;
}

/**
 * Combina los módulos registrados en código con los metadatos editoriales de
 * `public.games` en Supabase cuando el proyecto está conectado.
 * Si Supabase no está configurado o aún no tiene filas, hace fallback seguro al registro local.
 */
export async function getCatalogWithSupabase(filters: CatalogFilters = {}): Promise<CatalogResult> {
  const baseModules = gameRegistry.list(true);

  if (!isSupabaseConfigured()) {
    const games = filterGames(baseModules, filters);
    return {
      games,
      source: 'local_registry_sample',
      hasSampleData: games.some((g) => g.isSampleData),
    };
  }

  try {
    const supabase = await getSupabaseServerClient();
    if (!supabase) {
      return getCatalog(filters);
    }

    const { data, error } = await supabase
      .from('games')
      .select('id, name, short_description, description, status, is_featured, is_sample_data, cover_url');

    if (error || !Array.isArray(data) || data.length === 0) {
      return getCatalog(filters);
    }

    const byId = new Map<string, SupabaseGameRow>();
    for (const row of data as SupabaseGameRow[]) {
      if (row && typeof row.id === 'string') {
        byId.set(row.id, row);
      }
    }

    const merged = baseModules.map((mod): GameModule => {
      const remote = byId.get(mod.id);
      if (!remote) return mod;
      return {
        ...mod,
        name: remote.name?.trim() || mod.name,
        shortDescription: remote.short_description?.trim() || mod.shortDescription,
        description: remote.description?.trim() || mod.description,
        status: remote.status ?? mod.status,
        isFeatured: remote.is_featured ?? mod.isFeatured,
        isSampleData: remote.is_sample_data ?? mod.isSampleData,
        coverImage: remote.cover_url?.trim() || mod.coverImage,
      };
    });

    const games = filterGames(merged, filters);
    return {
      games,
      source: 'supabase_merged',
      hasSampleData: games.some((g) => g.isSampleData),
    };
  } catch {
    return getCatalog(filters);
  }
}
