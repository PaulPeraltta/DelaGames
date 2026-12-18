import { GameRegistryError, validateGameModule } from './registry';
import type { ConformanceItemId, GameModule } from './types';

/**
 * Checklist de conformidad de un juego. Fuente: docs/juegos/05-checklist-de-conformidad.md.
 * Un juego NO se puede jugar hasta cumplir todos los ítems.
 */
export type ConformanceKind = 'auto' | 'declarado' | 'humano';

export interface ConformanceItem {
  id: ConformanceItemId;
  number: number;
  kind: ConformanceKind;
  label: string;
}

export const CONFORMANCE_ITEMS: readonly ConformanceItem[] = [
  { id: 'registro', number: 1, kind: 'auto', label: 'Módulo registrado con contrato válido' },
  { id: 'adaptador', number: 2, kind: 'declarado', label: 'Adaptador del motor registrado' },
  { id: 'documento', number: 3, kind: 'declarado', label: 'Documento propio del juego' },
  { id: 'portada', number: 4, kind: 'auto', label: 'Portada declarada' },
  { id: 'pantallaEntrada', number: 5, kind: 'declarado', label: 'Pantalla de entrada propia con sus modos y su estética' },
  { id: 'sinFiltrarRespuestas', number: 6, kind: 'declarado', label: 'La respuesta no llega al cliente antes de revelar' },
  { id: 'idempotencia', number: 7, kind: 'declarado', label: 'Envíos idempotentes por submissionId' },
  { id: 'versionCongelada', number: 8, kind: 'declarado', label: 'Versión de configuración y banco congelada al iniciar' },
  { id: 'pruebasMotor', number: 9, kind: 'declarado', label: 'Pruebas de puntaje, expiración y ciclo completo' },
  { id: 'pruebasEmpateReconexion', number: 10, kind: 'declarado', label: 'Pruebas de empate y reconexión' },
  { id: 'bancoVerificado', number: 11, kind: 'humano', label: 'Banco de contenido verificado (referencias y licencias)' },
  { id: 'pruebasResponsive', number: 12, kind: 'humano', label: 'Pruebas responsive y accesibilidad (Android, iPhone, PC)' },
  { id: 'sinDatosDePrueba', number: 13, kind: 'auto', label: 'Sin datos de prueba' },
];

export interface ConformanceResult {
  item: ConformanceItem;
  ok: boolean;
  detail: string;
}

export interface ConformanceReport {
  results: readonly ConformanceResult[];
  missing: readonly ConformanceResult[];
  total: number;
  complete: boolean;
}

function checkAuto(item: ConformanceItem, mod: GameModule): ConformanceResult {
  switch (item.id) {
    case 'registro':
      try {
        validateGameModule(mod);
        return { item, ok: true, detail: 'Contrato válido' };
      } catch (err) {
        const message = err instanceof GameRegistryError ? err.message : 'Contrato inválido';
        return { item, ok: false, detail: message };
      }
    case 'portada':
      return mod.coverImage?.trim()
        ? { item, ok: true, detail: mod.coverImage }
        : { item, ok: false, detail: 'Falta coverImage' };
    case 'sinDatosDePrueba':
      return mod.isSampleData
        ? { item, ok: false, detail: 'El módulo está marcado como datos de prueba' }
        : { item, ok: true, detail: 'Sin datos de prueba' };
    default:
      return { item, ok: false, detail: 'Ítem automático desconocido' };
  }
}

function checkDeclared(item: ConformanceItem, mod: GameModule): ConformanceResult {
  const declared = (mod.conformance as Partial<Record<ConformanceItemId, { met: boolean; evidence: string }>>)[
    item.id
  ];
  if (!declared) {
    return { item, ok: false, detail: 'No declarado' };
  }
  if (!declared.met) {
    return { item, ok: false, detail: declared.evidence || 'Pendiente' };
  }
  if (!declared.evidence.trim()) {
    return { item, ok: false, detail: 'Declarado como cumplido pero sin evidencia' };
  }
  return { item, ok: true, detail: declared.evidence };
}

/** Evalúa los 13 ítems. Solo depende del módulo (apto para servidor y cliente). */
export function evaluateConformance(mod: GameModule): ConformanceReport {
  const results = CONFORMANCE_ITEMS.map((item) =>
    item.kind === 'auto' ? checkAuto(item, mod) : checkDeclared(item, mod),
  );
  const missing = results.filter((r) => !r.ok);
  return { results, missing, total: results.length, complete: missing.length === 0 };
}

/**
 * Solo en desarrollo (nunca en producción) permite probar un juego que aún no cumple.
 * Ver docs/juegos/05-checklist-de-conformidad.md.
 */
export function isConformanceBypassActive(): boolean {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.NEXT_PUBLIC_DELAGAMES_ALLOW_NONCONFORMING === '1'
  );
}

export interface LaunchDecision {
  allowed: boolean;
  /** `true` si se permite solo por la variable de desarrollo y el juego NO cumple. */
  bypassed: boolean;
  report: ConformanceReport;
}

export function canLaunch(mod: GameModule): LaunchDecision {
  const report = evaluateConformance(mod);
  if (report.complete) {
    return { allowed: true, bypassed: false, report };
  }
  if (isConformanceBypassActive()) {
    return { allowed: true, bypassed: true, report };
  }
  return { allowed: false, bypassed: false, report };
}

/** Texto corto con lo que falta, para mensajes de error y de interfaz. */
export function describeMissing(report: ConformanceReport): string {
  if (report.complete) return '';
  return report.missing.map((m) => `${m.item.number}. ${m.item.label}`).join(' · ');
}
