'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { CheckCircle2, Flame, RotateCcw, SkipForward, Sparkles, Trophy, XCircle } from 'lucide-react';
import type { EngineSessionSnapshot } from '@/game-engine/runtime';
import type { MilRazonesPublicPrompt, MilRazonesReveal } from '@/games/mil-razones/adapter';

export type MilRazonesSnapshot = EngineSessionSnapshot<MilRazonesPublicPrompt, MilRazonesReveal>;

interface MilRazonesPlayerProps {
  sessionId: string;
  token: string;
  initialSnapshot: MilRazonesSnapshot;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

const RING_R = 40;
const RING_C = 2 * Math.PI * RING_R;
const IS_TILE_PATTERN = /^(\S )+\S$/;

function launchConfetti(canvas: HTMLCanvasElement): () => void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return () => {};
  }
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

export function MilRazonesPlayer({
  sessionId,
  token,
  initialSnapshot,
  onPlayAgain,
  onBackToMenu,
}: MilRazonesPlayerProps) {
  const [snap, setSnap] = useState<MilRazonesSnapshot>(initialSnapshot);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [displayRemainingMs, setDisplayRemainingMs] = useState(initialSnapshot.remainingMs);

  const syncedAtRef = useRef<number>(Date.now());
  const submissionIdRef = useRef<string>('');
  const revealedForRoundRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    syncedAtRef.current = Date.now();
    setDisplayRemainingMs(snap.remainingMs);
  }, [snap.serverTimeMs, snap.remainingMs, snap.roundId, snap.phase]);

  useEffect(() => {
    if (snap.phase === 'activa' && snap.roundId) {
      setAnswer('');
      setError(null);
      submissionIdRef.current = `${snap.roundId}-${Math.random().toString(36).slice(2, 10)}`;
      revealedForRoundRef.current = null;
      inputRef.current?.focus();
    }
  }, [snap.roundId, snap.phase]);

  const triggerReveal = useCallback(async () => {
    if (busy || snap.phase !== 'activa') return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/game-sessions/${encodeURIComponent(sessionId)}/reveal`, {
        method: 'POST',
        headers: { 'x-session-token': token },
      });
      const data = (await res.json()) as { snapshot?: MilRazonesSnapshot; error?: string };
      if (res.ok && data.snapshot) {
        setSnap(data.snapshot);
      } else {
        setError(data.error ?? 'No se pudo revelar la ronda.');
      }
    } catch {
      setError('Error de conexión con el servidor.');
    } finally {
      setBusy(false);
    }
  }, [busy, sessionId, snap.phase, token]);

  useEffect(() => {
    if (snap.phase !== 'activa' || !snap.roundId) return;

    const timer = window.setInterval(() => {
      const elapsedSinceSync = Date.now() - syncedAtRef.current;
      const nextRem = Math.max(0, snap.remainingMs - elapsedSinceSync);
      setDisplayRemainingMs(nextRem);

      if (nextRem <= 0 && revealedForRoundRef.current !== snap.roundId) {
        revealedForRoundRef.current = snap.roundId;
        void triggerReveal();
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [snap.phase, snap.roundId, snap.remainingMs, triggerReveal]);

  useEffect(() => {
    if (snap.phase === 'finalizada' && confettiCanvasRef.current) {
      return launchConfetti(confettiCanvasRef.current);
    }
  }, [snap.phase]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || snap.phase !== 'activa' || !snap.roundId) return;
    const clean = answer.trim();
    if (!clean) return;

    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/game-sessions/${encodeURIComponent(sessionId)}/answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': token,
        },
        body: JSON.stringify({
          roundId: snap.roundId,
          submissionId: submissionIdRef.current || `${snap.roundId}-sub`,
          payload: { text: clean },
        }),
      });
      const data = (await res.json()) as { snapshot?: MilRazonesSnapshot; error?: string };
      if (res.ok && data.snapshot) {
        setSnap(data.snapshot);
      } else {
        setError(data.error ?? 'No se pudo enviar la respuesta.');
        const sync = await fetch(`/api/game-sessions/${encodeURIComponent(sessionId)}`, {
          headers: { 'x-session-token': token },
        });
        if (sync.ok) {
          const sdata = (await sync.json()) as { snapshot?: MilRazonesSnapshot };
          if (sdata.snapshot) setSnap(sdata.snapshot);
        }
      }
    } catch {
      setError('No se pudo conectar con el servidor. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  const handleNext = useCallback(async () => {
    if (busy || snap.phase !== 'revelada') return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/game-sessions/${encodeURIComponent(sessionId)}/next`, {
        method: 'POST',
        headers: { 'x-session-token': token },
      });
      const data = (await res.json()) as { snapshot?: MilRazonesSnapshot; error?: string };
      if (res.ok && data.snapshot) {
        setSnap(data.snapshot);
      } else {
        setError(data.error ?? 'No se pudo avanzar a la siguiente ronda.');
      }
    } catch {
      setError('Error de conexión con el servidor.');
    } finally {
      setBusy(false);
    }
  }, [busy, sessionId, snap.phase, token]);

  useEffect(() => {
    if (snap.phase !== 'revelada') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        void handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snap.phase, handleNext]);

  // Pantalla de resultados finales (fiel al estilo Mil Razones)
  if (snap.phase === 'finalizada') {
    return (
      <div className="relative flex flex-1 flex-col items-center justify-center gap-6 py-4 text-center">
        <canvas
          ref={confettiCanvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 h-full w-full"
        />

        <div className="relative z-20 flex w-full max-w-2xl flex-col items-center gap-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#2b2363] px-5 py-2 text-[clamp(14px,2.2vh,20px)] font-semibold text-[var(--mint)]">
            <Trophy className="h-5 w-5 text-[var(--gold)]" aria-hidden="true" />
            Resultados finales
          </span>

          <div>
            <p className="text-[clamp(15px,2.2vh,19px)] text-[#c9c2f0]">Puntaje total</p>
            <p className="text-[clamp(44px,10vh,88px)] font-extrabold leading-none tracking-tight text-[var(--gold)]">
              {snap.score} pts
            </p>
            <p className="mt-2 text-[clamp(15px,2.2vh,19px)] text-[#c9c2f0]">
              {snap.correctCount} de {snap.totalRounds} correctas · Mejor racha: {snap.bestStreak} ·
              ¡Gracias por jugar!
            </p>
          </div>

          <div className="max-h-60 w-full space-y-2 overflow-y-auto rounded-[18px] bg-[#241c55] p-3 text-left">
            {snap.history.map((entry) => (
              <div
                key={entry.roundId}
                className="flex items-center justify-between gap-3 rounded-xl bg-[#1a1442] px-4 py-2.5 text-sm sm:text-base"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {entry.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--mint)]" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-[var(--coral)]" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-extrabold text-white">
                      {entry.reveal.word}{' '}
                      <span className="font-normal text-[#c9c2f0]">· {entry.reveal.reference}</span>
                    </p>
                    {!entry.isCorrect && entry.displayAnswer && (
                      <p className="truncate text-xs text-[var(--coral)]">
                        Tu respuesta: <s>{entry.displayAnswer}</s>
                      </p>
                    )}
                  </div>
                </div>
                <span
                  className={`shrink-0 font-extrabold ${
                    entry.isCorrect ? 'text-[var(--mint)]' : 'text-[#c9c2f0]'
                  }`}
                >
                  +{entry.pointsAwarded}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <button type="button" onClick={onPlayAgain} className="btn-gold btn-lg">
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
              Jugar de nuevo
            </button>
            <button
              type="button"
              onClick={onBackToMenu}
              className="btn-ghost-dark btn-lg"
            >
              Cambiar modo
            </button>
          </div>
        </div>
      </div>
    );
  }

  const prompt = snap.prompt;
  const reveal = snap.reveal;
  const remSec = Math.ceil(displayRemainingMs / 1000);
  const progressRatio =
    snap.roundDurationMs > 0 ? displayRemainingMs / snap.roundDurationMs : 0;
  const dashOffset = RING_C * (1 - Math.max(0, Math.min(1, progressRatio)));
  const isLow = remSec <= 5;

  const isPattern = prompt ? IS_TILE_PATTERN.test(prompt.prompt) : false;
  const tileParts = prompt
    ? isPattern
      ? prompt.prompt.split(' ')
      : Array.from({ length: prompt.slots }, () => '_')
    : [];
  const answerLetters = reveal ? Array.from(reveal.word) : null;
  const canFillTiles = Boolean(answerLetters && answerLetters.length === tileParts.length);

  return (
    <div className="flex flex-1 flex-col justify-between gap-4">
      {/* Barra superior de progreso de rondas + puntaje (estilo mil_razones.py) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-1 items-center gap-1.5">
          {Array.from({ length: snap.totalRounds }).map((_, i) => (
            <span
              key={i}
              style={{ flex: '0 1 clamp(14px, 2.4vw, 34px)' }}
              className={`h-2 min-w-[6px] rounded-full transition-colors ${
                i < snap.roundIndex
                  ? 'bg-[var(--mint)]'
                  : i === snap.roundIndex
                    ? 'bg-[var(--gold)]'
                    : 'bg-[#2b2363]'
              }`}
            />
          ))}
          <span className="ml-2 whitespace-nowrap text-[clamp(13px,2vh,16px)] font-semibold text-[#c9c2f0]">
            Ronda {snap.roundIndex + 1} de {snap.totalRounds}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {snap.streak >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#2b2363] px-3 py-1 text-sm font-extrabold text-[var(--coral)]">
              <Flame className="h-4 w-4" aria-hidden="true" />
              ×{snap.streak}
            </span>
          )}
          <span className="rounded-full bg-[#241c55] px-4 py-1 text-[clamp(14px,2vh,18px)] font-extrabold text-[var(--gold)] ring-2 ring-[#4a3f94]">
            {snap.score} pts
          </span>
        </div>
      </div>

      {/* Escenario central a escala completa */}
      <div className="flex flex-1 flex-col items-center justify-center gap-[clamp(14px,2.8vh,28px)] py-2 text-center">
        {/* Categoría + Reloj circular grande */}
        {prompt && (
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

            {snap.phase === 'activa' && (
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
                    className="transition-[stroke-dashoffset] duration-100 linear"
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
        )}

        {/* Fichas dinámicas a tamaño protagonista */}
        {tileParts.length > 0 && (
          <div
            className={`mr-tiles ${!isPattern ? 'slots' : ''}`}
            style={{ '--n': tileParts.length } as CSSProperties}
          >
            {tileParts.map((char, idx) => {
              const isGap = char === '_';
              if (snap.phase === 'revelada' && canFillTiles && answerLetters) {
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

        {/* Texto de adivinanza / frase grande */}
        {prompt && !isPattern && (
          <p className="max-w-[22ch] text-[clamp(26px,5.5vh,68px)] font-extrabold leading-[1.1] tracking-tight text-white [text-wrap:balance]">
            {prompt.prompt}
          </p>
        )}

        {/* Pista en fase activa */}
        {prompt && snap.phase === 'activa' && (
          <p className="max-w-[40ch] text-[clamp(18px,3.2vh,34px)] text-[#e9e5ff] [text-wrap:balance]">
            {prompt.hint}
          </p>
        )}

        {/* Formulario de respuesta (fiel a mil_razones.py) */}
        {snap.phase === 'activa' && (
          <form onSubmit={handleSubmit} className="flex w-[min(460px,100%)] flex-col gap-3">
            <label htmlFor="mr-answer" className="text-left text-[15px] text-[#c9c2f0]">
              Tu respuesta
            </label>
            <input
              ref={inputRef}
              id="mr-answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value.slice(0, 30))}
              placeholder="Escribí acá"
              autoComplete="off"
              autoCapitalize="characters"
              disabled={busy}
              className="w-full rounded-[14px] border-2 border-[#4a3f94] bg-[#241c55] px-4 py-3.5 text-[20px] font-bold uppercase text-white placeholder:font-normal placeholder:normal-case placeholder:text-[#c9c2f0]/70 focus:border-[var(--gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] disabled:opacity-50"
            />
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={busy || answer.trim().length === 0}
                className="btn-gold btn-lg flex-1 text-[clamp(16px,2.5vh,20px)] disabled:opacity-40"
              >
                {busy ? 'Enviando…' : 'Enviar'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void triggerReveal()}
                title="Pasar y revelar respuesta"
                className="inline-flex min-h-[52px] items-center justify-center gap-1.5 rounded-[14px] border-2 border-[#4a3f94] px-4 text-sm font-semibold text-[#c9c2f0] transition hover:bg-[#241c55] hover:text-white disabled:opacity-40"
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
                Pasar
              </button>
            </div>
          </form>
        )}

        {/* Revelación limpia y protagonista (fiel a mil_razones.py) */}
        {snap.phase === 'revelada' && reveal && snap.lastResult && (
          <div className="flex w-full flex-col items-center gap-[clamp(12px,2.2vh,22px)]">
            <div className="flex flex-col items-center gap-1">
              {!canFillTiles && (
                <span className="text-[clamp(28px,5.4vh,64px)] font-extrabold text-[var(--mint)]">
                  {reveal.word}
                </span>
              )}
              <p className="max-w-[46ch] text-[clamp(17px,3vh,32px)] leading-snug text-[#e9e5ff] [text-wrap:balance]">
                «{reveal.verse}»
              </p>
              <span className="text-[clamp(15px,2.4vh,24px)] text-[#c9c2f0]">
                {reveal.reference}
              </span>
            </div>

            <div
              className={`flex w-[min(440px,100%)] flex-col gap-0.5 rounded-[22px] px-6 py-[clamp(14px,2.4vh,24px)] ${
                snap.lastResult.isCorrect
                  ? 'bg-[var(--mint)] text-[var(--navy)]'
                  : 'bg-[#241c55] text-white'
              }`}
            >
              <span className="text-[clamp(26px,4.6vh,38px)] font-extrabold tracking-tight">
                {snap.lastResult.isCorrect
                  ? '¡Correcto!'
                  : snap.lastResult.submitted
                    ? 'Esta vez no'
                    : 'No respondiste'}
              </span>
              <span
                className={`text-[clamp(16px,2.4vh,20px)] font-semibold ${
                  snap.lastResult.isCorrect ? 'text-[var(--navy)]' : 'text-[#c9c2f0]'
                }`}
              >
                {snap.lastResult.isCorrect
                  ? `+${snap.lastResult.pointsAwarded} puntos${
                      reveal.isDoubleRound ? ' (×2)' : ''
                    }`
                  : '0 puntos'}
              </span>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleNext()}
              className="btn-gold btn-lg w-[min(440px,100%)] text-[clamp(16px,2.5vh,20px)] sm:w-auto"
            >
              {snap.roundIndex === snap.totalRounds - 1
                ? 'Ver ganador y resultados'
                : 'Siguiente ronda →'}
            </button>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm font-semibold text-[var(--coral)]">
            {error}
          </p>
        )}
      </div>

      {/* Firma institucional sutil de Mil Razones */}
      <div className="text-left text-[clamp(13px,1.8vh,16px)] font-semibold text-[#c9c2f0]/75">
        DELA San Miguel
      </div>
    </div>
  );
}
