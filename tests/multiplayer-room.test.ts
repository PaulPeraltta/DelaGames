import { describe, expect, it } from 'vitest';
import { milRazonesAdapter } from '@/games/mil-razones/adapter';
import {
  ALL_ANSWERED_BUFFER_MS,
  COUNTDOWN_MS,
  RoomError,
  applyHostAction,
  createLiveRoom,
  getLiveRoomSnapshot,
  joinLiveRoom,
  submitLiveRoomAnswer,
} from '@/multiplayer/room-engine';

describe('Motor de salas multijugador (Fase 04)', () => {
  it('gestiona lobby, equipos balanceados, bloqueo de ingreso y expulsión', () => {
    const t0 = 1_000_000;
    const room = createLiveRoom(
      milRazonesAdapter,
      {
        roomId: 'r-1',
        code: '482910',
        hostToken: 'host-secret',
        teamsEnabled: true,
        rawConfig: { rounds: 6, secondsPerRound: 25 },
      },
      t0,
    );

    const p1 = joinLiveRoom(room, { participantId: 'p1', playerToken: 't1', nickname: 'Ana' }, t0);
    const p2 = joinLiveRoom(room, { participantId: 'p2', playerToken: 't2', nickname: 'Juan' }, t0);
    expect(p1.teamId).toBe('dorado');
    expect(p2.teamId).toBe('menta');

    // Apodo duplicado (case-insensitive) rechazado
    expect(() =>
      joinLiveRoom(room, { participantId: 'p3', playerToken: 't3', nickname: 'ana' }, t0),
    ).toThrow(RoomError);

    // Bloquear sala impide nuevos ingresos
    applyHostAction(room, milRazonesAdapter, { action: 'lock' }, t0);
    expect(() =>
      joinLiveRoom(room, { participantId: 'p3', playerToken: 't3', nickname: 'Sofía' }, t0),
    ).toThrow(RoomError);

    // Desbloquear y expulsar jugador
    applyHostAction(room, milRazonesAdapter, { action: 'unlock' }, t0);
    applyHostAction(room, milRazonesAdapter, { action: 'kick', participantId: 'p2' }, t0);
    expect(room.participants.size).toBe(1);
  });

  it('sincroniza cuenta regresiva, oculta respuestas en fase activa, pausa/reanuda y auto-revela', () => {
    let now = 2_000_000;
    const room = createLiveRoom(
      milRazonesAdapter,
      {
        roomId: 'r-2',
        code: '123456',
        hostToken: 'host-secret',
        teamsEnabled: true,
        rawConfig: { rounds: 6, secondsPerRound: 25 },
      },
      now,
    );

    joinLiveRoom(room, { participantId: 'p1', playerToken: 't1', nickname: 'Ana' }, now);
    joinLiveRoom(room, { participantId: 'p2', playerToken: 't2', nickname: 'Juan' }, now);

    // Inicio -> cuenta regresiva 3s
    applyHostAction(room, milRazonesAdapter, { action: 'start' }, now);
    expect(getLiveRoomSnapshot(room, milRazonesAdapter, { role: 'host' }, now).state).toBe(
      'cuenta_regresiva',
    );

    // Al terminar los 3s pasa automáticamente a partida ronda 0
    now += COUNTDOWN_MS;
    const hostSnap = getLiveRoomSnapshot(room, milRazonesAdapter, { role: 'host' }, now);
    const playerSnap = getLiveRoomSnapshot(
      room,
      milRazonesAdapter,
      { role: 'player', participantId: 'p1' },
      now,
    );
    expect(hostSnap.state).toBe('partida');
    expect(hostSnap.roundPhase).toBe('activa');
    expect(playerSnap.reveal).toBeNull();
    expect(playerSnap.responses).toBeNull(); // respuestas detalladas son solo para el anfitrión
    expect(JSON.stringify(playerSnap)).not.toContain('SANIDAD');
    expect(JSON.stringify(playerSnap)).not.toContain('host-secret');

    // Pausa congela el tiempo restante y reanuda en el milisegundo exacto
    now += 5_000; // quedan 20s
    applyHostAction(room, milRazonesAdapter, { action: 'pause' }, now);
    now += 10_000; // pasan 10s en pausa -> sigue quedando 20s
    expect(getLiveRoomSnapshot(room, milRazonesAdapter, { role: 'host' }, now).remainingMs).toBe(
      20_000,
    );
    applyHostAction(room, milRazonesAdapter, { action: 'resume' }, now);

    // Ambos jugadores responden (p1 bien, p2 mal) con idempotencia
    const roundId = hostSnap.roundId!;
    const a1 = submitLiveRoomAnswer(
      room,
      milRazonesAdapter,
      { participantId: 'p1', roundId, submissionId: 's-1', payload: { text: 'sanidad' } },
      now,
    );
    expect(a1.answer.isCorrect).toBe(true);
    expect(a1.answer.pointsAwarded).toBe(180);

    // Replay idempotente no duplica puntos
    const a1Replay = submitLiveRoomAnswer(
      room,
      milRazonesAdapter,
      { participantId: 'p1', roundId, submissionId: 's-1', payload: { text: 'sanidad' } },
      now + 200,
    );
    expect(a1Replay.idempotentReplay).toBe(true);

    submitLiveRoomAnswer(
      room,
      milRazonesAdapter,
      { participantId: 'p2', roundId, submissionId: 's-2', payload: { text: 'otra' } },
      now + 500,
    );

    // 3 segundos después de la última respuesta, auto-revela
    now += 500 + ALL_ANSWERED_BUFFER_MS;
    const revHost = getLiveRoomSnapshot(room, milRazonesAdapter, { role: 'host' }, now);
    expect(revHost.roundPhase).toBe('revelada');
    expect(revHost.reveal?.word).toBe('SANIDAD');
    expect(revHost.responses).toHaveLength(2);
    expect(revHost.teams[0]?.id).toBe('dorado');
    expect(revHost.teams[0]?.score).toBe(180);
  });
});
