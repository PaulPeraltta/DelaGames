import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Clock, Shield, Users } from 'lucide-react';
import { GameLauncherButton } from '@/components/GameLauncher';
import { getCatalog, getGameBySlug } from '@/services/catalog';
import {
  AGE_GROUP_LABELS,
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  MODALITY_LABELS,
  STATUS_LABELS,
} from '@/types/domain';

interface GameDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getCatalog({ includeDrafts: true }).games.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: GameDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  return {
    title: game ? game.name : 'Juego no encontrado',
  };
}

export default async function GameDetailPage({ params }: GameDetailPageProps) {
  const { slug } = await params;
  const game = getGameBySlug(slug);

  if (!game) {
    notFound();
  }

  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/juegos"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--soft)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Todos los juegos
        </Link>
        <Link
          href="/categorias"
          className="text-xs font-bold text-[var(--soft)] hover:text-[var(--ink)] hover:underline"
        >
          Ver categorías
        </Link>
      </div>

      {/* Portada estilo Roblox con botón protagonista Iniciar juego */}
      <section
        className={`relative overflow-hidden rounded-[26px] border-2 border-[#4a3f94] bg-gradient-to-br p-6 text-white shadow-lg sm:p-9 ${game.theme.accentClass}`}
      >
        {game.coverImage && (
          <>
            <Image
              src={game.coverImage}
              alt={`Portada de ${game.name}`}
              fill
              priority
              sizes="(max-width: 1152px) 100vw, 1152px"
              className="object-cover object-right"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1a1442]/95 via-[#1a1442]/60 to-transparent"
            />
          </>
        )}

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#1a1442]/70 px-3 py-1 text-xs font-bold text-[#8ff0d6]">
                {game.theme.mood}
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                {STATUS_LABELS[game.status]} · v{game.version}
              </span>
              {game.isSampleData && (
                <span className="rounded-full bg-[#ffcf5a] px-3 py-1 text-xs font-extrabold text-[#1a1442] shadow-[0_2px_0_#b8892a]">
                  Beta · Fase 01
                </span>
              )}
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">{game.name}</h1>
            <p className="text-base text-white/95 sm:text-lg">{game.shortDescription}</p>
          </div>

          <div className="shrink-0">
            <GameLauncherButton
              game={game}
              label="Iniciar juego"
              className="btn-gold w-full px-8 py-4 text-base sm:w-auto sm:text-lg"
            />
          </div>
        </div>
      </section>

      {/* Instrucciones y ficha técnica */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-[22px] border-2 border-[var(--line)] bg-[var(--panel)] p-6 lg:col-span-2">
          <h2 className="text-lg font-extrabold text-[var(--ink)]">Cómo se juega</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--soft)]">{game.description}</p>
          <ol className="mt-4 space-y-3 text-sm">
            {game.instructions.map((step, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--gold)] text-xs font-extrabold text-[#1a1442] shadow-[0_2px_0_var(--gold2)]">
                  {idx + 1}
                </span>
                <span className="pt-1 text-[var(--ink)]">{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <aside className="rounded-[22px] border-2 border-[var(--line)] bg-[var(--panel)] p-6 text-sm">
          <h2 className="text-base font-extrabold text-[var(--ink)]">Detalles del juego</h2>
          <dl className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <dt className="inline-flex items-center gap-1.5 text-[var(--soft)]">
                <Clock className="h-4 w-4 text-[var(--gold2)] dark:text-[var(--gold)]" aria-hidden="true" /> Duración
              </dt>
              <dd className="font-bold text-[var(--ink)]">~{game.estimatedMinutes} min</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="inline-flex items-center gap-1.5 text-[var(--soft)]">
                <Users className="h-4 w-4 text-[var(--mint2)] dark:text-[var(--mint)]" aria-hidden="true" /> Jugadores
              </dt>
              <dd className="font-bold text-[var(--ink)]">
                {game.minPlayers} a {game.maxPlayers}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[var(--soft)]">Dificultad</dt>
              <dd className="font-bold text-[var(--ink)]">{DIFFICULTY_LABELS[game.difficulty]}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="inline-flex items-center gap-1.5 text-[var(--soft)]">
                <Shield className="h-4 w-4 text-[var(--coral)]" aria-hidden="true" /> Validación
              </dt>
              <dd className="font-bold text-[var(--ink)]">En servidor</dd>
            </div>
          </dl>

          <div className="mt-5 space-y-2 border-t-2 border-[var(--line)]/60 pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--soft)]">
              Modalidades
            </p>
            <ul className="space-y-1.5">
              {game.modalities.map((mod) => (
                <li key={mod} className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--mint2)] dark:text-[var(--mint)]" aria-hidden="true" />
                  {MODALITY_LABELS[mod]}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 space-y-2 border-t-2 border-[var(--line)]/60 pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--soft)]">
              Categorías y edades
            </p>
            <div className="flex flex-wrap gap-1.5">
              {game.categories.map((cat) => (
                <Link
                  key={cat}
                  href={`/categorias/${cat}`}
                  className="rounded-full bg-[var(--dim)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink)] hover:underline"
                >
                  {CATEGORY_LABELS[cat]}
                </Link>
              ))}
              {game.ageGroups.map((age) => (
                <span
                  key={age}
                  className="rounded-full border border-[var(--line)] px-2.5 py-0.5 text-xs font-semibold text-[var(--soft)]"
                >
                  {AGE_GROUP_LABELS[age]}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
