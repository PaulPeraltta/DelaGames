'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Maximize2,
  Minimize2,
  Play,
  PlusCircle,
  QrCode,
  Shield,
  Sliders,
  User,
  Users,
  X,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import type { MilRazonesSnapshot } from './MilRazonesPlayer';
import type { MilRazonesRoomSnapshot } from './MilRazonesRoomPlayer';

/** Los reproductores de juego se descargan solo al abrir el juego, no con cada página. */
function PlayerLoading() {
  return (
    <p role="status" className="py-10 text-center text-sm font-semibold text-[#c9c2f0]">
      Cargando juego…
    </p>
  );
}

const MilRazonesPlayer = dynamic(
  () => import('./MilRazonesPlayer').then((m) => m.MilRazonesPlayer),
  { loading: PlayerLoading },
);
const MilRazonesRoomPlayer = dynamic(
  () => import('./MilRazonesRoomPlayer').then((m) => m.MilRazonesRoomPlayer),
  { loading: PlayerLoading },
);
import { useSession } from '@/hooks/useSession';
import { canLaunch, describeMissing, type ConformanceReport } from '@/game-engine/conformance';
import type { GameModule } from '@/game-engine/types';
import {
  AGE_GROUP_LABELS,
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  MODALITY_LABELS,
  STATUS_LABELS,
  type GameModality,
} from '@/types/domain';

type LauncherView = 'menu' | 'individual' | 'playing_solo' | 'create' | 'join' | 'playing_room';

/** Etiqueta de disponibilidad: sale de la conformidad del juego, no de su estado en la base. */
export function launchBadgeLabel(game: GameModule): 'Jugable' | 'Pronto' | 'Solo desarrollo' {
  const decision = canLaunch(game);
  if (decision.bypassed) return 'Solo desarrollo';
  return decision.allowed ? 'Jugable' : 'Pronto';
}

interface GameLauncherButtonProps {
  game: GameModule;
  label?: string;
  className?: string;
}

export function GameLauncherButton({
  game,
  label = 'Iniciar juego',
  className = 'btn-gold btn-lg',
}: GameLauncherButtonProps) {
  const [open, setOpen] = useState(false);
  const decision = canLaunch(game);

  if (!decision.allowed) {
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        title="Este juego todavía no está disponible"
        className={`${className} cursor-not-allowed opacity-60`}
      >
        Pronto
      </button>
    );
  }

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

export function GameDetailsButton({
  game,
  label = 'Ver detalles',
  className = 'inline-flex items-center justify-center gap-1.5 rounded-[14px] border-2 border-[#4a3f94] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#241c55]',
}: GameLauncherButtonProps) {
  const [stage, setStage] = useState<'closed' | 'modal' | 'playing'>('closed');

  return (
    <>
      <button type="button" onClick={() => setStage('modal')} className={className}>
        {label}
      </button>

      {stage === 'modal' && (
        <GameDetailModal
          game={game}
          onClose={() => setStage('closed')}
          onLaunch={() => setStage('playing')}
        />
      )}

      {stage === 'playing' && (
        <GameOverlay game={game} onClose={() => setStage('closed')} />
      )}
    </>
  );
}

interface GameDetailModalProps {
  game: GameModule;
  onClose: () => void;
  onLaunch: () => void;
}

/**
 * Modal de detalle estilo Roblox: se abre por encima de la página actual sin
 * sacarte de Inicio / Categorías / Juegos. Desde acá tocás "Iniciar juego".
 */
export function GameDetailModal({ game, onClose, onLaunch }: GameDetailModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detalles de ${game.name}`}
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[#0d0924]/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[26px] border-2 border-[var(--line)] bg-[var(--panel)] text-[var(--ink)] shadow-2xl sm:rounded-[26px]"
      >
        {/* Portada superior del modal */}
        <div
          className={`relative flex min-h-48 flex-col justify-between overflow-hidden bg-gradient-to-br p-5 text-white sm:min-h-56 sm:p-6 ${game.theme.accentClass}`}
        >
          {game.coverImage && (
            <>
              <Image
                src={game.coverImage}
                alt={`Portada de ${game.name}`}
                fill
                sizes="(max-width: 672px) 100vw, 672px"
                className="object-cover object-right"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--navy)] via-[var(--navy)]/60 to-[var(--navy)]/30"
              />
            </>
          )}

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-[var(--navy)]/80 px-3 py-1 text-xs font-bold text-[var(--mint)]">
                {game.theme.mood}
              </span>
              {launchBadgeLabel(game) !== 'Jugable' ? (
                <span className="rounded-full bg-[var(--gold)] px-2.5 py-0.5 text-xs font-extrabold text-[var(--navy)]">
                  {launchBadgeLabel(game)}
                </span>
              ) : (
                <span className="rounded-full bg-[var(--mint)] px-2.5 py-0.5 text-xs font-extrabold text-[var(--navy)]">
                  Jugable
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana del juego"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--navy)]/80 text-white transition hover:bg-[var(--navy)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative z-10 mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-white/80">
                {STATUS_LABELS[game.status]} · v{game.version}
              </p>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{game.name}</h2>
            </div>

            {canLaunch(game).allowed ? (
              <button
                type="button"
                onClick={onLaunch}
                className="btn-gold btn-lg w-full sm:w-auto"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                Iniciar juego
              </button>
            ) : (
              <button
                type="button"
                disabled
                aria-disabled="true"
                title="Este juego todavía no está disponible"
                className="btn-gold btn-lg w-full cursor-not-allowed opacity-60 sm:w-auto"
              >
                Pronto
              </button>
            )}
          </div>
        </div>

        {/* Contenido scrolleable del modal */}
        <div className="space-y-5 overflow-y-auto p-5 sm:p-6">
          {/* Estadísticas rápidas */}
          <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
            <div className="rounded-2xl border-2 border-[var(--line)] bg-[var(--dim)]/50 p-2.5">
              <p className="inline-flex items-center gap-1 font-semibold text-[var(--soft)]">
                <Clock className="h-3.5 w-3.5 text-[var(--gold-text)]" aria-hidden="true" />
                Duración
              </p>
              <p className="mt-0.5 font-extrabold text-[var(--ink)]">~{game.estimatedMinutes} min</p>
            </div>
            <div className="rounded-2xl border-2 border-[var(--line)] bg-[var(--dim)]/50 p-2.5">
              <p className="inline-flex items-center gap-1 font-semibold text-[var(--soft)]">
                <Users className="h-3.5 w-3.5 text-[var(--mint-text)]" aria-hidden="true" />
                Jugadores
              </p>
              <p className="mt-0.5 font-extrabold text-[var(--ink)]">
                {game.minPlayers}–{game.maxPlayers}
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[var(--line)] bg-[var(--dim)]/50 p-2.5">
              <p className="inline-flex items-center gap-1 font-semibold text-[var(--soft)]">
                <Shield className="h-3.5 w-3.5 text-[var(--danger-text)]" aria-hidden="true" />
                Dificultad
              </p>
              <p className="mt-0.5 font-extrabold text-[var(--ink)]">
                {DIFFICULTY_LABELS[game.difficulty]}
              </p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[var(--soft)]">{game.description}</p>

          <div className="space-y-2.5">
            <h3 className="text-sm font-extrabold text-[var(--ink)]">Cómo se juega</h3>
            <ol className="space-y-2 text-xs sm:text-sm">
              {game.instructions.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--gold)] text-xs font-extrabold text-[var(--navy)] shadow-[0_2px_0_var(--gold2)]">
                    {idx + 1}
                  </span>
                  <span className="pt-0.5 text-[var(--ink)]">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-wrap gap-1.5 border-t-2 border-[var(--line)]/50 pt-4">
            {game.modalities.map((m) => (
              <span
                key={m}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--dim)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)]"
              >
                <CheckCircle2 className="h-3 w-3 text-[var(--mint-text)]" aria-hidden="true" />
                {MODALITY_LABELS[m]}
              </span>
            ))}
            {game.categories.map((cat) => (
              <span
                key={cat}
                className="rounded-full border border-[var(--line)] px-2.5 py-1 text-xs font-semibold text-[var(--soft)]"
              >
                {CATEGORY_LABELS[cat]}
              </span>
            ))}
            {game.ageGroups.map((age) => (
              <span
                key={age}
                className="rounded-full border border-[var(--line)] px-2.5 py-1 text-xs font-semibold text-[var(--soft)]"
              >
                {AGE_GROUP_LABELS[age]}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

interface GameOverlayProps {
  game: GameModule;
  onClose: () => void;
}

/**
 * Escenario a pantalla completa montado en `document.body` (`z-[100]`).
 * Oculta por completo header, footer y navegación de la plataforma: SOLO el juego.
 */
/**
 * Entrada única al juego a pantalla completa. Si el juego no cumple el checklist de
 * conformidad (docs/juegos/05-checklist-de-conformidad.md) no se monta: se muestra el aviso.
 */
export function GameOverlay({ game, onClose }: GameOverlayProps) {
  const decision = canLaunch(game);
  if (!decision.allowed) {
    return <GameBlockedOverlay game={game} report={decision.report} onClose={onClose} />;
  }
  return (
    <>
      {decision.bypassed && (
        <div
          role="status"
          className="pointer-events-none fixed inset-x-0 top-0 z-[110] bg-[var(--coral)] px-3 py-1 text-center text-xs font-extrabold text-[var(--navy)]"
        >
          Modo desarrollo: este juego NO cumple el checklist ({decision.report.missing.length} pendientes)
        </div>
      )}
      <GameOverlayInner game={game} onClose={onClose} />
    </>
  );
}

function GameBlockedOverlay({
  game,
  report,
  onClose,
}: {
  game: GameModule;
  report: ConformanceReport;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${game.name} todavía no está disponible`}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--navy)]/90 p-4"
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-[24px] border-2 border-[var(--line)] bg-[var(--panel)] p-5 text-[var(--ink)]">
        <h2 className="text-xl font-extrabold">{game.name} todavía no está disponible</h2>
        <p className="mt-2 text-sm text-[var(--soft)]">
          Estamos terminando este juego. Va a estar listo pronto.
        </p>
        {process.env.NODE_ENV !== 'production' && (
          <div className="mt-4 rounded-2xl bg-[var(--dim)] p-3 text-xs">
            <p className="font-extrabold">
              Solo desarrollo: faltan {report.missing.length} de {report.total} requisitos
            </p>
            <ul className="mt-2 space-y-1">
              {report.missing.map((m) => (
                <li key={m.item.id}>
                  {m.item.number}. {m.item.label} <span className="text-[var(--soft)]">— {m.detail}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[var(--soft)]">{describeMissing(report)}</p>
          </div>
        )}
        <button type="button" onClick={onClose} className="btn-gold btn-lg mt-5 w-full">
          Entendido
        </button>
      </div>
    </div>,
    document.body,
  );
}

function GameOverlayInner({ game, onClose }: GameOverlayProps) {
  const { profile } = useSession();
  const [mounted, setMounted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [view, setView] = useState<LauncherView>('menu');
  const stageRef = useRef<HTMLDivElement | null>(null);

  const supportsSolo =
    game.modalities.includes('individual') || game.modalities.includes('practica_libre');
  const groupModalities = game.modalities.filter(
    (m) => m !== 'individual' && m !== 'practica_libre',
  );

  const [modality, setModality] = useState<GameModality>(
    groupModalities[0] ?? game.modalities[0] ?? 'multijugador_competitivo',
  );
  const [configValues, setConfigValues] = useState<Record<string, number | boolean | string>>(() =>
    Object.fromEntries(game.configSchema.map((f) => [f.key, f.defaultValue])),
  );
  const [soloNotice, setSoloNotice] = useState<string | null>(null);
  const [startingSolo, setStartingSolo] = useState(false);
  const [activeSolo, setActiveSolo] = useState<{
    sessionId: string;
    token: string;
    snapshot: MilRazonesSnapshot;
  } | null>(null);
  const [teamsEnabled, setTeamsEnabled] = useState(false);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [joiningRoom, setJoiningRoom] = useState(false);
  const [activeRoom, setActiveRoom] = useState<{
    role: 'host' | 'player';
    code: string;
    token: string;
    joinUrls?: string[];
    snapshot: MilRazonesRoomSnapshot;
  } | null>(null);
  const [createNotice, setCreateNotice] = useState<string | null>(null);

  const [code, setCode] = useState('');
  const [nickname, setNickname] = useState(profile?.nickname ?? '');
  const [joinNotice, setJoinNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setMounted(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        onClose();
      }
    };
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFsChange);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFsChange);
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, [onClose]);

  async function toggleBrowserFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
      }
    } catch {
      // Algunos navegadores móviles no soportan Fullscreen API; el overlay igual cubre 100dvh.
    }
  }

  async function startSoloSession() {
    if (game.id !== 'mil-razones') {
      const summary = game.configSchema
        .map((f) => `${f.label}: ${String(configValues[f.key])}`)
        .join(' · ');
      setSoloNotice(
        `Partida individual configurada para "${game.name}" (${summary}). El adaptador jugable de este módulo se integra en Fase 06.`,
      );
      return;
    }

    setStartingSolo(true);
    setSoloNotice(null);
    try {
      const res = await fetch('/api/game-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: game.id,
          config: configValues,
        }),
      });
      const data = (await res.json()) as {
        sessionId?: string;
        token?: string;
        snapshot?: MilRazonesSnapshot;
        error?: string;
      };
      if (!res.ok || !data.sessionId || !data.token || !data.snapshot) {
        setSoloNotice(data.error ?? 'No se pudo iniciar la partida.');
        return;
      }
      setActiveSolo({
        sessionId: data.sessionId,
        token: data.token,
        snapshot: data.snapshot,
      });
      setView('playing_solo');
    } catch {
      setSoloNotice('No se pudo conectar con el servidor para iniciar el juego.');
    } finally {
      setStartingSolo(false);
    }
  }

  function handleStartSolo(e: React.FormEvent) {
    e.preventDefault();
    void startSoloSession();
  }

  async function handleCreateRoom(e: React.FormEvent) {
    e.preventDefault();
    if (game.id !== 'mil-razones') {
      const summary = game.configSchema
        .map((f) => `${f.label}: ${String(configValues[f.key])}`)
        .join(' · ');
      setCreateNotice(
        `Sala configurada para "${game.name}" (${MODALITY_LABELS[modality]} · ${summary}). El adaptador jugable de este módulo se integra en Fase 06.`,
      );
      return;
    }

    setCreatingRoom(true);
    setCreateNotice(null);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: game.id,
          modality,
          teamsEnabled,
          hostNickname: profile?.nickname || 'Anfitrión',
          config: configValues,
        }),
      });
      const data = (await res.json()) as {
        code?: string;
        hostToken?: string;
        joinUrls?: string[];
        snapshot?: MilRazonesRoomSnapshot;
        error?: string;
      };
      if (!res.ok || !data.code || !data.hostToken || !data.snapshot) {
        setCreateNotice(data.error ?? 'No se pudo crear la sala.');
        return;
      }
      setActiveRoom({
        role: 'host',
        code: data.code,
        token: data.hostToken,
        joinUrls: data.joinUrls,
        snapshot: data.snapshot,
      });
      setView('playing_room');
    } catch {
      setCreateNotice('No se pudo conectar con el servidor para crear la sala.');
    } finally {
      setCreatingRoom(false);
    }
  }

  async function handleJoinRoom(e: React.FormEvent) {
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

    setJoiningRoom(true);
    setJoinNotice(null);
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
        setJoinNotice({
          kind: 'err',
          text: data.error ?? 'No se pudo ingresar a la sala.',
        });
        return;
      }
      setActiveRoom({
        role: 'player',
        code: cleanCode,
        token: data.playerToken,
        snapshot: data.snapshot,
      });
      setView('playing_room');
    } catch {
      setJoinNotice({ kind: 'err', text: 'No se pudo conectar con el servidor.' });
    } finally {
      setJoiningRoom(false);
    }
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
                  className="mt-2 w-full rounded-xl border-2 border-[#4a3f94] bg-[var(--navy)] px-3 py-2 text-sm font-bold text-white focus:border-[var(--gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
                />
              )}
              {field.type === 'select' && (
                <select
                  id={`${prefix}-${field.key}`}
                  value={String(value)}
                  onChange={(e) =>
                    setConfigValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  className="mt-2 w-full rounded-xl border-2 border-[#4a3f94] bg-[var(--navy)] px-3 py-2 text-sm font-bold text-white focus:border-[var(--gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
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
                    className="h-4 w-4 accent-[var(--gold)]"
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

  if (!mounted) return null;

  return createPortal(
    <div
      ref={stageRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Jugando ${game.name}`}
      className="fixed inset-0 z-[100] flex h-dvh w-screen flex-col overflow-hidden bg-[var(--navy)] text-white"
    >
      {/* Fondo atmosférico en menú; en partida activa fondo puro #1a1442 del juego */}
      {view !== 'playing_solo' && view !== 'playing_room' && game.coverImage ? (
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
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[var(--navy)]/85 via-[var(--navy)]/85 to-[var(--navy)]/95"
          />
        </>
      ) : view !== 'playing_solo' && view !== 'playing_room' ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[#4a3f94]/30 blur-3xl"
        />
      ) : null}

      {/* Controles flotantes mínimos del juego (sin barra de la plataforma) */}
      <div className="relative z-20 flex items-center justify-between gap-2 px-4 pt-3.5 sm:px-6 sm:pt-4">
        <div className="flex items-center gap-2">
          {view !== 'menu' && (
            <button
              type="button"
              onClick={() => {
                setActiveSolo(null);
                setActiveRoom(null);
                setView('menu');
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#4a3f94] bg-[#241c55]/90 px-3 py-1.5 text-xs font-bold text-[#c9c2f0] transition hover:bg-[#2b2363] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Modos
            </button>
          )}
          <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--gold)]/90 sm:text-sm">
            {game.name}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleBrowserFullscreen()}
            aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            className="hidden h-9 w-9 items-center justify-center rounded-xl border border-[#4a3f94] bg-[#241c55]/90 text-[#c9c2f0] transition hover:bg-[#2b2363] hover:text-white sm:inline-flex"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Salir del juego"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#4a3f94] bg-[#241c55]/90 px-3 py-1.5 text-xs font-extrabold text-white transition hover:border-[var(--coral)] hover:bg-[#2b2363]"
          >
            <X className="h-4 w-4 text-[var(--coral)]" aria-hidden="true" />
            Salir
          </button>
        </div>
      </div>

      {/* Escenario inmersivo */}
      <div
        className={`relative z-10 flex flex-1 flex-col overflow-y-auto ${
          view === 'playing_solo' || view === 'playing_room'
            ? 'px-4 pb-6 pt-2 sm:px-10 sm:pb-8'
            : 'items-center justify-center px-4 py-6 sm:px-6'
        }`}
      >
        <div
          className={
            view === 'playing_solo' || view === 'playing_room'
              ? 'mx-auto flex w-full max-w-6xl flex-1 flex-col'
              : 'w-full max-w-3xl'
          }
        >
          {view === 'menu' && (
            <div className="space-y-8 text-center">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2b2363] px-4 py-1.5 text-xs font-bold text-[var(--mint)]">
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
                    className="group flex flex-col items-center justify-between gap-4 rounded-[22px] border-2 border-[var(--gold)] bg-[#241c55] p-6 text-center shadow-[0_6px_0_var(--gold2)] transition hover:-translate-y-1 active:translate-y-0.5"
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--gold)] text-[var(--navy)]">
                      <User className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <div className="space-y-1">
                      <p className="text-xl font-extrabold text-[var(--gold)]">Individual</p>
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
                  className="group flex flex-col items-center justify-between gap-4 rounded-[22px] border-2 border-[var(--mint)] bg-[#241c55] p-6 text-center shadow-[0_6px_0_var(--mint2)] transition hover:-translate-y-1 active:translate-y-0.5"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--mint)] text-[var(--navy)]">
                    <Users className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <p className="text-xl font-extrabold text-[var(--mint)]">Crear sala</p>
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
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2b2363] text-[var(--gold)]">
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
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2b2363] px-3 py-1 text-xs font-bold text-[var(--gold)]">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  Modo individual
                </span>
                <h2 className="text-2xl font-extrabold">Configurá tu partida</h2>
              </div>

              {renderConfigFields('solo')}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button type="submit" disabled={startingSolo} className="btn-gold btn-lg disabled:opacity-50">
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  {startingSolo ? 'Iniciando…' : 'Comenzar ahora'}
                </button>
                <button
                  type="button"
                  onClick={() => setView('menu')}
                  className="btn-ghost-dark"
                >
                  Cambiar modo
                </button>
              </div>

              {soloNotice && (
                <p
                  role="status"
                  className="rounded-2xl bg-[var(--mint)] p-3.5 text-xs font-bold leading-relaxed text-[var(--navy)]"
                >
                  {soloNotice}
                </p>
              )}
            </form>
          )}

          {view === 'playing_solo' && activeSolo && (
            <MilRazonesPlayer
              key={activeSolo.sessionId}
              sessionId={activeSolo.sessionId}
              token={activeSolo.token}
              initialSnapshot={activeSolo.snapshot}
              onPlayAgain={() => void startSoloSession()}
              onBackToMenu={() => {
                setActiveSolo(null);
                setView('menu');
              }}
            />
          )}

          {view === 'create' && (
            <form
              onSubmit={handleCreateRoom}
              className="mx-auto max-w-2xl space-y-5 rounded-[24px] border-2 border-[#4a3f94] bg-[#241c55]/90 p-6"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2b2363] px-3 py-1 text-xs font-bold text-[var(--mint)]">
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
                  className="w-full rounded-xl border-2 border-[#4a3f94] bg-[var(--navy)] px-3.5 py-2.5 text-sm font-bold text-white focus:border-[var(--gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
                >
                  {(groupModalities.length > 0 ? groupModalities : game.modalities).map((m) => (
                    <option key={m} value={m}>
                      {MODALITY_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border-2 border-[#4a3f94] bg-[var(--navy)]/70 p-3.5 text-sm font-semibold text-white">
                <input
                  type="checkbox"
                  checked={teamsEnabled}
                  onChange={(e) => setTeamsEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[var(--gold)]"
                />
                <span>Activar equipos automáticos (Equipo Dorado vs Equipo Menta)</span>
              </label>

              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#c9c2f0]">
                  <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
                  Reglas de la sala
                </p>
                {renderConfigFields('room')}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button type="submit" disabled={creatingRoom} className="btn-mint btn-lg disabled:opacity-50">
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  {creatingRoom ? 'Creando sala…' : 'Abrir sala'}
                </button>
                <button
                  type="button"
                  onClick={() => setView('menu')}
                  className="btn-ghost-dark"
                >
                  Cambiar modo
                </button>
              </div>

              {createNotice && (
                <p
                  role="status"
                  className="rounded-2xl bg-[var(--mint)] p-3.5 text-xs font-bold leading-relaxed text-[var(--navy)]"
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
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2b2363] px-3 py-1 text-xs font-bold text-[var(--gold)]">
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
                  className="w-full rounded-[14px] border-2 border-[#4a3f94] bg-[var(--navy)] px-4 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.28em] text-white uppercase focus:border-[var(--gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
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
                  className="w-full rounded-[14px] border-2 border-[#4a3f94] bg-[var(--navy)] px-4 py-3 text-base font-semibold text-white focus:border-[var(--gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
                />
              </div>

              <button type="submit" disabled={joiningRoom} className="btn-gold btn-lg w-full disabled:opacity-50">
                {joiningRoom ? 'Entrando…' : 'Entrar a la sala'}
              </button>

              {joinNotice && (
                <p
                  role="status"
                  className={`rounded-2xl p-3.5 text-xs font-bold leading-relaxed ${
                    joinNotice.kind === 'ok'
                      ? 'bg-[var(--mint)] text-[var(--navy)]'
                      : 'border-2 border-[var(--coral)] bg-[var(--navy)] text-[var(--coral)]'
                  }`}
                >
                  {joinNotice.text}
                </p>
              )}
            </form>
          )}

          {view === 'playing_room' && activeRoom && (
            <MilRazonesRoomPlayer
              role={activeRoom.role}
              code={activeRoom.code}
              token={activeRoom.token}
              joinUrls={activeRoom.joinUrls}
              initialSnapshot={activeRoom.snapshot}
              onExit={() => {
                setActiveRoom(null);
                setView('menu');
              }}
            />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
