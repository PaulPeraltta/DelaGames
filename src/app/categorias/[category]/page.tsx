import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, MessageSquarePlus } from 'lucide-react';
import { GameCard } from '@/components/GameCard';
import { CATEGORY_CATALOG, getCategoryById } from '@/services/categories';

interface CategoryDetailPageProps {
  params: Promise<{ category: string }>;
}

export async function generateStaticParams() {
  return CATEGORY_CATALOG.map((c) => ({ category: c.id }));
}

export async function generateMetadata({ params }: CategoryDetailPageProps): Promise<Metadata> {
  const { category } = await params;
  const cat = getCategoryById(category);
  return {
    title: cat ? `${cat.label} · Categorías` : 'Categoría no encontrada',
  };
}

export default async function CategoryDetailPage({ params }: CategoryDetailPageProps) {
  const { category } = await params;
  const cat = getCategoryById(category);

  if (!cat) {
    notFound();
  }

  return (
    <div className="space-y-7">
      <Link
        href="/categorias"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--soft)] hover:text-[var(--ink)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver a categorías
      </Link>

      <section
        className={`rounded-[26px] border-2 border-white/10 bg-gradient-to-br p-6 text-white shadow-lg sm:p-8 ${cat.gradient}`}
      >
        <div className="flex items-center gap-3">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1a1442]/45 text-2xl"
            aria-hidden="true"
          >
            {cat.emoji}
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/80">Categoría</p>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{cat.label}</h1>
          </div>
        </div>
        <p className="mt-3 max-w-2xl text-sm text-white/90 sm:text-base">{cat.description}</p>
      </section>

      {cat.games.length === 0 ? (
        <div className="rounded-[22px] border-2 border-dashed border-[var(--dash)] bg-[var(--panel)] p-10 text-center">
          <p className="text-lg font-extrabold text-[var(--ink)]">
            Todavía no hay juegos cargados en {cat.label}
          </p>
          <p className="mt-1 text-sm text-[var(--soft)]">
            Esta categoría ya está preparada en la plataforma. Podés proponer una idea de juego o
            ver el catálogo completo.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/juegos" className="btn-gold text-sm">
              Ver todos los juegos
            </Link>
            <Link href="/feedback" className="btn-ghost text-sm">
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              Sugerir un juego
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm font-semibold text-[var(--soft)]">
            {cat.count === 1 ? '1 juego disponible' : `${cat.count} juegos disponibles`} en esta
            categoría
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {cat.games.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
