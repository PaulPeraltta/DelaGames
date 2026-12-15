import { describe, expect, it } from 'vitest';
import {
  GameRegistryError,
  createGameRegistry,
  filterGames,
} from '@/game-engine/registry';
import { gameRegistry } from '@/games/registry';
import { triviaBiblicaModule } from '@/games/trivia';

describe('Registro de módulos y catálogo (§6 y §9.7)', () => {
  it('registra Mil Razones (en pruebas) y los 3 módulos MVP en borrador', () => {
    const all = gameRegistry.list(true);
    expect(all.map((g) => g.slug)).toEqual([
      'mil-razones',
      'trivia',
      'codigo-biblico',
      'verdadero-falso',
    ]);
    expect(gameRegistry.getBySlug('mil-razones')?.status).toBe('pruebas');
    expect(gameRegistry.getBySlug('mil-razones')?.isSampleData).toBe(false);
    expect(gameRegistry.list(false)).toHaveLength(0);
  });

  it('rechaza IDs o slugs duplicados y rangos inválidos', () => {
    expect(() =>
      createGameRegistry([triviaBiblicaModule, triviaBiblicaModule]),
    ).toThrow(GameRegistryError);

    expect(() =>
      createGameRegistry([
        {
          ...triviaBiblicaModule,
          slug: 'Trivia_Invalida',
        },
      ]),
    ).toThrow(GameRegistryError);

    expect(() =>
      createGameRegistry([
        {
          ...triviaBiblicaModule,
          minPlayers: 10,
          maxPlayers: 2,
        },
      ]),
    ).toThrow(GameRegistryError);
  });

  it('filtra por texto ignorando acentos, categoría, dificultad y duración', () => {
    const games = gameRegistry.list(true);

    expect(filterGames(games, { query: 'biblico' }).map((g) => g.slug)).toEqual([
      'mil-razones',
      'trivia',
      'codigo-biblico',
      'verdadero-falso',
    ]);
    expect(filterGames(games, { query: 'codigo' }).map((g) => g.slug)).toEqual([
      'codigo-biblico',
    ]);
    expect(filterGames(games, { duration: 'lt5' }).map((g) => g.slug)).toEqual([
      'mil-razones',
      'verdadero-falso',
    ]);
    expect(filterGames(games, { difficulty: 'facil' }).map((g) => g.slug)).toEqual([
      'verdadero-falso',
    ]);
    expect(filterGames(games, { category: 'logica_estrategia' }).map((g) => g.slug)).toEqual([
      'codigo-biblico',
    ]);
  });
});
