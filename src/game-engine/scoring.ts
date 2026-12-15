export interface SpeedScoreParams {
  basePoints: number;
  maxSpeedBonus: number;
  elapsedMs: number;
  durationMs: number;
  multiplier?: number;
}

export interface SpeedScoreResult {
  basePoints: number;
  speedBonus: number;
  multiplier: number;
  totalPoints: number;
}

/**
 * Fórmula común de puntaje por velocidad del Game Engine.
 * Mantiene compatibilidad exacta con Mil Razones:
 * base 100 + hasta 100 por rapidez, multiplicado por el factor de ronda (ej. x2 en ronda doble).
 */
export function calculateSpeedScore(params: SpeedScoreParams): SpeedScoreResult {
  const duration = Math.max(1, params.durationMs);
  const clampedElapsed = Math.min(Math.max(0, params.elapsedMs), duration);
  const ratio = 1 - clampedElapsed / duration;
  const speedBonus = Math.round(params.maxSpeedBonus * ratio);
  const multiplier = Math.max(1, params.multiplier ?? 1);
  const totalPoints = Math.round(params.basePoints + speedBonus) * multiplier;

  return {
    basePoints: params.basePoints,
    speedBonus,
    multiplier,
    totalPoints,
  };
}

export function calculateStreakBonus(streak: number, step = 25, maxBonus = 100): number {
  if (streak <= 1) return 0;
  return Math.min(maxBonus, (streak - 1) * step);
}
