import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasEngineAdapter } from '@/game-engine/adapters';
import {
  CONFORMANCE_ITEMS,
  canLaunch,
  evaluateConformance,
} from '@/game-engine/conformance';
import { getLaunchBlock } from '@/game-engine/launch-gate';
import type { DeclaredConformanceId, GameConformance, GameModule } from '@/game-engine/types';
import { gameRegistry } from '@/games/registry';
import { triviaBiblicaModule } from '@/games/trivia';

const ROOT = process.cwd();

const FULL: GameConformance = Object.fromEntries(
  CONFORMANCE_ITEMS.filter((i) => i.kind !== 'auto').map((i) => [
    i.id,
    { met: true, evidence: `Evidencia de ${i.id}` },
  ]),
) as GameConformance;

/** Un módulo que cumple todo: sirve de base para romper un ítem a la vez. */
const conformingModule: GameModule = {
  ...triviaBiblicaModule,
  isSampleData: false,
  coverImage: '/games/ejemplo.jpg',
  conformance: FULL,
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('Conformidad de juegos: la puerta final (docs/juegos/05)', () => {
  it('un módulo que cumple los 13 ítems se puede jugar', () => {
    const report = evaluateConformance(conformingModule);
    expect(report.total).toBe(13);
    expect(report.missing).toEqual([]);
    expect(canLaunch(conformingModule)).toMatchObject({ allowed: true, bypassed: false });
  });

  it('un módulo nuevo (conformance vacío) está bloqueado y lista todo lo declarable', () => {
    const fresh: GameModule = { ...conformingModule, conformance: {} };
    const decision = canLaunch(fresh);
    expect(decision.allowed).toBe(false);
    const declarable = CONFORMANCE_ITEMS.filter((i) => i.kind !== 'auto').map((i) => i.id);
    expect(decision.report.missing.map((m) => m.item.id)).toEqual(declarable);
  });

  it.each(CONFORMANCE_ITEMS.filter((i) => i.kind !== 'auto').map((i) => i.id))(
    'se bloquea si falta el ítem declarado "%s"',
    (id) => {
      const conformance = { ...FULL };
      delete conformance[id as DeclaredConformanceId];
      const decision = canLaunch({ ...conformingModule, conformance });
      expect(decision.allowed).toBe(false);
      expect(decision.report.missing.map((m) => m.item.id)).toEqual([id]);
    },
  );

  it('declarar un ítem como cumplido sin evidencia no lo cumple', () => {
    const decision = canLaunch({
      ...conformingModule,
      conformance: { ...FULL, bancoVerificado: { met: true, evidence: '   ' } },
    });
    expect(decision.allowed).toBe(false);
    expect(decision.report.missing[0]?.item.id).toBe('bancoVerificado');
  });

  it('los ítems automáticos bloquean: datos de prueba, sin portada y contrato inválido', () => {
    const sample = canLaunch({ ...conformingModule, isSampleData: true });
    expect(sample.report.missing.map((m) => m.item.id)).toEqual(['sinDatosDePrueba']);

    const noCover = canLaunch({ ...conformingModule, coverImage: undefined });
    expect(noCover.report.missing.map((m) => m.item.id)).toEqual(['portada']);

    const invalid = canLaunch({ ...conformingModule, minPlayers: 10, maxPlayers: 2 });
    expect(invalid.report.missing.map((m) => m.item.id)).toEqual(['registro']);
  });

  it('el estado del juego no desbloquea nada', () => {
    const published = canLaunch({ ...conformingModule, conformance: {}, status: 'publicado' });
    expect(published.allowed).toBe(false);
  });

  it('el desbloqueo de desarrollo funciona fuera de producción y se ignora en producción', () => {
    const blocked: GameModule = { ...conformingModule, conformance: {} };

    vi.stubEnv('NEXT_PUBLIC_DELAGAMES_ALLOW_NONCONFORMING', '1');
    expect(canLaunch(blocked)).toMatchObject({ allowed: true, bypassed: true });

    vi.stubEnv('NODE_ENV', 'production');
    expect(canLaunch(blocked)).toMatchObject({ allowed: false, bypassed: false });
  });

  it('el servidor bloquea con 403 a un borrador y con 404 a un juego inexistente', () => {
    expect(getLaunchBlock('trivia-biblica')).toMatchObject({ status: 403 });
    expect(getLaunchBlock('trivia-biblica')?.message).toContain('todavía no cumple');
    expect(getLaunchBlock('no-existe')).toMatchObject({ status: 404 });
  });
});

describe('Cada juego registrado: lo declarado tiene que ser cierto', () => {
  const games = gameRegistry.list(true);

  it('el servidor deja pasar a un juego si y solo si cumple los 13 ítems', () => {
    for (const game of games) {
      const complete = evaluateConformance(game).complete;
      expect(getLaunchBlock(game.id) === null, `${game.id}`).toBe(complete);
    }
  });

  it.each(games.map((g) => g.id))('"%s": toda evidencePath declarada existe en el repositorio', (id) => {
    const game = gameRegistry.getById(id)!;
    for (const [item, evidence] of Object.entries(game.conformance)) {
      if (evidence?.met && evidence.evidencePath) {
        const full = path.join(ROOT, evidence.evidencePath);
        expect(fs.existsSync(full), `${id}.${item} → ${evidence.evidencePath}`).toBe(true);
      }
    }
  });

  it.each(games.map((g) => g.id))('"%s": declarar el adaptador coincide con que exista en el motor', (id) => {
    const game = gameRegistry.getById(id)!;
    expect(Boolean(game.conformance.adaptador?.met), `${id}.adaptador`).toBe(hasEngineAdapter(id));
  });

  it.each(games.map((g) => g.id))('"%s": su documento vive en catalogo/<slug>.md si lo declara', (id) => {
    const game = gameRegistry.getById(id)!;
    const documento = game.conformance.documento;
    if (documento?.met) {
      expect(documento.evidencePath).toBe(`docs/juegos/catalogo/${game.slug}.md`);
    }
  });

  it.each(games.map((g) => g.id))(
    '"%s": si declara la pantalla de entrada, existe su componente propio',
    (id) => {
      const game = gameRegistry.getById(id)!;
      const entrada = game.conformance.pantallaEntrada;
      if (entrada?.met) {
        expect(entrada.evidencePath).toBe(`src/games/${game.slug}/EntryScreen.tsx`);
      }
    },
  );
});

describe('La documentación y el código dicen lo mismo', () => {
  it('el checklist documentado lista exactamente los 13 ítems del código', () => {
    const doc = fs.readFileSync(
      path.join(ROOT, 'docs/juegos/05-checklist-de-conformidad.md'),
      'utf-8',
    );
    for (const item of CONFORMANCE_ITEMS) {
      expect(doc, `falta ${item.id} en el documento`).toContain(`\`${item.id}\``);
    }
    expect(CONFORMANCE_ITEMS).toHaveLength(13);
  });
});
