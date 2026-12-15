import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight, Sparkles } from 'lucide-react';
import { GameCard } from '@/components/GameCard';
import { GameLauncherButton } from '@/components/GameLauncher';
import { getCatalogWithSupabase } from '@/services/catalog';
import { getCategoriesWithGames } from '@/services/categories';

const MINI_TILES = [
  { ch: 'D', mint: false },
  { ch: 'E', mint: false },
  { ch: 'L', mint: false },
  { ch: 'A', mint: false },
  { ch: 'G', mint: true },
  { ch: 'A', mint: true },
  { ch: 'M', mint: true },
  { ch: 'E', mint: true },
  { ch: 'S', mint: true },
] as const;

export default async function HomePage() {
  const catalog = await getCatalogWithSupabase({ includeDrafts: true });
  const games = catalog.games;
  const spotlight = games[0];
  const quickAndGroup = games.filter(
    (g) => g.estimatedMinutes <= 10 || g.modalities.includes('proyeccion_celulares'),
  );
  const topCategories = getCategoriesWithGames().slice(0, 6);

  return (
    <div className="space-y-9">
      {/* Banner principal compacto: noticia / juego destacado */}
      <section className="relative overflow-hidden rounded-[24px] border-2 border-[#4a3f94] bg-[#1a1442] px-5 py-6 text-white shadow-lg sm:px-8 sm:py-7">
        {spotlight?.coverImage ? (
          <>
            <Image
              src={spotlight.coverImage}
              alt={`Portada destacada de ${spotlight.name}`}
              fill
              priority
              sizes="(max-width: 1152px) 100vw, 1152px"
              className="object-cover object-right opacity-90"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1a1442] via-[#1a1442]/75 to-transparent"
            />
          </>
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#4a3f94]/40 blur-3xl"
          />
        )}

        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2b2363] px-3 py-1 text-xs font-bold text-[#8ff0d6]">
                <Sparkles className="h-3.5 w-3.5 text-[#ffcf5a]" aria-hidden="true" />
                Novedad · Plataforma Del.A en construcción
              </span>
              <div className="hidden items-center gap-1 sm:flex" aria-hidden="true">
                {MINI_TILES.map((t, idx) => (
                  <span
                    key={idx}
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-extrabold text-[#1a1442] ${
                      t.mint
                        ? 'bg-[#8ff0d6] shadow-[0_2px_0_#3fae94]'
                        : 'bg-[#ffcf5a] shadow-[0_2px_0_#b8892a]'
                    }`}
                  >
                    {t.ch}
                  </span>
                ))}
              </div>
            </div>

            <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
              {spotlight ? (
                <>
                  Destacado: <span className="text-[#ffcf5a]">{spotlight.name}</span>
                </>
              ) : (
                'Elegí un juego y armá tu sala en segundos'
              )}
            </h1>

            <p className="text-sm leading-relaxed text-[#e9e5ff] sm:text-base">
              {spotlight?.shortDescription ??
                'Juegos bíblicos y recreativos gratuitos para celular y pantalla grande.'}{' '}
              Tocá Iniciar juego para elegir Individual, Crear sala o Unirse.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            {spotlight && (
              <>
                <GameLauncherButton
                  game={spotlight}
                  label="Iniciar juego"
                  className="btn-gold text-sm"
                />
                <Link
                  href={`/juegos/${spotlight.slug}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-[14px] border-2 border-[#4a3f94] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#241c55]"
                >
                  Ver detalles
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Fila 1: Juegos destacados (inmediatamente visibles) */}
      <section aria-labelledby="row-featured" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 id="row-featured" className="text-xl font-extrabold tracking-tight text-[var(--ink)] sm:text-2xl">
              Recomendados para jugar
            </h2>
            <span className="pill-mint hidden sm:inline-flex">Datos de prueba</span>
          </div>
          <Link
            href="/juegos"
            className="inline-flex items-center gap-0.5 text-sm font-extrabold text-[#35297f] hover:underline dark:text-[var(--gold)]"
          >
            Ver todos
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="no-scrollbar -mx-5 flex snap-x snap-proximity scroll-px-5 gap-3.5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
          {games.map((game) => (
            <GameCard
              key={game.id}
              game={game}
              className="w-[44vw] min-w-[162px] max-w-[215px] shrink-0 snap-start sm:w-auto sm:min-w-0 sm:max-w-none"
            />
          ))}
        </div>
      </section>

      {/* Fila 2: Para pantalla grande y celulares */}
      <section aria-labelledby="row-live" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="row-live" className="text-xl font-extrabold tracking-tight text-[var(--ink)] sm:text-2xl">
            Ideales para pantalla grande y grupos
          </h2>
          <Link
            href="/juegos"
            className="inline-flex items-center gap-0.5 text-sm font-extrabold text-[#35297f] hover:underline dark:text-[var(--gold)]"
          >
            Catálogo
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="no-scrollbar -mx-5 flex snap-x snap-proximity scroll-px-5 gap-3.5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
          {quickAndGroup.map((game) => (
            <GameCard
              key={`live-${game.id}`}
              game={game}
              className="w-[44vw] min-w-[162px] max-w-[215px] shrink-0 snap-start sm:w-auto sm:min-w-0 sm:max-w-none"
            />
          ))}
        </div>
      </section>

      {/* Fila 3: Acceso rápido por categorías */}
      <section aria-labelledby="row-cats" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="row-cats" className="text-xl font-extrabold tracking-tight text-[var(--ink)] sm:text-2xl">
            Categorías
          </h2>
          <Link
            href="/categorias"
            className="inline-flex items-center gap-0.5 text-sm font-extrabold text-[#35297f] hover:underline dark:text-[var(--gold)]"
          >
            Todas las categorías
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {topCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categorias/${cat.id}`}
              className={`group flex flex-col justify-between rounded-2xl bg-gradient-to-br p-4 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${cat.gradient}`}
            >
              <span className="text-2xl" aria-hidden="true">
                {cat.emoji}
              </span>
              <div className="mt-4">
                <p className="text-sm font-extrabold leading-tight">{cat.label}</p>
                <p className="mt-0.5 text-[11px] font-semibold text-white/80">
                  {cat.count === 0
                    ? 'Próximamente'
                    : cat.count === 1
                      ? '1 juego'
                      : `${cat.count} juegos`}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
