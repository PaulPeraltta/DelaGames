import type { RoomState } from './types';

export const ALLOWED_ROOM_TRANSITIONS: Record<RoomState, readonly RoomState[]> = {
  espera: ['cuenta_regresiva', 'cancelada'],
  cuenta_regresiva: ['partida', 'espera', 'cancelada'],
  partida: ['pausa', 'finalizada', 'cancelada'],
  pausa: ['partida', 'finalizada', 'cancelada'],
  finalizada: ['espera'],
  cancelada: [],
};

export class RoomTransitionError extends Error {
  constructor(from: RoomState, to: RoomState) {
    super(`Transición de sala no permitida: '${from}' → '${to}'.`);
    this.name = 'RoomTransitionError';
  }
}

export function canTransitionRoomState(from: RoomState, to: RoomState): boolean {
  return ALLOWED_ROOM_TRANSITIONS[from].includes(to);
}

export function transitionRoomState(from: RoomState, to: RoomState): RoomState {
  if (!canTransitionRoomState(from, to)) {
    throw new RoomTransitionError(from, to);
  }
  return to;
}
