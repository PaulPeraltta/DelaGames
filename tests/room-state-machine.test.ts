import { describe, expect, it } from 'vitest';
import {
  RoomTransitionError,
  canTransitionRoomState,
  transitionRoomState,
} from '@/multiplayer/state-machine';

describe('Máquina de estados de sala (§4.5)', () => {
  it('permite el ciclo completo espera → cuenta_regresiva → partida → pausa → finalizada → espera', () => {
    let state = transitionRoomState('espera', 'cuenta_regresiva');
    state = transitionRoomState(state, 'partida');
    state = transitionRoomState(state, 'pausa');
    state = transitionRoomState(state, 'partida');
    state = transitionRoomState(state, 'finalizada');
    state = transitionRoomState(state, 'espera');
    expect(state).toBe('espera');
  });

  it('bloquea transiciones inválidas como pasar directo de espera a partida o revivir cancelada', () => {
    expect(canTransitionRoomState('espera', 'partida')).toBe(false);
    expect(() => transitionRoomState('espera', 'finalizada')).toThrow(RoomTransitionError);
    expect(() => transitionRoomState('cancelada', 'espera')).toThrow(RoomTransitionError);
  });
});
