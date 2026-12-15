'use client';

import { useMemo, useState } from 'react';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { filterGames } from '@/game-engine/registry';
import type { GameModule } from '@/game-engine/types';
import {
  AGE_GROUP_LABELS,
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  DURATION_LABELS,
  MODALITY_LABELS,
  type AgeGroup,
  type Difficulty,
  type DurationBucket,
  type GameCategory,
  type GameModality,
} from '@/types/domain';
import { GameCard } from './GameCard';

interface CatalogExplorerProps {
  games: readonly GameModule[];
}

export function CatalogExplorer({ games }: CatalogExplorerProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GameCategory | 'all'>('all');
  const [ageGroup, setAgeGroup] = useState<AgeGroup | 'all'>('all');
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all');
  const [modality, setModality] = useState<GameModality | 'all'>('all');
  const [duration, setDuration] = useState<DurationBucket | 'all'>('all');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filtered = useMemo(
    () =>
      filterGames(games, {
        query,
        category,
        ageGroup,
        difficulty,
        modality,
        duration,
        includeDrafts: true,
      }),
    [games, query, category, ageGroup, difficulty, modality, duration],
  );

  const activeChips: Array<{ key: string; label: string; clear: () => void }> = [];
  if (category !== 'all') {
    activeChips.push({
      key: 'category',
      label: CATEGORY_LABELS[category],
      clear: () => setCategory('all'),
    });
  }
  if (ageGroup !== 'all') {
    activeChips.push({
      key: 'ageGroup',
      label: AGE_GROUP_LABELS[ageGroup],
      clear: () => setAgeGroup('all'),
    });
  }
  if (difficulty !== 'all') {
    activeChips.push({
      key: 'difficulty',
      label: DIFFICULTY_LABELS[difficulty],
      clear: () => setDifficulty('all'),
    });
  }
  if (modality !== 'all') {
    activeChips.push({
      key: 'modality',
      label: MODALITY_LABELS[modality],
      clear: () => setModality('all'),
    });
  }
  if (duration !== 'all') {
    activeChips.push({
      key: 'duration',
      label: DURATION_LABELS[duration],
      clear: () => setDuration('all'),
    });
  }

  const activeFilterCount = activeChips.length;
  const hasFilters = query.trim() !== '' || activeFilterCount > 0;

  function resetFilters() {
    setQuery('');
    setCategory('all');
    setAgeGroup('all');
    setDifficulty('all');
    setModality('all');
    setDuration('all');
  }

  return (
    <div className="space-y-5 md:space-y-6">
      <section
        aria-label="Filtros del catálogo"
        className="rounded-[18px] border-2 border-[var(--line)] bg-[var(--panel)] p-3 shadow-sm md:rounded-[22px] md:p-4"
      >
        {/* Fila principal: buscador + botón Filtros (mobile) / Limpiar (desktop) */}
        <div className="flex items-center gap-2 md:gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--soft)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar juegos..."
              aria-label="Buscar juegos"
              className="game-input py-2 pl-9 pr-3 text-sm placeholder:text-[var(--soft)] md:py-2.5 md:pl-10"
            />
          </div>

          {/* Botón desplegable SOLO en mobile */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            aria-expanded={mobileFiltersOpen}
            aria-controls="catalog-filter-controls"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-[14px] border-2 px-3 py-2 text-xs font-bold transition md:hidden ${
              mobileFiltersOpen || activeFilterCount > 0
                ? 'border-[var(--gold)] bg-[var(--gold)] text-[#1a1442] shadow-[0_3px_0_var(--gold2)]'
                : 'border-[var(--line)] bg-[var(--dim)] text-[var(--ink)]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Filtros</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1a1442] px-1 text-[11px] font-extrabold text-[#ffcf5a]">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Limpiar filtros en desktop */}
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="btn-ghost hidden py-2.5 text-sm md:inline-flex"
            >
              <X className="h-4 w-4 text-[var(--coral)]" aria-hidden="true" />
              Limpiar filtros
            </button>
          )}
        </div>

        {/* Chips activos compactos en mobile cuando el panel está cerrado */}
        {!mobileFiltersOpen && activeChips.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 md:hidden">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--dim)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)]"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3 text-[var(--coral)]" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetFilters}
              className="px-1.5 py-1 text-[11px] font-bold text-[var(--coral)] underline"
            >
              Limpiar
            </button>
          </div>
        )}

        {/* Controles de filtro: colapsables en mobile, siempre visibles en desktop */}
        <div
          id="catalog-filter-controls"
          className={`${mobileFiltersOpen ? 'mt-3 block' : 'hidden'} md:mt-3 md:block`}
        >
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-2.5 lg:grid-cols-5">
            <select
              aria-label="Filtrar por categoría"
              value={category}
              onChange={(e) => setCategory(e.target.value as GameCategory | 'all')}
              className="game-input py-2 text-xs md:text-sm"
            >
              <option value="all">Categoría: todas</option>
              {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por edad"
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value as AgeGroup | 'all')}
              className="game-input py-2 text-xs md:text-sm"
            >
              <option value="all">Edad: todas</option>
              {Object.entries(AGE_GROUP_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por dificultad"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty | 'all')}
              className="game-input py-2 text-xs md:text-sm"
            >
              <option value="all">Dificultad: todas</option>
              {Object.entries(DIFFICULTY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por modalidad"
              value={modality}
              onChange={(e) => setModality(e.target.value as GameModality | 'all')}
              className="game-input py-2 text-xs md:text-sm"
            >
              <option value="all">Modalidad: todas</option>
              {Object.entries(MODALITY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por duración"
              value={duration}
              onChange={(e) => setDuration(e.target.value as DurationBucket | 'all')}
              className="game-input col-span-2 py-2 text-xs md:col-span-1 md:text-sm"
            >
              <option value="all">Duración: cualquiera</option>
              {Object.entries(DURATION_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 md:hidden">
            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-bold text-[var(--coral)]"
              >
                Limpiar todo
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="btn-gold py-1.5 px-4 text-xs"
            >
              Ver resultados ({filtered.length})
            </button>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between text-xs text-[var(--soft)] sm:text-sm">
        <p className="inline-flex items-center gap-1.5 font-semibold">
          <Filter className="h-4 w-4 text-[var(--gold2)] dark:text-[var(--gold)]" aria-hidden="true" />
          Mostrando <strong className="text-[var(--ink)]">{filtered.length}</strong> de{' '}
          {games.length} juegos
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[22px] border-2 border-dashed border-[var(--dash)] bg-[var(--panel)] p-10 text-center">
          <p className="text-lg font-extrabold text-[var(--ink)]">
            No encontramos juegos con esos filtros
          </p>
          <p className="mt-1 text-sm text-[var(--soft)]">
            Probá limpiar algún filtro o buscar con otra palabra clave.
          </p>
          <button type="button" onClick={resetFilters} className="btn-gold mt-5 text-sm">
            Ver todos los juegos
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {filtered.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  );
}
