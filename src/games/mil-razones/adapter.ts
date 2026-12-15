import type {
  AnswerEvaluation,
  EngineRoundBase,
  EvaluationContext,
  GameEngineAdapter,
} from '@/game-engine/runtime';
import { calculateSpeedScore } from '@/game-engine/scoring';
import {
  MIL_RAZONES_FINAL,
  MIL_RAZONES_POOL,
  normalizeWord,
  type MilRazonesItem,
} from './questions';

export interface MilRazonesConfig extends Record<string, unknown> {
  rounds: 6 | 12 | 16;
  secondsPerRound: number;
}

export interface MilRazonesRound extends EngineRoundBase {
  item: MilRazonesItem;
}

export interface MilRazonesAnswerPayload {
  text: string;
}

export interface MilRazonesPublicPrompt {
  category: MilRazonesItem['category'];
  prompt: string;
  hint: string;
  slots: number;
  isDoubleRound: boolean;
}

export interface MilRazonesReveal {
  word: string;
  reference: string;
  verse: string;
  isDoubleRound: boolean;
}

export const milRazonesAdapter: GameEngineAdapter<
  MilRazonesConfig,
  MilRazonesRound,
  MilRazonesAnswerPayload,
  MilRazonesPublicPrompt,
  MilRazonesReveal
> = {
  gameId: 'mil-razones',
  gameVersion: '1.0.0',
  isSampleBank: false,

  normalizeConfig(raw) {
    const rawRounds = Number(raw.rounds);
    const rounds: 6 | 12 | 16 = rawRounds === 12 ? 12 : rawRounds === 16 ? 16 : 6;
    const rawSec = Number(raw.secondsPerRound);
    const secondsPerRound = Number.isFinite(rawSec)
      ? Math.min(45, Math.max(15, Math.round(rawSec)))
      : 25;
    return { rounds, secondsPerRound };
  },

  buildRounds(config) {
    const selected = [...MIL_RAZONES_POOL.slice(0, config.rounds - 1), MIL_RAZONES_FINAL];
    const durationMs = config.secondsPerRound * 1000;

    return selected.map((item, idx) => ({
      roundId: `${item.id}-r${idx + 1}`,
      durationMs,
      multiplier: item.isDouble ? 2 : 1,
      item,
    }));
  },

  serializePublicPrompt(round) {
    return {
      category: round.item.category,
      prompt: round.item.prompt,
      hint: round.item.hint,
      slots: normalizeWord(round.item.word).length,
      isDoubleRound: Boolean(round.item.isDouble),
    };
  },

  evaluateAnswer(
    round,
    payload,
    context: EvaluationContext,
  ): AnswerEvaluation {
    const rawText =
      payload && typeof payload.text === 'string' ? payload.text.trim().slice(0, 30) : '';
    const isCorrect =
      rawText.length > 0 && normalizeWord(rawText) === normalizeWord(round.item.word);

    if (!isCorrect) {
      return {
        isCorrect: false,
        basePoints: 0,
        speedBonus: 0,
        multiplier: round.multiplier,
        pointsAwarded: 0,
        displayAnswer: rawText,
      };
    }

    const score = calculateSpeedScore({
      basePoints: 100,
      maxSpeedBonus: 100,
      elapsedMs: context.elapsedMs,
      durationMs: context.durationMs,
      multiplier: round.multiplier,
    });

    return {
      isCorrect: true,
      basePoints: score.basePoints,
      speedBonus: score.speedBonus,
      multiplier: score.multiplier,
      pointsAwarded: score.totalPoints,
      displayAnswer: rawText,
    };
  },

  serializeReveal(round) {
    return {
      word: round.item.word,
      reference: round.item.reference,
      verse: round.item.verse,
      isDoubleRound: Boolean(round.item.isDouble),
    };
  },
};
