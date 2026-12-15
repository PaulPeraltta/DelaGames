import type { GameModality } from '@/types/domain';

export type RoomState =
  | 'espera'
  | 'cuenta_regresiva'
  | 'partida'
  | 'pausa'
  | 'finalizada'
  | 'cancelada';

export type RoomVisibility = 'privada' | 'publica' | 'protegida';

export interface GuestSession {
  guestSessionId: string;
  nickname: string;
  roomId: string;
  createdAt: string;
  expiresAt: string;
}

export interface RoomParticipantSummary {
  participantId: string;
  nickname: string;
  teamId: string | null;
  score: number;
  connected: boolean;
  ready: boolean;
}

export interface RoundSubmission {
  roomId: string;
  roundId: string;
  submissionId: string;
  participantId: string;
  payload: Record<string, unknown>;
  submittedAtMs: number;
}

/**
 * Snapshot enviado a clientes para reconexión.
 * Regla de seguridad (§4.5): jamás incluir respuestas correctas antes de la revelación.
 */
export interface RoomSnapshot {
  roomId: string;
  code: string;
  gameId: string;
  gameVersion: string;
  modality: GameModality;
  visibility: RoomVisibility;
  state: RoomState;
  roundIndex: number;
  totalRounds: number;
  roundPhase: 'esperando' | 'activa' | 'revelada';
  serverTimeMs: number;
  phaseEndsAtMs: number | null;
  participants: readonly RoomParticipantSummary[];
  revealedAnswer: Record<string, unknown> | null;
}
