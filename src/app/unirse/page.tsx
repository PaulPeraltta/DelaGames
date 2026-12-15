'use client';

import { useState } from 'react';
import { QrCode } from 'lucide-react';

export default function JoinRoomPage() {
  const [code, setCode] = useState('');
  const [nickname, setNickname] = useState('');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanNick = nickname.trim();

    if (!/^[A-Z0-9]{6}$/.test(cleanCode)) {
      setNotice({
        kind: 'err',
        text: 'El código de sala debe tener exactamente 6 caracteres alfanuméricos.',
      });
      return;
    }
    if (cleanNick.length < 2) {
      setNotice({ kind: 'err', text: 'Ingresá un apodo de al menos 2 caracteres.' });
      return;
    }

    setNotice({
      kind: 'ok',
      text: `Formato válido para la sala ${cleanCode}. El ingreso a salas reales con Supabase Realtime se habilita en la Fase 04 (Multiplayer).`,
    });
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="space-y-3 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--gold)] text-[#1a1442] shadow-[0_5px_0_var(--gold2)]">
          <QrCode className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)]">
          Unirse a una partida
        </h1>
        <p className="text-sm text-[var(--soft)]">
          Ingresá el código de 6 dígitos compartido por el anfitrión o escaneá el QR de la sala.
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

        <button type="submit" className="btn-gold w-full py-3.5 text-base">
          Entrar al juego
        </button>

        {notice && (
          <p
            role="status"
            className={`rounded-2xl p-3.5 text-xs font-semibold leading-relaxed ${
              notice.kind === 'ok'
                ? 'bg-[var(--mint)] text-[#1a1442]'
                : 'border-2 border-[var(--coral)] bg-[var(--dim)] text-[var(--coral)]'
            }`}
          >
            {notice.text}
          </p>
        )}
      </form>
    </div>
  );
}
