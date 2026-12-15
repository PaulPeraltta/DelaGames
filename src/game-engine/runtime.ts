export type EnginePhase = 'activa' | 'revelada' | 'finalizada';

export interface EngineRoundBase {
  roundId: string;
  durationMs: number;
  multiplier: number;
}

export interface EvaluationContext {
  elapsedMs: number;
  durationMs: number;
  currentStreak: number;
}

export interface AnswerEvaluation {
  isCorrect: boolean;
  basePoints: number;
  speedBonus: number;
  multiplier: number;
  pointsAwarded: number;
  displayAnswer: string;
}

export interface GameEngineAdapter<
  TConfig extends Record<string, unknown> = Record<string, unknown>,
  TRound extends EngineRoundBase = EngineRoundBase,
  TAnswerPayload = unknown,
  TPublicPrompt = Record<string, unknown>,
  TReveal = Record<string, unknown>,
> {
  readonly gameId: string;
  readonly gameVersion: string;
  readonly isSampleBank: boolean;
  normalizeConfig(raw: Record<string, unknown>): TConfig;
  buildRounds(config: TConfig): TRound[];
  serializePublicPrompt(round: TRound): TPublicPrompt;
  evaluateAnswer(
    round: TRound,
    payload: TAnswerPayload,
    context: EvaluationContext,
  ): AnswerEvaluation;
  serializeReveal(round: TRound): TReveal;
}

export interface RoundHistoryEntry<TReveal = Record<string, unknown>> {
  roundIndex: number;
  roundId: string;
  submitted: boolean;
  submissionId: string | null;
  displayAnswer: string | null;
  isCorrect: boolean;
  pointsAwarded: number;
  elapsedMs: number | null;
  reveal: TReveal;
}

export interface EngineSession<
  TConfig extends Record<string, unknown> = Record<string, unknown>,
  TRound extends EngineRoundBase = EngineRoundBase,
  TReveal = Record<string, unknown>,
> {
  sessionId: string;
  gameId: string;
  gameVersion: string;
  isSampleBank: boolean;
  config: TConfig;
  rounds: readonly TRound[];
  roundIndex: number;
  phase: EnginePhase;
  roundStartedAtMs: number;
  roundRevealedAtMs: number | null;
  score: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  submissionsByRound: Map<string, RoundHistoryEntry<TReveal>>;
  history: RoundHistoryEntry<TReveal>[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface EngineSessionSnapshot<
  TPublicPrompt = Record<string, unknown>,
  TReveal = Record<string, unknown>,
> {
  sessionId: string;
  gameId: string;
  gameVersion: string;
  isSampleBank: boolean;
  phase: EnginePhase;
  roundIndex: number;
  totalRounds: number;
  roundId: string | null;
  roundDurationMs: number;
  remainingMs: number;
  score: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  prompt: TPublicPrompt | null;
  /** Estrictamente null mientras phase === 'activa' (cero filtración de respuestas). */
  reveal: TReveal | null;
  lastResult: {
    submitted: boolean;
    displayAnswer: string | null;
    isCorrect: boolean;
    pointsAwarded: number;
    elapsedMs: number | null;
  } | null;
  history: readonly RoundHistoryEntry<TReveal>[];
  serverTimeMs: number;
}

export class GameEngineError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'GameEngineError';
    this.statusCode = statusCode;
  }
}

export interface SubmitAnswerInput<TAnswerPayload = unknown> {
  roundId: string;
  submissionId: string;
  payload: TAnswerPayload;
}

export interface SubmitAnswerOutput<
  TPublicPrompt = Record<string, unknown>,
  TReveal = Record<string, unknown>,
> {
  idempotentReplay: boolean;
  result: RoundHistoryEntry<TReveal>;
  snapshot: EngineSessionSnapshot<TPublicPrompt, TReveal>;
}

/** Margen técnico reducido para compensar latencia de red en envíos al límite. */
const SERVER_GRACE_MS = 400;

export function createEngineSession<
  TConfig extends Record<string, unknown>,
  TRound extends EngineRoundBase,
  TAnswerPayload,
  TPublicPrompt,
  TReveal,
>(
  adapter: GameEngineAdapter<TConfig, TRound, TAnswerPayload, TPublicPrompt, TReveal>,
  options: { sessionId: string; rawConfig?: Record<string, unknown> },
  nowMs = Date.now(),
): EngineSession<TConfig, TRound, TReveal> {
  const config = adapter.normalizeConfig(options.rawConfig ?? {});
  const rounds = adapter.buildRounds(config);

  if (rounds.length === 0) {
    throw new GameEngineError(`El juego '${adapter.gameId}' no generó rondas válidas.`, 500);
  }

  return {
    sessionId: options.sessionId,
    gameId: adapter.gameId,
    gameVersion: adapter.gameVersion,
    isSampleBank: adapter.isSampleBank,
    config,
    rounds,
    roundIndex: 0,
    phase: 'activa',
    roundStartedAtMs: nowMs,
    roundRevealedAtMs: null,
    score: 0,
    streak: 0,
    bestStreak: 0,
    correctCount: 0,
    submissionsByRound: new Map(),
    history: [],
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
  };
}

function recordUnansweredReveal<
  TConfig extends Record<string, unknown>,
  TRound extends EngineRoundBase,
  TAnswerPayload,
  TPublicPrompt,
  TReveal,
>(
  session: EngineSession<TConfig, TRound, TReveal>,
  adapter: GameEngineAdapter<TConfig, TRound, TAnswerPayload, TPublicPrompt, TReveal>,
  nowMs: number,
): void {
  const round = session.rounds[session.roundIndex];
  if (!round) return;

  if (!session.submissionsByRound.has(round.roundId)) {
    session.streak = 0;
    const entry: RoundHistoryEntry<TReveal> = {
      roundIndex: session.roundIndex,
      roundId: round.roundId,
      submitted: false,
      submissionId: null,
      displayAnswer: null,
      isCorrect: false,
      pointsAwarded: 0,
      elapsedMs: null,
      reveal: adapter.serializeReveal(round),
    };
    session.submissionsByRound.set(round.roundId, entry);
    session.history.push(entry);
  }

  session.phase = 'revelada';
  session.roundRevealedAtMs = nowMs;
  session.updatedAtMs = nowMs;
}

function syncClock<
  TConfig extends Record<string, unknown>,
  TRound extends EngineRoundBase,
  TAnswerPayload,
  TPublicPrompt,
  TReveal,
>(
  session: EngineSession<TConfig, TRound, TReveal>,
  adapter: GameEngineAdapter<TConfig, TRound, TAnswerPayload, TPublicPrompt, TReveal>,
  nowMs: number,
): void {
  if (session.phase !== 'activa') return;
  const round = session.rounds[session.roundIndex];
  if (!round) return;

  const elapsed = nowMs - session.roundStartedAtMs;
  if (elapsed >= round.durationMs) {
    recordUnansweredReveal(session, adapter, nowMs);
  }
}

export function getEngineSnapshot<
  TConfig extends Record<string, unknown>,
  TRound extends EngineRoundBase,
  TAnswerPayload,
  TPublicPrompt,
  TReveal,
>(
  session: EngineSession<TConfig, TRound, TReveal>,
  adapter: GameEngineAdapter<TConfig, TRound, TAnswerPayload, TPublicPrompt, TReveal>,
  nowMs = Date.now(),
): EngineSessionSnapshot<TPublicPrompt, TReveal> {
  syncClock(session, adapter, nowMs);

  const round =
    session.phase === 'finalizada' ? undefined : session.rounds[session.roundIndex];
  const remainingMs =
    session.phase === 'activa' && round
      ? Math.max(0, round.durationMs - (nowMs - session.roundStartedAtMs))
      : 0;

  const currentEntry = round ? session.submissionsByRound.get(round.roundId) ?? null : null;

  return {
    sessionId: session.sessionId,
    gameId: session.gameId,
    gameVersion: session.gameVersion,
    isSampleBank: session.isSampleBank,
    phase: session.phase,
    roundIndex: session.roundIndex,
    totalRounds: session.rounds.length,
    roundId: round ? round.roundId : null,
    roundDurationMs: round ? round.durationMs : 0,
    remainingMs,
    score: session.score,
    streak: session.streak,
    bestStreak: session.bestStreak,
    correctCount: session.correctCount,
    prompt: round ? adapter.serializePublicPrompt(round) : null,
    // Invariante de seguridad: jamás revelar respuesta durante fase activa
    reveal: session.phase === 'revelada' && round ? adapter.serializeReveal(round) : null,
    lastResult:
      session.phase === 'revelada' && currentEntry
        ? {
            submitted: currentEntry.submitted,
            displayAnswer: currentEntry.displayAnswer,
            isCorrect: currentEntry.isCorrect,
            pointsAwarded: currentEntry.pointsAwarded,
            elapsedMs: currentEntry.elapsedMs,
          }
        : null,
    history: session.phase === 'finalizada' ? [...session.history] : [],
    serverTimeMs: nowMs,
  };
}

export function submitEngineAnswer<
  TConfig extends Record<string, unknown>,
  TRound extends EngineRoundBase,
  TAnswerPayload,
  TPublicPrompt,
  TReveal,
>(
  session: EngineSession<TConfig, TRound, TReveal>,
  adapter: GameEngineAdapter<TConfig, TRound, TAnswerPayload, TPublicPrompt, TReveal>,
  input: SubmitAnswerInput<TAnswerPayload>,
  nowMs = Date.now(),
): SubmitAnswerOutput<TPublicPrompt, TReveal> {
  if (!input.roundId || !input.submissionId) {
    throw new GameEngineError('Faltan roundId o submissionId.', 400);
  }

  // Idempotencia: si ya procesamos exactamente este submissionId para esta ronda, devolvemos el mismo resultado
  const existing = session.submissionsByRound.get(input.roundId);
  if (existing) {
    if (existing.submissionId === input.submissionId) {
      return {
        idempotentReplay: true,
        result: existing,
        snapshot: getEngineSnapshot(session, adapter, nowMs),
      };
    }
    throw new GameEngineError('Esta ronda ya fue respondida.', 409);
  }

  const round = session.rounds[session.roundIndex];
  if (!round || session.phase !== 'activa' || round.roundId !== input.roundId) {
    throw new GameEngineError('La ronda no está activa o no coincide.', 409);
  }

  const elapsedMs = Math.max(0, nowMs - session.roundStartedAtMs);
  if (elapsedMs > round.durationMs + SERVER_GRACE_MS) {
    recordUnansweredReveal(session, adapter, nowMs);
    throw new GameEngineError('Se terminó el tiempo de esta ronda.', 409);
  }

  const clampedElapsedMs = Math.min(elapsedMs, round.durationMs);
  const evaluation = adapter.evaluateAnswer(round, input.payload, {
    elapsedMs: clampedElapsedMs,
    durationMs: round.durationMs,
    currentStreak: session.streak,
  });

  if (evaluation.isCorrect) {
    session.score += evaluation.pointsAwarded;
    session.streak += 1;
    session.correctCount += 1;
    if (session.streak > session.bestStreak) {
      session.bestStreak = session.streak;
    }
  } else {
    session.streak = 0;
  }

  const entry: RoundHistoryEntry<TReveal> = {
    roundIndex: session.roundIndex,
    roundId: round.roundId,
    submitted: true,
    submissionId: input.submissionId,
    displayAnswer: evaluation.displayAnswer,
    isCorrect: evaluation.isCorrect,
    pointsAwarded: evaluation.pointsAwarded,
    elapsedMs: Math.round(clampedElapsedMs),
    reveal: adapter.serializeReveal(round),
  };

  session.submissionsByRound.set(round.roundId, entry);
  session.history.push(entry);
  session.phase = 'revelada';
  session.roundRevealedAtMs = nowMs;
  session.updatedAtMs = nowMs;

  return {
    idempotentReplay: false,
    result: entry,
    snapshot: getEngineSnapshot(session, adapter, nowMs),
  };
}

export function revealEngineRound<
  TConfig extends Record<string, unknown>,
  TRound extends EngineRoundBase,
  TAnswerPayload,
  TPublicPrompt,
  TReveal,
>(
  session: EngineSession<TConfig, TRound, TReveal>,
  adapter: GameEngineAdapter<TConfig, TRound, TAnswerPayload, TPublicPrompt, TReveal>,
  nowMs = Date.now(),
): EngineSessionSnapshot<TPublicPrompt, TReveal> {
  if (session.phase === 'activa') {
    recordUnansweredReveal(session, adapter, nowMs);
  }
  return getEngineSnapshot(session, adapter, nowMs);
}

export function advanceEngineRound<
  TConfig extends Record<string, unknown>,
  TRound extends EngineRoundBase,
  TAnswerPayload,
  TPublicPrompt,
  TReveal,
>(
  session: EngineSession<TConfig, TRound, TReveal>,
  adapter: GameEngineAdapter<TConfig, TRound, TAnswerPayload, TPublicPrompt, TReveal>,
  nowMs = Date.now(),
): EngineSessionSnapshot<TPublicPrompt, TReveal> {
  syncClock(session, adapter, nowMs);

  if (session.phase === 'activa') {
    throw new GameEngineError('Primero debe revelarse la ronda actual.', 409);
  }

  if (session.phase === 'finalizada') {
    return getEngineSnapshot(session, adapter, nowMs);
  }

  const nextIndex = session.roundIndex + 1;
  if (nextIndex >= session.rounds.length) {
    session.roundIndex = session.rounds.length;
    session.phase = 'finalizada';
    session.updatedAtMs = nowMs;
  } else {
    session.roundIndex = nextIndex;
    session.phase = 'activa';
    session.roundStartedAtMs = nowMs;
    session.roundRevealedAtMs = null;
    session.updatedAtMs = nowMs;
  }

  return getEngineSnapshot(session, adapter, nowMs);
}
