import { gameRegistry } from '@/games/registry';
import { canLaunch, describeMissing } from './conformance';

export interface LaunchBlock {
  status: 403 | 404;
  message: string;
}

/**
 * Control de servidor: un juego que no cumple el checklist de conformidad no puede
 * crear partidas ni salas. Devuelve `null` si se puede jugar.
 * Ver docs/juegos/05-checklist-de-conformidad.md.
 */
export function getLaunchBlock(gameId: string): LaunchBlock | null {
  const mod = gameRegistry.getById(gameId);
  if (!mod) {
    return { status: 404, message: `El juego '${gameId || 'desconocido'}' no existe.` };
  }
  const decision = canLaunch(mod);
  if (decision.allowed) return null;
  return {
    status: 403,
    message: `«${mod.name}» todavía no cumple los requisitos para jugarse (${decision.report.missing.length} pendientes): ${describeMissing(decision.report)}.`,
  };
}
