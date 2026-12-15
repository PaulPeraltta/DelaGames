import type { Metadata } from 'next';
import Link from 'next/link';
import { Compass } from 'lucide-react';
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

        <Link href="/categorias" className="btn-ghost shrink-0 py-2.5 text-sm">
          <Compass className="h-4 w-4 text-[var(--mint2)] dark:text-[var(--mint)]" aria-hidden="true" />
          Ver categorías
        </Link>
      </div>

      <CatalogExplorer games={catalog.games} />
    </div>
  );
}
