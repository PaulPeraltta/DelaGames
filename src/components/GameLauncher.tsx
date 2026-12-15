'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Play,
  PlusCircle,
  QrCode,
  Sliders,
  User,
  Users,
  X,
} from 'lucide-react';
import { useSession } from '@/hooks/useSession';
import type { GameModule } from '@/game-engine/types';
import { MODALITY_LABELS, type GameModality } from '@/types/domain';

type LauncherView = 'menu' | 'individual' | 'create' | 'join';

interface GameLauncherButtonProps {
  game: GameModule;
  label?: string;
  className?: string;
}

export function GameLauncherButton({
  game,
  label = 'Iniciar juego',
  className = 'btn-gold text-base px-6 py-3.5',
}: GameLauncherButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        <Play className="h-5 w-5 fill-current" aria-hidden="true" />
        {label}
      </button>

      {open && <GameOverlay game={game} onClose={() => setOpen(false)} />}
    </>
  );
}

interface GameOverlayProps {
  game: GameModule;
  onClose: () => void;
}

function GameOverlay({ game, onClose }: GameOverlayProps) {
  const { profile } = useSession();
  const [view, setView] = useState<LauncherView>('menu');

  const supportsSolo =
    game.modalities.includes('individual') || game.modalities.includes('practica_libre');
  const groupModalities = game.modalities.filter(
    (m) => m !== 'individual' && m !== 'practica_libre',
  );

  // Estado de configuración compartida (individual y crear sala)
  const [modality, setModality] = useState<GameModality>(
    groupModalities[0] ?? game.modalities[0] ?? 'multijugador_competitivo',
  );
  const [configValues, setConfigValues] = useState<Record<string, number | boolean | string>>(() =>
    Object.fromEntries(game.configSchema.map((f) => [f.key, f.defaultValue])),
  );
  const [soloNotice, setSoloNotice] = useState<string | null>(null);
  const [createNotice, setCreateNotice] = useState<string | null>(null);

  // Estado de unirse a sala
  const [code, setCode] = useState('');
  const [nickname, setNickname] = useState(profile?.nickname ?? '');
  const [joinNotice, setJoinNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  function handleStartSolo(e: React.FormEvent) {
    e.preventDefault();
    const summary = game.configSchema
      .map((f) => `${f.label}: ${String(configValues[f.key])}`)
      .join(' · ');
    setSoloNotice(
      `Partida individual configurada para "${game.name}" (${summary}). El motor jugable de rondas se activa en Fase 03 (Game Engine).`,
    );
  }

  function handleCreateRoom(e: React.FormEvent) {
    e.preventDefault();
    const summary = game.configSchema
      .map((f) => `${f.label}: ${String(configValues[f.key])}`)
      .join(' · ');
    setCreateNotice(
      `Sala lista para "${game.name}" (${MODALITY_LABELS[modality]} · ${summary}). El lobby en tiempo real con código y QR se activa en Fase 04 (Multiplayer).`,
    );
  }

  function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanNick = nickname.trim();

    if (!/^[A-Z0-9]{6}$/.test(cleanCode)) {
      setJoinNotice({
        kind: 'err',
        text: 'El código de sala debe tener exactamente 6 caracteres alfanuméricos.',
      });
      return;
    }
    if (cleanNick.length < 2) {
      setJoinNotice({ kind: 'err', text: 'Ingresá un apodo de al menos 2 caracteres.' });
      return;
    }

    setJoinNotice({
      kind: 'ok',
      text: `Código ${cleanCode} validado para "${game.name}". La conexión en vivo con Supabase Realtime se habilita en Fase 04.`,
    });
  }

  function renderConfigFields(prefix: string) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {game.configSchema.map((field) => {
          const value = configValues[field.key] ?? field.defaultValue;
          return (
            <div
              key={field.key}
              className="rounded-2xl border-2 border-[#4a3f94] bg-[#241c55] p-3.5 text-left"
            >
              <label
                htmlFor={`${prefix}-${field.key}`}
                className="block text-xs font-bold text-[#c9c2f0]"
              >
                {field.label}
              </label>
              {field.type === 'number' && (
                <input
                  id={`${prefix}-${field.key}`}
                  type="number"
                  min={field.min}
                  max={field.max}
                  value={Number(value)}
                  onChange={(e) =>
                    setConfigValues((prev) => ({
                      ...prev,
                      [field.key]: Number(e.target.value),
                    }))
                  }
                  className="mt-2 w-full rounded-xl border-2 border-[#4a3f94] bg-[#1a1442] px-3 py-2 text-sm font-bold text-white focus:border-[#ffcf5a] focus:outline-none"
                />
              )}
              {field.type === 'select' && (
                <select
                  id={`${prefix}-${field.key}`}
                  value={String(value)}
                  onChange={(e) =>
                    setConfigValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  className="mt-2 w-full rounded-xl border-2 border-[#4a3f94] bg-[#1a1442] px-3 py-2 text-sm font-bold text-white focus:border-[#ffcf5a] focus:outline-none"
                >
                  {(field.options ?? []).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}
              {field.type === 'boolean' && (
                <label className="mt-2.5 flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-white">
                  <input
                    id={`${prefix}-${field.key}`}
                    type="checkbox"
                    checked={Boolean(value)}
                    onChange={(e) =>
                      setConfigValues((prev) => ({
                        ...prev,
                        [field.key]: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#ffcf5a]"
                  />
                  <span>{Boolean(value) ? 'Activado' : 'Desactivado'}</span>
                </label>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Ejecutando ${game.name}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#1a1442] text-white"
    >
      {/* Barra superior del juego */}
      <div
        className={`flex items-center justify-between gap-3 border-b-2 border-[#4a3f94] bg-gradient-to-r px-4 py-3 sm:px-6 ${game.theme.accentClass}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {view !== 'menu' && (
            <button
              type="button"
              onClick={() => setView('menu')}
              className="inline-flex items-center gap-1 rounded-xl bg-[#1a1442]/60 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#1a1442]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Modos
            </button>
          )}
          <div className="min-w-0">
            <p className="truncate text-base font-extrabold tracking-tight sm:text-lg">
              {game.name}
            </p>
            <p className="text-[11px] font-semibold text-white/85">
              DelaGames · {game.theme.mood}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Salir del juego"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1a1442]/75 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-[#1a1442] sm:text-sm"
        >
          <X className="h-4 w-4 text-[#ff8a6b]" aria-hidden="true" />
          Salir
        </button>
      </div>

      {/* Escenario principal del juego */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8 sm:px-6">
        {game.coverImage ? (
          <>
            <Image
              src={game.coverImage}
              alt=""
              fill
              sizes="100vw"
              className="pointer-events-none object-cover opacity-20 blur-[2px]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1a1442]/85 via-[#1a1442]/80 to-[#1a1442]/95"
            />
          </>
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[#4a3f94]/30 blur-3xl"
          />
        )}

        <div className="relative w-full max-w-3xl">
          {view === 'menu' && (
            <div className="space-y-8 text-center">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2b2363] px-4 py-1.5 text-xs font-bold text-[#8ff0d6]">
                  Elegí cómo querés jugar
                </span>
                <h2 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
                  {game.name}
                </h2>
                <p className="mx-auto max-w-xl text-sm text-[#c9c2f0] sm:text-base">
                  {game.shortDescription}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {supportsSolo && (
                  <button
                    type="button"
                    onClick={() => {
                      setSoloNotice(null);
                      setView('individual');
                    }}
                    className="group flex flex-col items-center justify-between gap-4 rounded-[22px] border-2 border-[#ffcf5a] bg-[#241c55] p-6 text-center shadow-[0_6px_0_#b8892a] transition hover:-translate-y-1 active:translate-y-0.5"
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ffcf5a] text-[#1a1442]">
                      <User className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <div className="space-y-1">
                      <p className="text-xl font-extrabold text-[#ffcf5a]">Individual</p>
                      <p className="text-xs leading-relaxed text-[#c9c2f0]">
                        Jugá solo a tu ritmo o en modo práctica libre.
                      </p>
                    </div>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setCreateNotice(null);
                    setView('create');
                  }}
                  className="group flex flex-col items-center justify-between gap-4 rounded-[22px] border-2 border-[#8ff0d6] bg-[#241c55] p-6 text-center shadow-[0_6px_0_#3fae94] transition hover:-translate-y-1 active:translate-y-0.5"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8ff0d6] text-[#1a1442]">
                    <Users className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <p className="text-xl font-extrabold text-[#8ff0d6]">Crear sala</p>
                    <p className="text-xs leading-relaxed text-[#c9c2f0]">
                      Armá una partida para amigos, familia o proyector.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setJoinNotice(null);
                    setView('join');
                  }}
                  className="group flex flex-col items-center justify-between gap-4 rounded-[22px] border-2 border-[#4a3f94] bg-[#241c55] p-6 text-center shadow-[0_6px_0_#2b2363] transition hover:-translate-y-1 hover:border-[#6b5fc4] active:translate-y-0.5"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2b2363] text-[#ffcf5a]">
                    <QrCode className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <p className="text-xl font-extrabold text-white">Unirse a sala</p>
                    <p className="text-xs leading-relaxed text-[#c9c2f0]">
                      Ingresá con un código de 6 dígitos o QR.
                    </p>
                  </div>
                </button>
              </div>
            </div>
          )}

          {view === 'individual' && (
            <form
              onSubmit={handleStartSolo}
              className="mx-auto max-w-2xl space-y-5 rounded-[24px] border-2 border-[#4a3f94] bg-[#241c55]/90 p-6"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2b2363] px-3 py-1 text-xs font-bold text-[#ffcf5a]">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  Modo individual
                </span>
                <h2 className="text-2xl font-extrabold">Configurá tu partida</h2>
              </div>

              {renderConfigFields('solo')}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button type="submit" className="btn-gold text-base">
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Comenzar ahora
                </button>
                <button
                  type="button"
                  onClick={() => setView('menu')}
                  className="rounded-[14px] border-2 border-[#4a3f94] px-4 py-3 text-sm font-semibold text-[#c9c2f0] hover:bg-[#2b2363]"
                >
                  Cambiar modo
                </button>
              </div>

              {soloNotice && (
                <p
                  role="status"
                  className="rounded-2xl bg-[#8ff0d6] p-3.5 text-xs font-bold leading-relaxed text-[#1a1442]"
                >
                  {soloNotice}
                </p>
              )}
            </form>
          )}

          {view === 'create' && (
            <form
              onSubmit={handleCreateRoom}
              className="mx-auto max-w-2xl space-y-5 rounded-[24px] border-2 border-[#4a3f94] bg-[#241c55]/90 p-6"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2b2363] px-3 py-1 text-xs font-bold text-[#8ff0d6]">
                  <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Crear sala en vivo
                </span>
                <h2 className="text-2xl font-extrabold">Armá tu sala de {game.name}</h2>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="overlay-modality"
                  className="block text-xs font-bold uppercase tracking-wider text-[#c9c2f0]"
                >
                  Modalidad
                </label>
                <select
                  id="overlay-modality"
                  value={modality}
                  onChange={(e) => setModality(e.target.value as GameModality)}
                  className="w-full rounded-xl border-2 border-[#4a3f94] bg-[#1a1442] px-3.5 py-2.5 text-sm font-bold text-white focus:border-[#ffcf5a] focus:outline-none"
                >
                  {(groupModalities.length > 0 ? groupModalities : game.modalities).map((m) => (
                    <option key={m} value={m}>
                      {MODALITY_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#c9c2f0]">
                  <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
                  Reglas de la sala
                </p>
                {renderConfigFields('room')}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button type="submit" className="btn-mint text-base">
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  Abrir sala
                </button>
                <button
                  type="button"
                  onClick={() => setView('menu')}
                  className="rounded-[14px] border-2 border-[#4a3f94] px-4 py-3 text-sm font-semibold text-[#c9c2f0] hover:bg-[#2b2363]"
                >
                  Cambiar modo
                </button>
              </div>

              {createNotice && (
                <p
                  role="status"
                  className="rounded-2xl bg-[#8ff0d6] p-3.5 text-xs font-bold leading-relaxed text-[#1a1442]"
                >
                  {createNotice}
                </p>
              )}
            </form>
          )}

          {view === 'join' && (
            <form
              onSubmit={handleJoinRoom}
              className="mx-auto max-w-md space-y-4 rounded-[24px] border-2 border-[#4a3f94] bg-[#241c55]/90 p-6"
            >
              <div className="space-y-1 text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2b2363] px-3 py-1 text-xs font-bold text-[#ffcf5a]">
                  <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                  Unirse a sala
                </span>
                <h2 className="text-2xl font-extrabold">{game.name}</h2>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="overlay-code" className="block text-sm font-semibold text-[#c9c2f0]">
                  Código de sala
                </label>
                <input
                  id="overlay-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))}
                  placeholder="482910"
                  autoComplete="off"
                  className="w-full rounded-[14px] border-2 border-[#4a3f94] bg-[#1a1442] px-4 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.28em] text-white uppercase focus:border-[#ffcf5a] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="overlay-nick" className="block text-sm font-semibold text-[#c9c2f0]">
                  Tu nombre o apodo
                </label>
                <input
                  id="overlay-nick"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value.slice(0, 25))}
                  placeholder="Ej: Pastora Marcela"
                  autoComplete="off"
                  className="w-full rounded-[14px] border-2 border-[#4a3f94] bg-[#1a1442] px-4 py-3 text-base font-semibold text-white focus:border-[#ffcf5a] focus:outline-none"
                />
              </div>

              <button type="submit" className="btn-gold w-full py-3.5 text-base">
                Entrar a la sala
              </button>

              {joinNotice && (
                <p
                  role="status"
                  className={`rounded-2xl p-3.5 text-xs font-bold leading-relaxed ${
                    joinNotice.kind === 'ok'
                      ? 'bg-[#8ff0d6] text-[#1a1442]'
                      : 'border-2 border-[#ff8a6b] bg-[#1a1442] text-[#ff8a6b]'
                  }`}
                >
                  {joinNotice.text}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
