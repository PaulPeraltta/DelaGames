'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Clock, Play, Users } from 'lucide-react';
import { GameDetailModal, GameOverlay } from './GameLauncher';
import type { GameModule } from '@/game-engine/types';
import { DIFFICULTY_LABELS } from '@/types/domain';
import { cn } from '@/utils/cn';

interface GameCardProps {
  game: GameModule;
  className?: string;
}

export function GameCard({ game, className }: GameCardProps) {
  const [stage, setStage] = useState<'closed' | 'modal' | 'playing'>('closed');

  return (
    <>
      <button
        type="button"
        onClick={() => setStage('modal')}
        className={cn(
          'group flex cursor-pointer flex-col overflow-hidden rounded-[18px] border-2 border-[var(--line)] bg-[var(--panel)] text-left shadow-sm transition hover:-translate-y-1 hover:border-[var(--gold)] hover:shadow-lg sm:rounded-[22px]',
          className,
        )}
      >
        <div
          className={`relative flex aspect-[4/3] w-full flex-col justify-between overflow-hidden bg-gradient-to-br p-2.5 text-white sm:aspect-[16/10] sm:p-4 ${game.theme.accentClass}`}
        >
          {game.coverImage && (
            <>
              <Image
                src={game.coverImage}
                alt={`Portada de ${game.name}`}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover object-[72%_center] transition duration-300 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1a1442]/85 via-[#1a1442]/15 to-transparent"
              />
            </>
          )}

          <div className="relative z-10 flex items-center justify-between gap-1.5">
            <span className="truncate rounded-full bg-[#1a1442]/75 px-2 py-0.5 text-[10px] font-bold text-[var(--mint)] backdrop-blur-sm sm:px-2.5 sm:py-1 sm:text-[11px]">
              {game.theme.mood}
            </span>
            {game.isSampleData ? (
              <span className="shrink-0 rounded-full bg-[var(--gold)] px-2 py-0.5 text-[10px] font-extrabold text-[#1a1442] shadow-[0_2px_0_var(--gold2)] sm:px-2.5 sm:text-[11px]">
                Beta
              </span>
            ) : (
              <span className="shrink-0 rounded-full bg-[var(--mint)] px-2 py-0.5 text-[10px] font-extrabold text-[#1a1442] shadow-[0_2px_0_var(--mint2)] sm:px-2.5 sm:text-[11px]">
                Jugable
              </span>
            )}
          </div>

          <div className="relative z-10 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <h3 className="line-clamp-2 text-sm font-extrabold leading-tight tracking-tight drop-shadow sm:text-lg">
                {game.name}
              </h3>
              <p className="mt-0.5 hidden text-xs font-semibold text-white/90 sm:block">
                {DIFFICULTY_LABELS[game.difficulty]}
              </p>
            </div>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--gold)] text-[#1a1442] shadow-[0_3px_0_var(--gold2)] transition group-hover:scale-105 sm:h-10 sm:w-10"
            >
              <Play className="h-4 w-4 fill-current sm:h-5 sm:w-5" />
            </span>
          </div>
        </div>

        <div className="flex w-full flex-1 flex-col justify-between gap-2 p-2.5 sm:gap-3 sm:p-3.5">
          <p className="hidden text-sm leading-snug text-[var(--soft)] sm:line-clamp-2">
            {game.shortDescription}
          </p>

          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--soft)] sm:text-xs">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 shrink-0 text-[var(--mint2)] dark:text-[var(--mint)]" aria-hidden="true" />
              {game.minPlayers}–{game.maxPlayers}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--gold2)] dark:text-[var(--gold)]" aria-hidden="true" />
              ~{game.estimatedMinutes}m
            </span>
          </div>
        </div>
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
