import type { GameEngineAdapter } from './runtime';
import { milRazonesAdapter } from '@/games/mil-razones/adapter';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ADAPTERS: Record<string, GameEngineAdapter<any, any, any, any, any>> = {
  [milRazonesAdapter.gameId]: milRazonesAdapter,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getEngineAdapter(gameId: string): GameEngineAdapter<any, any, any, any, any> | undefined {
  return ADAPTERS[gameId];
}

export function hasEngineAdapter(gameId: string): boolean {
  return Boolean(ADAPTERS[gameId]);
}

export function listPlayableGameIds(): string[] {
  return Object.keys(ADAPTERS);
}
