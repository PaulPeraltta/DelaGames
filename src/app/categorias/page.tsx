import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, LayoutGrid } from 'lucide-react';
import { getCategoriesWithGames } from '@/services/categories';

export const metadata: Metadata = {
  title: 'Categorías',
};

export default function CategoriesPage() {
  const categories = getCategoriesWithGames();

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <span className="pill-mint">Elegí una temática</span>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)]">Categorías</h1>
          <p className="max-w-xl text-sm text-[var(--soft)]">
            Tocá cualquier categoría para ver los juegos disponibles adentro.
          </p>
        </div>

        <Link href="/juegos" className="btn-ghost shrink-0 py-2.5 text-sm">
          <LayoutGrid className="h-4 w-4 text-[var(--gold2)] dark:text-[var(--gold)]" aria-hidden="true" />
          Ver todos los juegos
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/categorias/${cat.id}`}
            className={`group flex min-h-36 flex-col justify-between rounded-[18px] border-2 border-white/10 bg-gradient-to-br p-3.5 text-white shadow-md transition hover:-translate-y-1 hover:shadow-xl sm:min-h-44 sm:rounded-[22px] sm:p-5 ${cat.gradient}`}
          >
            <div className="flex items-start justify-between gap-2">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1a1442]/45 text-xl backdrop-blur-sm sm:h-12 sm:w-12 sm:rounded-2xl sm:text-2xl"
                aria-hidden="true"
              >
                {cat.emoji}
              </span>
              <span className="rounded-full bg-[#1a1442]/65 px-2 py-0.5 text-[10px] font-bold text-[#8ff0d6] sm:px-3 sm:py-1 sm:text-xs">
                {cat.count === 0
                  ? 'Pronto'
                  : cat.count === 1
                    ? '1 juego'
                    : `${cat.count} juegos`}
              </span>
            </div>

            <div className="mt-4 space-y-1 sm:mt-6">
              <div className="flex items-center justify-between gap-1.5">
                <h2 className="text-sm font-extrabold leading-tight sm:text-lg">{cat.label}</h2>
                <ChevronRight
                  className="hidden h-5 w-5 shrink-0 transition group-hover:translate-x-1 sm:block"
                  aria-hidden="true"
                />
              </div>
              <p className="hidden line-clamp-2 text-xs leading-relaxed text-white/85 sm:block">
                {cat.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
