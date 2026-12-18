'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  Check,
  Copy,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { getAvatarByKey } from '@/auth/avatars';
import type { MilRazonesPublicPrompt, MilRazonesReveal } from '@/games/mil-razones/adapter';
import type { LiveRoomSnapshot } from '@/multiplayer/room-engine';

export type MilRazonesRoomSnapshot = LiveRoomSnapshot<MilRazonesPublicPrompt, MilRazonesReveal>;

interface MilRazonesRoomPlayerProps {
  role: 'host' | 'player';
  code: string;
  token: string;
  joinUrls?: string[];
  initialSnapshot: MilRazonesRoomSnapshot;
  onExit: () => void;
}

const RING_R = 40;
const RING_C = 2 * Math.PI * RING_R;
const IS_TILE_PATTERN = /^(\S )+\S$/;

function formatWinners(names: string[]): string {
  if (names.length === 0) return 'Fin del juego';
  if (names.length === 1) return names[0]!;
  if (names.length <= 3) return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
  return `Empate entre ${names.length}`;
}

function launchConfetti(canvas: HTMLCanvasElement): () => void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const dpr = window.devicePixelRatio || 1;
  const W = (canvas.width = window.innerWidth * dpr);
  const H = (canvas.height = window.innerHeight * dpr);
  const colors = ['#ffcf5a', '#8ff0d6', '#ff8a6b', '#ffffff', '#b9a8ff'];
  const particles: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    w: number;
    h: number;
    r: number;
    vr: number;
    c: string;
  }> = [];

  const burst = (count: number) => {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: W * (0.05 + 0.9 * Math.random()),
        y: -Math.random() * H * 0.35,
        vx: (Math.random() - 0.5) * 5 * dpr,
        vy: (1.2 + Math.random() * 3) * dpr,
        w: (7 + Math.random() * 8) * dpr,
        h: (4 + Math.random() * 6) * dpr,
        r: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.25,
        c: colors[i % colors.length] ?? '#ffcf5a',
      });
    }
  };

  burst(180);
  const t1 = window.setTimeout(() => burst(130), 1000);
  const start = performance.now();
  let rafId = 0;

  const frame = (now: number) => {
    ctx.clearRect(0, 0, W, H);
    for (const p of particles) {
      p.vy = Math.min(p.vy + 0.06 * dpr, 5 * dpr);
      p.vx *= 0.99;
      p.x += p.vx + Math.sin(now / 400 + p.r) * 0.7 * dpr;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
      ctx.restore();
    }
    if (now - start < 7500) {
      rafId = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, W, H);
    }
  };

  rafId = requestAnimationFrame(frame);
  return () => {
    window.clearTimeout(t1);
    cancelAnimationFrame(rafId);
  };
}

export function MilRazonesRoomPlayer({
  role,
  code,
  token,
  joinUrls = [],
  initialSnapshot,
  onExit,
}: MilRazonesRoomPlayerProps) {
  const isHost = role === 'host';
  const [snap, setSnap] = useState<MilRazonesRoomSnapshot>(initialSnapshot);
  const [selectedUrl, setSelectedUrl] = useState<string>(
    joinUrls[0] ?? (typeof window !== 'undefined' ? `${window.location.origin}/unirse?code=${code}` : ''),
  );
  const [copied, setCopied] = useState(false);
  const [connLost, setConnLost] = useState(false);
  const [roomGone, setRoomGone] = useState(false);
  const [answer, setAnswer] = useState('');
  const [sending, setSending] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [armedReset, setArmedReset] = useState(false);
  const [armedClear, setArmedClear] = useState(false);

  const reqSeqRef = useRef(0);
  const lastSeqRef = useRef(0);
  const submissionIdRef = useRef('');
  const lastRoundIdRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const confettiRef = useRef<HTMLCanvasElement | null>(null);

  const fetchSnapshot = useCallback(async (): Promise<boolean> => {
    const seq = ++reqSeqRef.current;
    const ac = new AbortController();
    const to = window.setTimeout(() => ac.abort(), 4000);
    try {
      const headers: Record<string, string> = isHost
        ? { 'x-host-token': token }
        : { 'x-player-token': token };
      const res = await fetch(`/api/rooms/${encodeURIComponent(code)}`, {
        headers,
        signal: ac.signal,
        cache: 'no-store',
      });
      if (res.status === 404) {
        if (seq >= lastSeqRef.current) setRoomGone(true);
        return true;
      }
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { snapshot?: MilRazonesRoomSnapshot };
      if (data.snapshot && seq >= lastSeqRef.current) {
        lastSeqRef.current = seq;
        setConnLost(false);
        setSnap(data.snapshot);
      }
      return true;
    } catch {
      if (seq === reqSeqRef.current) setConnLost(true);
      return false;
    } finally {
      window.clearTimeout(to);
    }
  }, [code, isHost, token]);

  // Polling seguro encadenado (sin solapamientos) con frecuencia adaptativa:
  // 500 ms durante la partida, 1 s en espera/final, 4 s con la pestaña oculta y
  // retroceso exponencial (hasta 5 s) si el servidor no responde.
  const stateRef = useRef(snap.state);
  useEffect(() => {
    stateRef.current = snap.state;
  }, [snap.state]);

  useEffect(() => {
    let alive = true;
    let timer = 0;
    let failures = 0;

    const nextDelay = () => {
      if (failures > 0) return Math.min(500 * 2 ** failures, 5000);
      if (document.hidden) return 4000;
      const st = stateRef.current;
      return st === 'espera' || st === 'finalizada' ? 1000 : 500;
    };

    const loop = async () => {
      const ok = await fetchSnapshot();
      failures = ok ? 0 : failures + 1;
      if (alive) {
        timer = window.setTimeout(() => void loop(), nextDelay());
      }
    };

    timer = window.setTimeout(() => void loop(), 500);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [fetchSnapshot]);

  // Limpia input y crea nuevo submissionId idempotente en cada ronda nueva
  useEffect(() => {
    if (snap.roundId && snap.roundId !== lastRoundIdRef.current) {
      lastRoundIdRef.current = snap.roundId;
      setAnswer('');
      submissionIdRef.current = `${snap.roundId}-${Math.random().toString(36).slice(2, 10)}`;
      if (!isHost && snap.state === 'partida' && snap.roundPhase === 'activa') {
        inputRef.current?.focus();
      }
    }
  }, [snap.roundId, snap.state, snap.roundPhase, isHost]);

  useEffect(() => {
    if (snap.state === 'finalizada' && confettiRef.current) {
      return launchConfetti(confettiRef.current);
    }
  }, [snap.state]);

  async function hostAct(action: string, extra?: Record<string, unknown>) {
    if (!isHost || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(code)}/host`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-host-token': token,
        },
        body: JSON.stringify({ action, ...(extra ?? {}) }),
      });
      if (res.ok) {
        const data = (await res.json()) as { snapshot?: MilRazonesRoomSnapshot };
        if (data.snapshot) setSnap(data.snapshot);
      }
    } finally {
      setActionBusy(false);
    }
  }

  async function handlePlayerSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isHost || sending || !snap.roundId) return;
    const clean = answer.trim();
    if (!clean) return;

    setSending(true);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(code)}/answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-player-token': token,
        },
        body: JSON.stringify({
          roundId: snap.roundId,
          submissionId: submissionIdRef.current || `${snap.roundId}-sub`,
          payload: { text: clean },
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { snapshot?: MilRazonesRoomSnapshot };
        if (data.snapshot) setSnap(data.snapshot);
      }
    } finally {
      setSending(false);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(selectedUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignorar si el navegador bloquea portapapeles
    }
  }

  if (roomGone || snap.state === 'cancelada') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <h2 className="text-3xl font-extrabold text-[var(--gold)]">La sala se cerró</h2>
        <p className="text-sm text-[#c9c2f0]">
          El anfitrión finalizó esta sala o expiró por inactividad.
        </p>
        <button type="button" onClick={onExit} className="btn-gold">
          Volver
        </button>
      </div>
    );
  }

  if (!isHost && !snap.me) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <h2 className="text-3xl font-extrabold text-[var(--coral)]">Saliste de la sala</h2>
        <p className="text-sm text-[#c9c2f0]">
          El anfitrión vació la sala o te retiró de la partida.
        </p>
        <button type="button" onClick={onExit} className="btn-gold">
          Volver
        </button>
      </div>
    );
  }

  const prompt = snap.prompt;
  const reveal = snap.reveal;
  const isPattern = prompt ? IS_TILE_PATTERN.test(prompt.prompt) : false;
  const tileParts = prompt
    ? isPattern
      ? prompt.prompt.split(' ')
      : Array.from({ length: prompt.slots }, () => '_')
    : [];
  const answerLetters = reveal ? Array.from(reveal.word) : null;
  const canFillTiles = Boolean(answerLetters && answerLetters.length === tileParts.length);

  const remSec = Math.ceil(snap.remainingMs / 1000);
  const ratio = snap.roundDurationMs > 0 ? snap.remainingMs / snap.roundDurationMs : 0;
  const dashOffset = RING_C * (1 - Math.max(0, Math.min(1, ratio)));
  const isLow = remSec <= 5;

  const qrSrc = `/api/rooms/${encodeURIComponent(code)}/qr?url=${encodeURIComponent(selectedUrl)}`;
  const displayShortUrl = selectedUrl.replace(/^https?:\/\//, '');

  return (
    <div className="relative flex flex-1 flex-col justify-between gap-4">
      {/* Encabezado de sala: código + progreso de rondas */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2.5">
          <span className="rounded-full bg-[#241c55] px-3.5 py-1 font-mono text-sm font-extrabold tracking-widest text-[var(--gold)] ring-2 ring-[#4a3f94]">
            SALA {snap.code}
          </span>
          {snap.teamsEnabled && (
            <span className="rounded-full bg-[#2b2363] px-3 py-1 text-xs font-bold text-[var(--mint)]">
              Modo equipos
            </span>
          )}
          {snap.state === 'pausa' && (
            <span className="rounded-full bg-[var(--coral)] px-3 py-1 text-xs font-extrabold text-[var(--navy)]">
              EN PAUSA
            </span>
          )}
        </div>

        {(snap.state === 'partida' || snap.state === 'pausa') && (
          <div className="flex items-center gap-1.5">
            {Array.from({ length: snap.totalRounds }).map((_, i) => (
              <span
                key={i}
                style={{ flex: '0 1 clamp(12px, 2vw, 30px)' }}
                className={`h-2 min-w-[6px] rounded-full ${
                  i < snap.roundIndex
                    ? 'bg-[var(--mint)]'
                    : i === snap.roundIndex
                      ? 'bg-[var(--gold)]'
                      : 'bg-[#2b2363]'
                }`}
              />
            ))}
            <span className="ml-2 whitespace-nowrap text-xs font-bold text-[#c9c2f0] sm:text-sm">
              Ronda {snap.roundIndex + 1} de {snap.totalRounds}
            </span>
          </div>
        )}
      </div>

      {/* ESCENARIO CENTRAL */}
      <div className="flex flex-1 flex-col items-center justify-center gap-[clamp(14px,2.6vh,26px)] py-2 text-center">
        {/* === LOBBY ANFITRIÓN / PROYECTOR === */}
        {snap.state === 'espera' && isHost && (
          <div className="flex w-full flex-wrap items-center justify-center gap-8 lg:gap-14">
            <div className="flex flex-col items-center gap-3">
              <div className="rounded-[22px] bg-white p-3 shadow-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrSrc}
                  alt={`Código QR para entrar a la sala ${snap.code}`}
                  className="h-56 w-56 sm:h-72 sm:w-72"
                />
              </div>
              <p className="font-mono text-4xl font-extrabold tracking-[0.22em] text-[var(--gold)]">
                {snap.code.slice(0, 3)} {snap.code.slice(3)}
              </p>
            </div>

            <div className="flex w-full max-w-lg flex-col items-center gap-3.5 text-center sm:items-start sm:text-left">
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Escaneá para jugar
              </h2>
              <p className="text-sm text-[#c9c2f0]">O entrá desde el navegador en</p>

              <div className="flex w-full flex-wrap items-center gap-2">
                <p className="break-all text-lg font-extrabold text-[var(--gold)] sm:text-2xl">
                  {displayShortUrl}
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#4a3f94] bg-[#241c55] px-2.5 py-1 text-xs font-bold text-[#c9c2f0] hover:text-white"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--mint)]" /> Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copiar
                    </>
                  )}
                </button>
              </div>

              {joinUrls.length > 1 && (
                <select
                  aria-label="Seleccionar red local"
                  value={selectedUrl}
                  onChange={(e) => setSelectedUrl(e.target.value)}
                  className="rounded-xl border-2 border-[#4a3f94] bg-[#241c55] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  {joinUrls.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              )}

              <div className="mt-2 w-full space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-2 text-lg font-extrabold">
                    <Users className="h-5 w-5 text-[var(--mint)]" aria-hidden="true" />
                    Jugadores ({snap.players.length})
                  </p>
                  {snap.isLocked && (
                    <span className="rounded-full bg-[var(--coral)]/20 px-2.5 py-0.5 text-xs font-bold text-[var(--coral)]">
                      Ingreso bloqueado
                    </span>
                  )}
                </div>

                {snap.players.length === 0 ? (
                  <p className="text-sm text-[#c9c2f0]">Todavía no entró nadie…</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {snap.players.slice(-24).map((p) => {
                      const av = getAvatarByKey(p.avatarKey);
                      return (
                        <span
                          key={p.participantId}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold ${
                            p.teamId === 'dorado'
                              ? 'bg-[var(--gold)]/20 text-[var(--gold)] ring-1 ring-[var(--gold)]'
                              : p.teamId === 'menta'
                                ? 'bg-[var(--mint)]/20 text-[var(--mint)] ring-1 ring-[var(--mint)]'
                                : 'bg-[#241c55] text-white'
                          }`}
                        >
                          <span aria-hidden="true">{av.emoji}</span>
                          <span>{p.nickname}</span>
                          <button
                            type="button"
                            onClick={() => void hostAct('kick', { participantId: p.participantId })}
                            aria-label={`Quitar a ${p.nickname}`}
                            title={`Quitar a ${p.nickname}`}
                            className="ml-0.5 text-[#c9c2f0] hover:text-[var(--coral)]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* === LOBBY JUGADOR === */}
        {snap.state === 'espera' && !isHost && snap.me && (
          <div className="flex flex-col items-center gap-4">
            <span className="text-base font-semibold text-[#c9c2f0]">¡Ya estás adentro!</span>
            <div className="flex items-center gap-3">
              <span className="text-4xl" aria-hidden="true">
                {getAvatarByKey(snap.me.avatarKey).emoji}
              </span>
              <p className="text-[clamp(36px,8vh,72px)] font-extrabold leading-none text-[var(--gold)]">
                {snap.me.nickname}
              </p>
            </div>
            {snap.teamsEnabled && snap.me.teamId && (
              <span
                className={`rounded-full px-4 py-1.5 text-sm font-extrabold ${
                  snap.me.teamId === 'dorado'
                    ? 'bg-[var(--gold)] text-[var(--navy)]'
                    : 'bg-[var(--mint)] text-[var(--navy)]'
                }`}
              >
                {snap.teams.find((t) => t.id === snap.me?.teamId)?.name}
              </span>
            )}
            <p className="text-base text-[#c9c2f0]">
              Esperá que {snap.hostNickname} inicie el juego.
            </p>
            <p className="text-sm font-bold text-[var(--mint)]">
              {snap.players.length}{' '}
              {snap.players.length === 1 ? 'participante en sala' : 'participantes en sala'}
            </p>
          </div>
        )}

        {/* === CUENTA REGRESIVA 3-2-1 === */}
        {snap.state === 'cuenta_regresiva' && (
          <div className="flex flex-col items-center gap-3">
            <p className="text-xl font-bold text-[var(--mint)]">¡Preparate!</p>
            <p className="text-[clamp(80px,22vh,180px)] font-extrabold leading-none text-[var(--gold)]">
              {Math.max(1, Math.ceil((snap.countdownMs ?? 0) / 1000))}
            </p>
          </div>
        )}

        {/* === PARTIDA ACTIVA / PAUSA / REVELACIÓN === */}
        {(snap.state === 'partida' || snap.state === 'pausa') && prompt && (
          <>
            <div className="flex items-center justify-center gap-[clamp(14px,2.4vw,28px)]">
              <span
                className={`inline-flex items-center gap-2 rounded-full px-[1.1em] py-[0.45em] text-[clamp(15px,2.6vh,28px)] font-semibold ${
                  prompt.isDoubleRound
                    ? 'bg-[var(--gold)] font-extrabold text-[var(--navy)] shadow-[0_4px_0_var(--gold2)]'
                    : 'bg-[#2b2363] text-[var(--mint)]'
                }`}
              >
                {prompt.isDoubleRound && <Sparkles className="h-5 w-5" aria-hidden="true" />}
                {prompt.isDoubleRound ? 'Ronda doble · ×2' : prompt.category}
              </span>

              {snap.roundPhase === 'activa' && (
                <div className="relative aspect-square w-[clamp(62px,12.5vh,132px)] shrink-0">
                  <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90" aria-hidden="true">
                    <circle cx="48" cy="48" r={RING_R} fill="none" stroke="#2b2363" strokeWidth="9" />
                    <circle
                      cx="48"
                      cy="48"
                      r={RING_R}
                      fill="none"
                      stroke={isLow ? 'var(--coral)' : 'var(--gold)'}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={RING_C}
                      strokeDashoffset={dashOffset}
                      className="transition-[stroke-dashoffset] duration-300 linear"
                    />
                  </svg>
                  <b
                    className={`absolute inset-0 grid place-items-center text-[clamp(22px,4.2vh,46px)] font-extrabold ${
                      isLow ? 'text-[var(--coral)]' : 'text-white'
                    }`}
                  >
                    {remSec}
                  </b>
                </div>
              )}
            </div>

            {tileParts.length > 0 && (
              <div
                className={`mr-tiles ${!isPattern ? 'slots' : ''}`}
                style={{ '--n': tileParts.length } as CSSProperties}
              >
                {tileParts.map((char, idx) => {
                  const isGap = char === '_';
                  if (snap.roundPhase === 'revelada' && canFillTiles && answerLetters) {
                    const revealedLetter = answerLetters[idx] ?? '';
                    const changed = isGap || char !== revealedLetter;
                    return (
                      <span key={idx} className={changed ? 'fill' : ''}>
                        {revealedLetter}
                      </span>
                    );
                  }
                  return (
                    <span key={idx} className={isGap ? 'gap' : ''}>
                      {isGap ? '' : char}
                    </span>
                  );
                })}
              </div>
            )}

            {!isPattern && (
              <p className="max-w-[22ch] text-[clamp(24px,5.2vh,64px)] font-extrabold leading-[1.1] text-white [text-wrap:balance]">
                {prompt.prompt}
              </p>
            )}

            {snap.roundPhase === 'activa' && (
              <p className="max-w-[40ch] text-[clamp(17px,3vh,34px)] text-[#e9e5ff] [text-wrap:balance]">
                {prompt.hint}
              </p>
            )}

            {/* Estado pausado */}
            {snap.state === 'pausa' && (
              <div className="rounded-2xl border-2 border-[var(--gold)] bg-[#241c55] px-6 py-4">
                <p className="text-lg font-extrabold text-[var(--gold)]">Partida en pausa</p>
                {isHost && (
                  <button
                    type="button"
                    onClick={() => void hostAct('resume')}
                    className="btn-gold mt-3"
                  >
                    <Play className="h-4 w-4 fill-current" /> Reanudar ahora
                  </button>
                )}
              </div>
            )}

            {/* Input jugador en fase activa */}
            {!isHost && snap.state === 'partida' && snap.roundPhase === 'activa' && snap.me && (
              snap.me.submitted ? (
                <p className="text-lg font-bold text-[var(--mint)]">
                  Respuesta recibida. Esperá la revelación…
                </p>
              ) : (
                <form onSubmit={handlePlayerSubmit} className="flex w-[min(440px,100%)] flex-col gap-3">
                  <input
                    ref={inputRef}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value.slice(0, 30))}
                    placeholder="Escribí acá"
                    autoComplete="off"
                    autoCapitalize="characters"
                    disabled={sending}
                    className="w-full rounded-[14px] border-2 border-[#4a3f94] bg-[#241c55] px-4 py-3.5 text-[20px] font-bold uppercase text-white placeholder:font-normal placeholder:normal-case placeholder:text-[#c9c2f0]/70 focus:border-[var(--gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
                  />
                  <button
                    type="submit"
                    disabled={sending || answer.trim().length === 0}
                    className="btn-gold btn-lg disabled:opacity-40"
                  >
                    {sending ? 'Enviando…' : 'Enviar'}
                  </button>
                </form>
              )
            )}

            {/* Chips de quienes ya respondieron (solo anfitrión en fase activa) */}
            {isHost && snap.roundPhase === 'activa' && snap.responses && snap.responses.length > 0 && (
              <div className="flex max-w-3xl flex-col items-center gap-2">
                <p className="text-sm font-semibold text-[#c9c2f0]">Ya respondieron</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {snap.responses.slice(0, 24).map((r) => (
                    <span
                      key={r.participantId}
                      className="rounded-full bg-[#241c55] px-3.5 py-1 text-sm font-bold text-white"
                    >
                      {r.nickname}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* REVELACIÓN */}
            {snap.roundPhase === 'revelada' && reveal && (
              <div className="flex w-full flex-col items-center gap-4">
                <div className="flex flex-col items-center gap-1">
                  {!canFillTiles && (
                    <span className="text-[clamp(26px,5vh,60px)] font-extrabold text-[var(--mint)]">
                      {reveal.word}
                    </span>
                  )}
                  <p className="max-w-[46ch] text-[clamp(16px,2.8vh,30px)] text-[#e9e5ff] [text-wrap:balance]">
                    «{reveal.verse}»
                  </p>
                  <span className="text-[clamp(14px,2.2vh,22px)] text-[#c9c2f0]">
                    {reveal.reference}
                  </span>
                </div>

                {/* Resultado del jugador */}
                {!isHost && snap.me && (
                  <div
                    className={`flex w-[min(420px,100%)] flex-col rounded-[20px] px-6 py-4 ${
                      snap.me.feedback?.isCorrect
                        ? 'bg-[var(--mint)] text-[var(--navy)]'
                        : 'bg-[#241c55] text-white'
                    }`}
                  >
                    <span className="text-2xl font-extrabold">
                      {snap.me.feedback?.isCorrect
                        ? '¡Correcto!'
                        : snap.me.submitted
                          ? 'Esta vez no'
                          : 'No respondiste'}
                    </span>
                    <span className="text-base font-semibold">
                      {snap.me.feedback?.isCorrect
                        ? `+${snap.me.feedback.pointsAwarded} puntos`
                        : '0 puntos'}
                    </span>
                  </div>
                )}

                {/* Tarjetas de respuestas en pantalla grande (solo anfitrión) */}
                {isHost && snap.responses && (
                  <div className="w-full space-y-2 text-left">
                    <p className="text-sm font-semibold text-[#c9c2f0]">
                      Correctas {snap.responses.filter((r) => r.isCorrect).length} · Incorrectas{' '}
                      {snap.responses.filter((r) => !r.isCorrect).length}
                      {snap.players.length - snap.responses.length > 0
                        ? ` · Sin responder ${snap.players.length - snap.responses.length}`
                        : ''}
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                      {snap.players.slice(0, 20).map((p) => {
                        const r = snap.responses?.find((x) => x.participantId === p.participantId);
                        return (
                          <div
                            key={p.participantId}
                            className={`rounded-xl border-2 px-3 py-2 text-left ${
                              !r
                                ? 'border-transparent bg-[#2b2363] text-white'
                                : r.isCorrect
                                  ? 'border-transparent bg-[var(--mint)] text-[var(--navy)]'
                                  : 'border-[var(--coral)] bg-[#241c55] text-white'
                            }`}
                          >
                            <p className="truncate text-xs font-bold">
                              {!r ? (
                                <span className="text-[#c9c2f0]">Sin responder</span>
                              ) : r.isCorrect ? (
                                `+${r.pointsAwarded} pts`
                              ) : (
                                <span className="text-[var(--coral)]">
                                  <s>{r.answer}</s> · +0
                                </span>
                              )}
                            </p>
                            <div className="mt-0.5 flex items-center justify-between gap-2 text-sm">
                              <span className="truncate font-semibold">
                                {p.pos}. {p.nickname}
                              </span>
                              <span className="font-extrabold">{p.score}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Ranking compacto para jugador */}
                {!isHost && snap.players.length > 0 && (
                  <ol className="w-[min(460px,100%)] space-y-1.5 text-left">
                    {snap.players.slice(0, 3).map((p) => {
                      const isMe = p.participantId === snap.me?.participantId;
                      return (
                        <li
                          key={p.participantId}
                          className={`flex items-center justify-between rounded-xl px-4 py-2 text-sm font-bold ${
                            isMe
                              ? 'bg-[var(--gold)] text-[var(--navy)]'
                              : p.pos === 1
                                ? 'bg-[#4a3f94] text-white'
                                : 'bg-[#241c55] text-white'
                          }`}
                        >
                          <span className="truncate">
                            {p.pos}. {p.nickname}
                            {isMe ? ' (vos)' : ''}
                          </span>
                          <span>{p.score} pts</span>
                        </li>
                      );
                    })}
                  </ol>
                )}

                {!isHost && snap.nextInMs !== null && (
                  <p className="text-sm font-semibold text-[var(--mint)]">
                    {snap.roundIndex === snap.totalRounds - 1
                      ? `Resultados finales en ${Math.ceil(snap.nextInMs / 1000)} s`
                      : `Siguiente ronda en ${Math.ceil(snap.nextInMs / 1000)} s`}
                  </p>
                )}
              </div>
            )}
          </>
        )}

        {/* === RESULTADOS FINALES === */}
        {snap.state === 'finalizada' && (
          <div className="relative flex w-full max-w-2xl flex-col items-center gap-5">
            <canvas
              ref={confettiRef}
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 z-10 h-full w-full"
            />
            <span className="relative z-20 inline-flex items-center gap-2 rounded-full bg-[#2b2363] px-5 py-2 text-base font-bold text-[var(--mint)]">
              <Trophy className="h-5 w-5 text-[var(--gold)]" aria-hidden="true" />
              Resultados finales
            </span>

            {(() => {
              const best = snap.players.filter((p) => p.pos === 1).map((p) => p.nickname);
              const mine = snap.players.find((p) => p.participantId === snap.me?.participantId);
              return (
                <div className="relative z-20 space-y-1">
                  <p className="text-base text-[#c9c2f0]">
                    {isHost || !mine
                      ? best.length > 1
                        ? 'Ganadores'
                        : 'Ganador'
                      : 'Terminaste en el puesto'}
                  </p>
                  <p className="text-[clamp(36px,9vh,82px)] font-extrabold leading-none text-[var(--gold)]">
                    {isHost || !mine ? formatWinners(best) : `${mine.pos}.º de ${snap.players.length}`}
                  </p>
                  <p className="text-base text-[#c9c2f0]">
                    {isHost || !mine
                      ? best.length
                        ? `${snap.players[0]!.score} puntos · ¡Gracias por jugar!`
                        : ''
                      : `${mine.score} puntos · ¡Gracias por jugar!`}
                  </p>
                </div>
              );
            })()}

            {snap.teamsEnabled && snap.teams.length > 0 && (
              <div className="relative z-20 grid w-full max-w-md grid-cols-2 gap-3">
                {snap.teams.map((t) => (
                  <div
                    key={t.id}
                    className={`rounded-2xl p-4 ${
                      t.color === 'gold'
                        ? 'bg-[var(--gold)] text-[var(--navy)]'
                        : 'bg-[var(--mint)] text-[var(--navy)]'
                    }`}
                  >
                    <p className="text-xs font-extrabold uppercase">{t.pos}.º puesto</p>
                    <p className="text-lg font-extrabold">{t.name}</p>
                    <p className="text-2xl font-extrabold">{t.score} pts</p>
                  </div>
                ))}
              </div>
            )}

            <ol className="relative z-20 w-full max-w-lg space-y-2 text-left">
              {snap.players.slice(0, isHost ? 5 : 3).map((p) => {
                const isMe = p.participantId === snap.me?.participantId;
                return (
                  <li
                    key={p.participantId}
                    className={`flex items-center justify-between rounded-xl px-4 py-3 text-base font-bold ${
                      isMe
                        ? 'bg-[var(--gold)] text-[var(--navy)]'
                        : p.pos === 1
                          ? 'bg-[#4a3f94] text-white'
                          : 'bg-[#241c55] text-white'
                    }`}
                  >
                    <span className="truncate">
                      {p.pos}. {p.nickname}
                      {isMe ? ' (vos)' : ''}
                    </span>
                    <span>{p.score} pts</span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>

      {/* FOOTER DE CONTROLES DEL ANFITRIÓN */}
      {isHost && (
        <footer className="relative z-20 flex flex-wrap items-end justify-between gap-4 border-t border-[#4a3f94]/60 pt-3">
          {(snap.state === 'partida' || snap.state === 'pausa') ? (
            <div className="flex w-full max-w-md flex-col gap-1.5 text-sm">
              <div className="flex justify-between font-semibold text-[#c9c2f0]">
                <span>
                  {snap.answeredCount} de {snap.players.length} respondieron
                </span>
                <span>Sala {snap.code}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#2b2363]">
                <div
                  className="h-full rounded-full bg-[var(--mint)] transition-all duration-300"
                  style={{
                    width:
                      snap.players.length > 0
                        ? `${(100 * snap.answeredCount) / snap.players.length}%`
                        : '0%',
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="text-sm font-semibold text-[#c9c2f0]">
              DELA San Miguel · {snap.players.length}{' '}
              {snap.players.length === 1 ? 'participante' : 'participantes'}
            </div>
          )}

          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            {snap.state === 'espera' && (
              <>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void hostAct(snap.isLocked ? 'unlock' : 'lock')}
                  className="inline-flex items-center gap-1.5 btn-ghost-dark"
                >
                  {snap.isLocked ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  {snap.isLocked ? 'Desbloquear' : 'Bloquear ingreso'}
                </button>
                {snap.players.length > 0 && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => {
                      if (armedClear) {
                        setArmedClear(false);
                        void hostAct('clear');
                      } else {
                        setArmedClear(true);
                        window.setTimeout(() => setArmedClear(false), 3000);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 btn-ghost-dark"
                  >
                    <Trash2 className="h-4 w-4 text-[var(--coral)]" />
                    {armedClear ? '¿Seguro? Tocá de nuevo' : 'Vaciar sala'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void hostAct('start')}
                  className="btn-gold btn-lg"
                >
                  Iniciar juego
                </button>
              </>
            )}

            {(snap.state === 'partida' || snap.state === 'pausa') && (
              <>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void hostAct(snap.state === 'pausa' ? 'resume' : 'pause')}
                  className="inline-flex items-center gap-1.5 btn-ghost-dark"
                >
                  {snap.state === 'pausa' ? (
                    <>
                      <Play className="h-4 w-4 fill-current" /> Reanudar
                    </>
                  ) : (
                    <>
                      <Pause className="h-4 w-4" /> Pausar
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => {
                    if (armedReset) {
                      setArmedReset(false);
                      void hostAct('reset');
                    } else {
                      setArmedReset(true);
                      window.setTimeout(() => setArmedReset(false), 3000);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 btn-ghost-dark"
                >
                  <RotateCcw className="h-4 w-4" />
                  {armedReset ? '¿Seguro? Tocá de nuevo' : 'Reiniciar'}
                </button>

                <button
                  type="button"
                  disabled={actionBusy || snap.roundPhase === 'revelada' || snap.state === 'pausa'}
                  onClick={() => void hostAct('reveal')}
                  className="btn-ghost-dark disabled:opacity-40"
                >
                  Mostrar respuesta
                </button>

                <button
                  type="button"
                  disabled={actionBusy || snap.roundPhase !== 'revelada' || snap.state === 'pausa'}
                  onClick={() => void hostAct('next')}
                  className="btn-gold disabled:opacity-40"
                >
                  {snap.roundIndex === snap.totalRounds - 1 ? 'Ver ganador' : 'Siguiente ronda'}
                  {snap.roundPhase === 'revelada' && snap.nextInMs !== null
                    ? ` (${Math.ceil(snap.nextInMs / 1000)})`
                    : ''}
                </button>
              </>
            )}

            {snap.state === 'finalizada' && (
              <>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => {
                    if (armedClear) {
                      setArmedClear(false);
                      void hostAct('clear');
                    } else {
                      setArmedClear(true);
                      window.setTimeout(() => setArmedClear(false), 3000);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 btn-ghost-dark"
                >
                  <Trash2 className="h-4 w-4 text-[var(--coral)]" />
                  {armedClear ? '¿Seguro? Tocá de nuevo' : 'Vaciar sala'}
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void hostAct('reset')}
                  className="btn-gold btn-lg"
                >
                  Jugar de nuevo
                </button>
              </>
            )}
          </div>
        </footer>
      )}

      {connLost && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[var(--coral)] px-4 py-1.5 text-xs font-extrabold text-[var(--navy)] shadow-lg"
        >
          Reconectando…
        </div>
      )}
    </div>
  );
}
