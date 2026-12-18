'use client';

import { Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import { QrCode, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import type { MilRazonesRoomSnapshot } from '@/components/MilRazonesRoomPlayer';
import { useSession } from '@/hooks/useSession';

const MilRazonesRoomPlayer = dynamic(
  () => import('@/components/MilRazonesRoomPlayer').then((m) => m.MilRazonesRoomPlayer),
  {
    loading: () => (
      <p role="status" className="py-10 text-center text-sm font-semibold text-[#c9c2f0]">
        Cargando juego…
      </p>
    ),
  },
);

function JoinRoomContent() {
  const searchParams = useSearchParams();
  const { profile } = useSession();

  const [code, setCode] = useState('');
  const [nickname, setNickname] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState<{
    code: string;
    token: string;
    snapshot: MilRazonesRoomSnapshot;
  } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const urlCode = searchParams.get('code');
    if (urlCode) {
      setCode(urlCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
    }
  }, [searchParams]);

  useEffect(() => {
    if (profile?.nickname && !nickname) {
      setNickname(profile.nickname);
    }
  }, [profile, nickname]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (joining) return;

    const cleanCode = code.trim().toUpperCase();
    const cleanNick = nickname.trim();

    if (!/^[A-Z0-9]{6}$/.test(cleanCode)) {
      setError('El código de sala debe tener exactamente 6 caracteres alfanuméricos.');
      return;
    }
    if (cleanNick.length < 2) {
      setError('Ingresá un apodo de al menos 2 caracteres.');
      return;
    }

    setJoining(true);
    setError(null);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(cleanCode)}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: cleanNick,
          avatarKey: profile?.avatarKey,
        }),
      });
      const data = (await res.json()) as {
        playerToken?: string;
        snapshot?: MilRazonesRoomSnapshot;
        error?: string;
      };
      if (!res.ok || !data.playerToken || !data.snapshot) {
        setError(data.error ?? 'No se pudo ingresar a la sala.');
        return;
      }
      setJoined({
        code: cleanCode,
        token: data.playerToken,
        snapshot: data.snapshot,
      });
    } catch {
      setError('No se pudo conectar con el servidor. Probá de nuevo.');
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="space-y-3 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--gold)] text-[#1a1442] shadow-[0_5px_0_var(--gold2)]">
          <QrCode className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)]">
          Unirse a una sala
        </h1>
        <p className="text-sm text-[var(--soft)]">
          Ingresá el código de 6 dígitos y tu apodo para entrar directo a la partida.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[22px] border-2 border-[var(--line)] bg-[var(--panel)] p-6 shadow-sm"
      >
        <div className="space-y-1.5">
          <label htmlFor="room-code" className="block text-sm font-semibold text-[var(--soft)]">
            Código de sala
          </label>
          <input
            id="room-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))}
            placeholder="482910"
            autoComplete="off"
            className="game-input text-center font-mono text-2xl font-extrabold tracking-[0.28em] uppercase"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="guest-nick" className="block text-sm font-semibold text-[var(--soft)]">
            Tu nombre o apodo
          </label>
          <input
            id="guest-nick"
            value={nickname}
            onChange={(e) => setNickname(e.target.value.slice(0, 25))}
            placeholder="Ej: Pastora Marcela"
            autoComplete="off"
            className="game-input text-lg"
          />
        </div>

        <button
          type="submit"
          disabled={joining}
          className="btn-gold btn-lg w-full disabled:opacity-50"
        >
          {joining ? 'Entrando…' : 'Entrar al juego'}
        </button>

        {error && (
          <p
            role="alert"
            className="rounded-2xl border-2 border-[var(--coral)] bg-[var(--dim)] p-3.5 text-xs font-bold leading-relaxed text-[var(--danger-text)]"
          >
            {error}
          </p>
        )}
      </form>

      {mounted &&
        joined &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Sala ${joined.code}`}
            className="fixed inset-0 z-[100] flex h-dvh w-screen flex-col overflow-hidden bg-[#1a1442] text-white"
          >
            <div className="flex items-center justify-end px-4 pt-3.5 sm:px-6">
              <button
                type="button"
                onClick={() => setJoined(null)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#4a3f94] bg-[#241c55] px-3 py-1.5 text-xs font-extrabold text-white hover:border-[#ff8a6b]"
              >
                <X className="h-4 w-4 text-[#ff8a6b]" aria-hidden="true" />
                Salir
              </button>
            </div>
            <div className="flex flex-1 flex-col overflow-y-auto px-4 pb-6 pt-2 sm:px-10">
              <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col">
                <MilRazonesRoomPlayer
                  role="player"
                  code={joined.code}
                  token={joined.token}
                  initialSnapshot={joined.snapshot}
                  onExit={() => setJoined(null)}
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default function JoinRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md rounded-[22px] border-2 border-[var(--line)] bg-[var(--panel)] p-8 text-center text-sm text-[var(--soft)]">
          Cargando sala…
        </div>
      }
    >
      <JoinRoomContent />
    </Suspense>
  );
}
