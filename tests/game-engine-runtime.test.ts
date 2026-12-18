import { describe, expect, it } from 'vitest';
import {
  GameEngineError,
  advanceEngineRound,
  createEngineSession,
  getEngineSnapshot,
  revealEngineRound,
  submitEngineAnswer,
} from '@/game-engine/runtime';
import { milRazonesAdapter } from '@/games/mil-razones/adapter';
import { MIL_RAZONES_FINAL, MIL_RAZONES_POOL, normalizeWord } from '@/games/mil-razones/questions';

describe('Game Engine autoritativo + adaptador Mil Razones (docs/juegos/02-motor-de-juego.md)', () => {
  it('normaliza palabras ignorando mayúsculas, tildes y símbolos', () => {
    expect(normalizeWord('  Provisión! ')).toBe('PROVISION');
    expect(normalizeWord('Éxodo')).toBe('EXODO');
    expect(normalizeWord('mi-se-ri-cor-dia')).toBe('MISERICORDIA');
  });

  it('NUNCA filtra la respuesta correcta ni el versículo mientras la ronda está activa', () => {
    const t0 = 1_000_000;
    const session = createEngineSession(
      milRazonesAdapter,
      { sessionId: 'sess-sec', rawConfig: { rounds: 6, secondsPerRound: 25 } },
      t0,
    );

    const snap = getEngineSnapshot(session, milRazonesAdapter, t0 + 1000);
    expect(snap.phase).toBe('activa');
    expect(snap.reveal).toBeNull();
    expect(snap.lastResult).toBeNull();
    expect(snap.history).toEqual([]);

    const serialized = JSON.stringify(snap);
    expect(serialized).not.toContain('SANIDAD');
    expect(serialized).not.toContain('Éxodo 15:26');
    expect(serialized).not.toContain('Yo soy Jehová tu sanador.');
  });

  it('garantiza idempotencia por submissionId y rechaza un segundo envío distinto', () => {
    const t0 = 2_000_000;
    const session = createEngineSession(
      milRazonesAdapter,
      { sessionId: 'sess-idem', rawConfig: { rounds: 6, secondsPerRound: 25 } },
      t0,
    );
    const active = getEngineSnapshot(session, milRazonesAdapter, t0);
    const roundId = active.roundId!;

    const first = submitEngineAnswer(
      session,
      milRazonesAdapter,
      { roundId, submissionId: 'sub-1', payload: { text: 'sanidad' } },
      t0 + 5_000, // 20% del tiempo consumido -> 100 + 80 = 180 pts
    );

    expect(first.idempotentReplay).toBe(false);
    expect(first.result.isCorrect).toBe(true);
    expect(first.result.pointsAwarded).toBe(180);
    expect(first.snapshot.score).toBe(180);
    expect(first.snapshot.phase).toBe('revelada');
    expect(first.snapshot.reveal?.word).toBe('SANIDAD');

    // Reenvío exacto del mismo submissionId no duplica puntaje ni racha
    const replay = submitEngineAnswer(
      session,
      milRazonesAdapter,
      { roundId, submissionId: 'sub-1', payload: { text: 'sanidad' } },
      t0 + 6_000,
    );
    expect(replay.idempotentReplay).toBe(true);
    expect(replay.snapshot.score).toBe(180);
    expect(replay.snapshot.streak).toBe(1);

    // Envío con otro submissionId en la misma ronda es rechazado
    expect(() =>
      submitEngineAnswer(
        session,
        milRazonesAdapter,
        { roundId, submissionId: 'sub-2', payload: { text: 'SANIDAD' } },
        t0 + 7_000,
      ),
    ).toThrow(GameEngineError);
  });

  it('auto-revela al expirar el reloj y rechaza respuestas fuera de tiempo', () => {
    const t0 = 3_000_000;
    const session = createEngineSession(
      milRazonesAdapter,
      { sessionId: 'sess-timeout', rawConfig: { rounds: 6, secondsPerRound: 20 } },
      t0,
    );
    const roundId = getEngineSnapshot(session, milRazonesAdapter, t0).roundId!;

    expect(() =>
      submitEngineAnswer(
        session,
        milRazonesAdapter,
        { roundId, submissionId: 'late-1', payload: { text: 'SANIDAD' } },
        t0 + 25_000,
      ),
    ).toThrow(GameEngineError);

    const after = getEngineSnapshot(session, milRazonesAdapter, t0 + 25_000);
    expect(after.phase).toBe('revelada');
    expect(after.score).toBe(0);
    expect(after.reveal?.word).toBe('SANIDAD');
  });

  it('recorre una partida completa de 6 rondas aplicando ×2 en la ronda doble final', () => {
    let now = 4_000_000;
    const session = createEngineSession(
      milRazonesAdapter,
      { sessionId: 'sess-full', rawConfig: { rounds: 6, secondsPerRound: 25 } },
      now,
    );

    const expectedWords = [
      ...MIL_RAZONES_POOL.slice(0, 5).map((q) => q.word),
      MIL_RAZONES_FINAL.word,
    ];

    for (let i = 0; i < expectedWords.length; i++) {
      const snap = getEngineSnapshot(session, milRazonesAdapter, now);
      expect(snap.phase).toBe('activa');
      expect(snap.roundIndex).toBe(i);

      if (i === 5) {
        // Ronda doble final (MISERICORDIA) respondida a la mitad del tiempo (12.5s):
        // (100 + 50) * 2 = 300 pts
        const out = submitEngineAnswer(
          session,
          milRazonesAdapter,
          { roundId: snap.roundId!, submissionId: `sub-${i}`, payload: { text: 'misericordia' } },
          now + 12_500,
        );
        expect(out.result.pointsAwarded).toBe(300);
        expect(out.snapshot.reveal?.isDoubleRound).toBe(true);
      } else {
        // Responder correctamente con tilde omitida o revelar en la ronda 2
        if (i === 2) {
          const rev = revealEngineRound(session, milRazonesAdapter, now + 4_000);
          expect(rev.phase).toBe('revelada');
          expect(rev.lastResult?.submitted).toBe(false);
        } else {
          submitEngineAnswer(
            session,
            milRazonesAdapter,
            {
              roundId: snap.roundId!,
              submissionId: `sub-${i}`,
              payload: { text: normalizeWord(expectedWords[i]!) },
            },
            now + 5_000,
          );
        }
      }

      now += 15_000;
      advanceEngineRound(session, milRazonesAdapter, now);
    }

    const finalSnap = getEngineSnapshot(session, milRazonesAdapter, now);
    expect(finalSnap.phase).toBe('finalizada');
    expect(finalSnap.correctCount).toBe(5);
    expect(finalSnap.history).toHaveLength(6);
    expect(finalSnap.score).toBe(4 * 180 + 300);
  });
});
