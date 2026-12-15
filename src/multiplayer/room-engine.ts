import type { EngineRoundBase, GameEngineAdapter } from '@/game-engine/runtime';
import { DEFAULT_AVATAR_KEY, isValidAvatarKey } from '@/auth/avatars';
import { validateNickname } from '@/auth/profile-validation';
import type { GameModality } from '@/types/domain';
import { transitionRoomState } from './state-machine';
import type { RoomState, RoomVisibility } from './types';

export const COUNTDOWN_MS = 3_000;
export const REVEAL_PAUSE_MS = 10_000;
export const ACTIVE_PLAYER_WINDOW_MS = 12_000;
export const ALL_ANSWERED_BUFFER_MS = 3_000;
const SERVER_GRACE_MS = 400;

export interface RoomTeam {
  id: string;
  name: string;
  color: 'gold' | 'mint';
}

export const DEFAULT_TEAMS: readonly RoomTeam[] = [
  { id: 'dorado', name: 'Equipo Dorado', color: 'gold' },
  { id: 'menta', name: 'Equipo Menta', color: 'mint' },
];

export interface ParticipantRoundAnswer {
  roundId: string;
  submissionId: string;
  displayAnswer: string;
  isCorrect: boolean;
  pointsAwarded: number;
  elapsedMs: number;
}

export interface RoomParticipant {
  participantId: string;
  token: string;
  nickname: string;
  avatarKey: string;
  teamId: string | null;
  score: number;
  streak: number;
  joinedAtMs: number;
  lastSeenMs: number;
  answersByRound: Map<string, ParticipantRoundAnswer>;
}

export interface LiveRoom<
  TConfig extends Record<string, unknown> = Record<string, unknown>,
  TRound extends EngineRoundBase = EngineRoundBase,
> {
  roomId: string;
  code: string;
  gameId: string;
  gameVersion: string;
  modality: GameModality;
  visibility: RoomVisibility;
  hostNickname: string;
  hostToken: string;
  maxPlayers: number;
  teamsEnabled: boolean;
  teams: readonly RoomTeam[];
  isLocked: boolean;
  config: TConfig;
  rounds: readonly TRound[];
  state: RoomState;
  countdownEndsAtMs: number | null;
  roundIndex: number;
  roundPhase: 'esperando' | 'activa' | 'revelada';
  roundStartedAtMs: number;
  roundRevealedAtMs: number | null;
  pausedRemainingMs: number | null;
  participants: Map<string, RoomParticipant>;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface RankedPlayer {
  participantId: string;
  nickname: string;
  avatarKey: string;
  teamId: string | null;
  score: number;
  pos: number;
  connected: boolean;
  answeredCurrent: boolean;
}

export interface RankedTeam {
  id: string;
  name: string;
  color: 'gold' | 'mint';
  score: number;
  members: number;
  pos: number;
}

export interface HostResponseItem {
  participantId: string;
  nickname: string;
  teamId: string | null;
  answer: string;
  isCorrect: boolean;
  pointsAwarded: number;
  elapsedSec: number;
}

export interface LiveRoomSnapshot<
  TPublicPrompt = Record<string, unknown>,
  TReveal = Record<string, unknown>,
> {
  code: string;
  gameId: string;
  gameVersion: string;
  modality: GameModality;
  visibility: RoomVisibility;
  hostNickname: string;
  state: RoomState;
  isLocked: boolean;
  maxPlayers: number;
  teamsEnabled: boolean;
  roundIndex: number;
  totalRounds: number;
  roundId: string | null;
  roundPhase: 'esperando' | 'activa' | 'revelada';
  roundDurationMs: number;
  remainingMs: number;
  nextInMs: number | null;
  countdownMs: number | null;
  prompt: TPublicPrompt | null;
  /** Estrictamente null fuera de fase revelada (cero filtración de respuestas). */
  reveal: TReveal | null;
  players: RankedPlayer[];
  teams: RankedTeam[];
  answeredCount: number;
  viewerRole: 'host' | 'player' | 'spectator';
  me: {
    participantId: string;
    nickname: string;
    avatarKey: string;
    teamId: string | null;
    score: number;
    submitted: boolean;
    feedback: {
      isCorrect: boolean;
      pointsAwarded: number;
      displayAnswer: string;
    } | null;
  } | null;
  /** Solo visible para el anfitrión durante partida/revelación. */
  responses: HostResponseItem[] | null;
  serverTimeMs: number;
}

export class RoomError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'RoomError';
    this.statusCode = statusCode;
  }
}

export type HostAction =
  | { action: 'start' }
  | { action: 'pause' }
  | { action: 'resume' }
  | { action: 'reveal' }
  | { action: 'next' }
  | { action: 'reset' }
  | { action: 'clear' }
  | { action: 'lock' }
  | { action: 'unlock' }
  | { action: 'cancel' }
  | { action: 'kick'; participantId: string };

export function createLiveRoom<
  TConfig extends Record<string, unknown>,
  TRound extends EngineRoundBase,
  TAnswerPayload,
  TPublicPrompt,
  TReveal,
>(
  adapter: GameEngineAdapter<TConfig, TRound, TAnswerPayload, TPublicPrompt, TReveal>,
  options: {
    roomId: string;
    code: string;
    hostToken: string;
    hostNickname?: string;
    modality?: GameModality;
    visibility?: RoomVisibility;
    maxPlayers?: number;
    teamsEnabled?: boolean;
    rawConfig?: Record<string, unknown>;
  },
  nowMs = Date.now(),
): LiveRoom<TConfig, TRound> {
  const config = adapter.normalizeConfig(options.rawConfig ?? {});
  const rounds = adapter.buildRounds(config);
  const modality = options.modality ?? 'proyeccion_celulares';
  const teamsEnabled =
    options.teamsEnabled ??
    (modality === 'equipos_multidispositivo' || modality === 'equipos_un_dispositivo');
  const maxPlayers = Math.min(100, Math.max(2, Math.round(options.maxPlayers ?? 100)));

  return {
    roomId: options.roomId,
    code: options.code,
    gameId: adapter.gameId,
    gameVersion: adapter.gameVersion,
    modality,
    visibility: options.visibility ?? 'privada',
    hostNickname: (options.hostNickname?.trim() || 'Anfitrión').slice(0, 25),
    hostToken: options.hostToken,
    maxPlayers,
    teamsEnabled,
    teams: teamsEnabled ? DEFAULT_TEAMS : [],
    isLocked: false,
    config,
    rounds,
    state: 'espera',
    countdownEndsAtMs: null,
    roundIndex: -1,
    roundPhase: 'esperando',
    roundStartedAtMs: 0,
    roundRevealedAtMs: null,
    pausedRemainingMs: null,
    participants: new Map(),
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
  };
}

function pickBalancedTeamId(room: LiveRoom): string | null {
  if (!room.teamsEnabled || room.teams.length === 0) return null;
  const counts = new Map<string, number>(room.teams.map((t) => [t.id, 0]));
  for (const p of room.participants.values()) {
    if (p.teamId && counts.has(p.teamId)) {
      counts.set(p.teamId, (counts.get(p.teamId) ?? 0) + 1);
    }
  }
  let chosen = room.teams[0]!.id;
  let minCount = Number.POSITIVE_INFINITY;
  for (const team of room.teams) {
    const c = counts.get(team.id) ?? 0;
    if (c < minCount) {
      minCount = c;
      chosen = team.id;
    }
  }
  return chosen;
}

export function tickLiveRoom(room: LiveRoom, nowMs = Date.now()): void {
  if (room.state === 'cuenta_regresiva' && room.countdownEndsAtMs !== null) {
    if (nowMs >= room.countdownEndsAtMs) {
      room.state = transitionRoomState('cuenta_regresiva', 'partida');
      room.countdownEndsAtMs = null;
      room.roundIndex = 0;
      room.roundPhase = 'activa';
      room.roundStartedAtMs = nowMs;
      room.roundRevealedAtMs = null;
      room.updatedAtMs = nowMs;
    }
    return;
  }

  if (room.state !== 'partida') return;
  const round = room.rounds[room.roundIndex];
  if (!round) return;

  if (room.roundPhase === 'activa') {
    const elapsedMs = nowMs - room.roundStartedAtMs;
    const activePlayers = [...room.participants.values()].filter(
      (p) => nowMs - p.lastSeenMs < ACTIVE_PLAYER_WINDOW_MS,
    );
    const allActiveAnswered =
      activePlayers.length > 0 &&
      activePlayers.every((p) => p.answersByRound.has(round.roundId));

    let earlyReveal = false;
    if (allActiveAnswered) {
      const maxAnsElapsed = Math.max(
        ...activePlayers.map((p) => p.answersByRound.get(round.roundId)?.elapsedMs ?? 0),
      );
      if (elapsedMs - maxAnsElapsed >= ALL_ANSWERED_BUFFER_MS) {
        earlyReveal = true;
      }
    }

    if (elapsedMs >= round.durationMs || earlyReveal) {
      room.roundPhase = 'revelada';
      room.roundRevealedAtMs = nowMs;
      room.updatedAtMs = nowMs;
    }
  } else if (room.roundPhase === 'revelada' && room.roundRevealedAtMs !== null) {
    if (nowMs - room.roundRevealedAtMs >= REVEAL_PAUSE_MS) {
      advanceRoomInternal(room, nowMs);
    }
  }
}

function advanceRoomInternal(room: LiveRoom, nowMs: number): void {
  const nextIndex = room.roundIndex + 1;
  if (nextIndex >= room.rounds.length) {
    room.state = transitionRoomState(room.state, 'finalizada');
    room.roundIndex = room.rounds.length;
    room.roundPhase = 'esperando';
    room.roundRevealedAtMs = null;
  } else {
    room.roundIndex = nextIndex;
    room.roundPhase = 'activa';
    room.roundStartedAtMs = nowMs;
    room.roundRevealedAtMs = null;
  }
  room.updatedAtMs = nowMs;
}

export function joinLiveRoom(
  room: LiveRoom,
  input: {
    participantId: string;
    playerToken: string;
    nickname: string;
    avatarKey?: string;
    teamId?: string | null;
  },
  nowMs = Date.now(),
): RoomParticipant {
  tickLiveRoom(room, nowMs);

  if (room.state !== 'espera') {
    throw new RoomError('La partida ya empezó. Esperá a la próxima ronda o sala.', 409);
  }
  if (room.isLocked) {
    throw new RoomError('El anfitrión bloqueó el ingreso a esta sala.', 403);
  }
  if (room.participants.size >= room.maxPlayers) {
    throw new RoomError('La sala alcanzó el máximo de participantes.', 409);
  }

  const nickCheck = validateNickname(input.nickname);
  if (!nickCheck.ok || !nickCheck.data) {
    throw new RoomError(nickCheck.error ?? 'Elegí otro apodo.', 400);
  }

  const nickLower = nickCheck.data.toLocaleLowerCase('es');
  for (const existing of room.participants.values()) {
    if (existing.nickname.toLocaleLowerCase('es') === nickLower) {
      throw new RoomError('Ese apodo ya está en uso en la sala. Elegí otro.', 409);
    }
  }

  const avatarKey =
    input.avatarKey && isValidAvatarKey(input.avatarKey) ? input.avatarKey : DEFAULT_AVATAR_KEY;
  const requestedTeam =
    room.teamsEnabled && input.teamId && room.teams.some((t) => t.id === input.teamId)
      ? input.teamId
      : pickBalancedTeamId(room);

  const participant: RoomParticipant = {
    participantId: input.participantId,
    token: input.playerToken,
    nickname: nickCheck.data,
    avatarKey,
    teamId: requestedTeam,
    score: 0,
    streak: 0,
    joinedAtMs: nowMs,
    lastSeenMs: nowMs,
    answersByRound: new Map(),
  };

  room.participants.set(participant.participantId, participant);
  room.updatedAtMs = nowMs;
  return participant;
}

export function submitLiveRoomAnswer<
  TConfig extends Record<string, unknown>,
  TRound extends EngineRoundBase,
  TAnswerPayload,
  TPublicPrompt,
  TReveal,
>(
  room: LiveRoom<TConfig, TRound>,
  adapter: GameEngineAdapter<TConfig, TRound, TAnswerPayload, TPublicPrompt, TReveal>,
  input: {
    participantId: string;
    roundId: string;
    submissionId: string;
    payload: TAnswerPayload;
  },
  nowMs = Date.now(),
): { idempotentReplay: boolean; answer: ParticipantRoundAnswer } {
  tickLiveRoom(room, nowMs);

  const participant = room.participants.get(input.participantId);
  if (!participant) {
    throw new RoomError('No estás registrado en esta sala.', 403);
  }
  participant.lastSeenMs = nowMs;

  const existing = participant.answersByRound.get(input.roundId);
  if (existing) {
    if (existing.submissionId === input.submissionId) {
      return { idempotentReplay: true, answer: existing };
    }
    throw new RoomError('Ya enviaste una respuesta en esta ronda.', 409);
  }

  const round = room.rounds[room.roundIndex];
  if (
    room.state !== 'partida' ||
    room.roundPhase !== 'activa' ||
    !round ||
    round.roundId !== input.roundId
  ) {
    throw new RoomError('La ronda no está aceptando respuestas en este momento.', 409);
  }

  const elapsedMs = Math.max(0, nowMs - room.roundStartedAtMs);
  if (elapsedMs > round.durationMs + SERVER_GRACE_MS) {
    tickLiveRoom(room, nowMs);
    throw new RoomError('Se terminó el tiempo de esta ronda.', 409);
  }

  const clampedElapsedMs = Math.min(elapsedMs, round.durationMs);
  const evaluation = adapter.evaluateAnswer(round, input.payload, {
    elapsedMs: clampedElapsedMs,
    durationMs: round.durationMs,
    currentStreak: participant.streak,
  });

  if (evaluation.isCorrect) {
    participant.score += evaluation.pointsAwarded;
    participant.streak += 1;
  } else {
    participant.streak = 0;
  }

  const record: ParticipantRoundAnswer = {
    roundId: round.roundId,
    submissionId: input.submissionId,
    displayAnswer: evaluation.displayAnswer,
    isCorrect: evaluation.isCorrect,
    pointsAwarded: evaluation.pointsAwarded,
    elapsedMs: Math.round(clampedElapsedMs),
  };

  participant.answersByRound.set(round.roundId, record);
  room.updatedAtMs = nowMs;
  return { idempotentReplay: false, answer: record };
}

export function applyHostAction<
  TConfig extends Record<string, unknown>,
  TRound extends EngineRoundBase,
  TAnswerPayload,
  TPublicPrompt,
  TReveal,
>(
  room: LiveRoom<TConfig, TRound>,
  adapter: GameEngineAdapter<TConfig, TRound, TAnswerPayload, TPublicPrompt, TReveal>,
  command: HostAction,
  nowMs = Date.now(),
): void {
  tickLiveRoom(room, nowMs);

  switch (command.action) {
    case 'start': {
      if (room.state !== 'espera') {
        throw new RoomError('Solo se puede iniciar una sala en espera.', 409);
      }
      room.rounds = adapter.buildRounds(room.config);
      room.state = transitionRoomState('espera', 'cuenta_regresiva');
      room.countdownEndsAtMs = nowMs + COUNTDOWN_MS;
      room.roundIndex = -1;
      room.roundPhase = 'esperando';
      room.updatedAtMs = nowMs;
      return;
    }

    case 'pause': {
      if (room.state !== 'partida') {
        throw new RoomError('Solo se puede pausar una partida en curso.', 409);
      }
      const round = room.rounds[room.roundIndex];
      if (room.roundPhase === 'activa' && round) {
        room.pausedRemainingMs = Math.max(0, round.durationMs - (nowMs - room.roundStartedAtMs));
      } else if (room.roundPhase === 'revelada' && room.roundRevealedAtMs !== null) {
        room.pausedRemainingMs = Math.max(0, REVEAL_PAUSE_MS - (nowMs - room.roundRevealedAtMs));
      } else {
        room.pausedRemainingMs = 0;
      }
      room.state = transitionRoomState('partida', 'pausa');
      room.updatedAtMs = nowMs;
      return;
    }

    case 'resume': {
      if (room.state !== 'pausa') {
        throw new RoomError('La partida no está pausada.', 409);
      }
      const round = room.rounds[room.roundIndex];
      const rem = room.pausedRemainingMs ?? 0;
      if (room.roundPhase === 'activa' && round) {
        room.roundStartedAtMs = nowMs - Math.max(0, round.durationMs - rem);
      } else if (room.roundPhase === 'revelada') {
        room.roundRevealedAtMs = nowMs - Math.max(0, REVEAL_PAUSE_MS - rem);
      }
      room.pausedRemainingMs = null;
      room.state = transitionRoomState('pausa', 'partida');
      room.updatedAtMs = nowMs;
      return;
    }

    case 'reveal': {
      if (room.state === 'partida' && room.roundPhase === 'activa') {
        room.roundPhase = 'revelada';
        room.roundRevealedAtMs = nowMs;
        room.updatedAtMs = nowMs;
      }
      return;
    }

    case 'next': {
      if (room.state === 'partida' && room.roundPhase === 'revelada') {
        advanceRoomInternal(room, nowMs);
      }
      return;
    }

    case 'reset': {
      room.state = 'espera';
      room.countdownEndsAtMs = null;
      room.roundIndex = -1;
      room.roundPhase = 'esperando';
      room.roundRevealedAtMs = null;
      room.pausedRemainingMs = null;
      for (const p of room.participants.values()) {
        p.score = 0;
        p.streak = 0;
        p.answersByRound.clear();
      }
      room.updatedAtMs = nowMs;
      return;
    }

    case 'clear': {
      room.state = 'espera';
      room.countdownEndsAtMs = null;
      room.roundIndex = -1;
      room.roundPhase = 'esperando';
      room.roundRevealedAtMs = null;
      room.pausedRemainingMs = null;
      room.participants.clear();
      room.updatedAtMs = nowMs;
      return;
    }

    case 'kick': {
      room.participants.delete(command.participantId);
      room.updatedAtMs = nowMs;
      return;
    }

    case 'lock': {
      room.isLocked = true;
      room.updatedAtMs = nowMs;
      return;
    }

    case 'unlock': {
      room.isLocked = false;
      room.updatedAtMs = nowMs;
      return;
    }

    case 'cancel': {
      if (room.state !== 'finalizada' && room.state !== 'cancelada') {
        room.state = transitionRoomState(room.state, 'cancelada');
      }
      room.updatedAtMs = nowMs;
      return;
    }
  }
}

export function getLiveRoomSnapshot<
  TConfig extends Record<string, unknown>,
  TRound extends EngineRoundBase,
  TAnswerPayload,
  TPublicPrompt,
  TReveal,
>(
  room: LiveRoom<TConfig, TRound>,
  adapter: GameEngineAdapter<TConfig, TRound, TAnswerPayload, TPublicPrompt, TReveal>,
  viewer: { role: 'host' } | { role: 'player'; participantId: string } | { role: 'spectator' },
  nowMs = Date.now(),
): LiveRoomSnapshot<TPublicPrompt, TReveal> {
  if (viewer.role === 'player') {
    const p = room.participants.get(viewer.participantId);
    if (p) {
      p.lastSeenMs = nowMs;
    }
  }

  tickLiveRoom(room, nowMs);

  const isPlayingOrPaused = room.state === 'partida' || room.state === 'pausa';
  const round = isPlayingOrPaused ? room.rounds[room.roundIndex] : undefined;

  let remainingMs = 0;
  let nextInMs: number | null = null;

  if (room.state === 'pausa') {
    if (room.roundPhase === 'activa') {
      remainingMs = room.pausedRemainingMs ?? 0;
    } else if (room.roundPhase === 'revelada') {
      nextInMs = room.pausedRemainingMs ?? 0;
    }
  } else if (room.state === 'partida' && round) {
    if (room.roundPhase === 'activa') {
      remainingMs = Math.max(0, round.durationMs - (nowMs - room.roundStartedAtMs));
    } else if (room.roundPhase === 'revelada' && room.roundRevealedAtMs !== null) {
      nextInMs = Math.max(0, REVEAL_PAUSE_MS - (nowMs - room.roundRevealedAtMs));
    }
  }

  const countdownMs =
    room.state === 'cuenta_regresiva' && room.countdownEndsAtMs !== null
      ? Math.max(0, room.countdownEndsAtMs - nowMs)
      : null;

  // Ranking individual con empates (1, 1, 3)
  const sortedParticipants = [...room.participants.values()].sort(
    (a, b) => b.score - a.score || a.joinedAtMs - b.joinedAtMs,
  );
  const players: RankedPlayer[] = sortedParticipants.map((p, idx) => ({
    participantId: p.participantId,
    nickname: p.nickname,
    avatarKey: p.avatarKey,
    teamId: p.teamId,
    score: p.score,
    pos: idx + 1,
    connected: nowMs - p.lastSeenMs < ACTIVE_PLAYER_WINDOW_MS,
    answeredCurrent: round ? p.answersByRound.has(round.roundId) : false,
  }));
  for (let i = 1; i < players.length; i++) {
    if (players[i]!.score === players[i - 1]!.score) {
      players[i]!.pos = players[i - 1]!.pos;
    }
  }

  // Ranking de equipos si está habilitado
  const teams: RankedTeam[] = room.teamsEnabled
    ? room.teams
        .map((team) => {
          const members = sortedParticipants.filter((p) => p.teamId === team.id);
          const score = members.reduce((sum, p) => sum + p.score, 0);
          return {
            id: team.id,
            name: team.name,
            color: team.color,
            score,
            members: members.length,
            pos: 1,
          };
        })
        .sort((a, b) => b.score - a.score)
        .map((t, idx, arr) => ({
          ...t,
          pos: idx > 0 && t.score === arr[idx - 1]!.score ? arr[idx - 1]!.pos : idx + 1,
        }))
    : [];

  const answeredCount = round
    ? [...room.participants.values()].filter((p) => p.answersByRound.has(round.roundId)).length
    : 0;

  let me: LiveRoomSnapshot<TPublicPrompt, TReveal>['me'] = null;
  if (viewer.role === 'player') {
    const p = room.participants.get(viewer.participantId);
    if (p) {
      const roundAns = round ? p.answersByRound.get(round.roundId) : undefined;
      me = {
        participantId: p.participantId,
        nickname: p.nickname,
        avatarKey: p.avatarKey,
        teamId: p.teamId,
        score: p.score,
        submitted: Boolean(roundAns),
        feedback:
          room.roundPhase === 'revelada' && roundAns
            ? {
                isCorrect: roundAns.isCorrect,
                pointsAwarded: roundAns.pointsAwarded,
                displayAnswer: roundAns.displayAnswer,
              }
            : null,
      };
    }
  }

  const responses: HostResponseItem[] | null =
    viewer.role === 'host' && round
      ? [...room.participants.values()]
          .filter((p) => p.answersByRound.has(round.roundId))
          .map((p) => {
            const ans = p.answersByRound.get(round.roundId)!;
            return {
              participantId: p.participantId,
              nickname: p.nickname,
              teamId: p.teamId,
              answer: ans.displayAnswer,
              isCorrect: ans.isCorrect,
              pointsAwarded: ans.pointsAwarded,
              elapsedSec: Math.round(ans.elapsedMs / 10) / 100,
            };
          })
          .sort((a, b) => a.elapsedSec - b.elapsedSec)
      : null;

  return {
    code: room.code,
    gameId: room.gameId,
    gameVersion: room.gameVersion,
    modality: room.modality,
    visibility: room.visibility,
    hostNickname: room.hostNickname,
    state: room.state,
    isLocked: room.isLocked,
    maxPlayers: room.maxPlayers,
    teamsEnabled: room.teamsEnabled,
    roundIndex: room.roundIndex,
    totalRounds: room.rounds.length,
    roundId: round ? round.roundId : null,
    roundPhase: room.roundPhase,
    roundDurationMs: round ? round.durationMs : 0,
    remainingMs,
    nextInMs,
    countdownMs,
    prompt: round ? adapter.serializePublicPrompt(round) : null,
    // Invariante de seguridad: jamás revelar respuesta durante fase activa
    reveal:
      isPlayingOrPaused && room.roundPhase === 'revelada' && round
        ? adapter.serializeReveal(round)
        : null,
    players,
    teams,
    answeredCount,
    viewerRole: viewer.role,
    me,
    responses,
    serverTimeMs: nowMs,
  };
}
