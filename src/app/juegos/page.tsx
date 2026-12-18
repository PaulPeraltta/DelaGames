import type { Metadata } from 'next';
import Link from 'next/link';
import { Compass, Crown } from 'lucide-react';
import { CatalogExplorer } from '@/components/CatalogExplorer';
import { getCatalogWithSupabase } from '@/services/catalog';

export const metadata: Metadata = {
  title: 'Todos los juegos',
};

export default async function GamesCatalogPage() {
  const catalog = await getCatalogWithSupabase({ includeDrafts: true });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <span className="pill-mint">Catálogo completo · Datos de prueba</span>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)]">
            Todos los juegos
          </h1>
          <p className="max-w-2xl text-sm text-[var(--soft)]">
            Tocá cualquier juego para crear una sala o sumarte con un código.
          </p>
        </div>

        <Link href="/categorias" className="btn-ghost shrink-0">
          <Compass className="h-4 w-4 text-[var(--mint-text)]" aria-hidden="true" />
          Ver categorías
        </Link>
      </div>

      <Link href="/prototipos/preguntados" className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border-2 border-[#8d81d6] bg-[#1a1442] p-5 text-white transition hover:border-[#ffcf5a] sm:p-6">
        <span className="flex items-center gap-4"><span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#ffcf5a] text-[#1a1442]"><Crown className="h-7 w-7" /></span><span><strong className="block text-lg font-extrabold">Probá Preguntados Bíblico</strong><span className="mt-1 block text-sm text-[#c9c2f0]">Demo local de duelo por turnos, ruleta y coronas.</span></span></span>
        <span className="rounded-xl bg-[#ffcf5a] px-4 py-2.5 text-sm font-extrabold text-[#1a1442]">Abrir prototipo</span>
      </Link>

      <CatalogExplorer games={catalog.games} />
    </div>
  );
}
