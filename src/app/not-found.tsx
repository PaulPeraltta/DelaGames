import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-8 text-center">
      <p className="text-sm font-bold uppercase tracking-wider text-[var(--brand-primary)]">404</p>
      <h1 className="mt-2 text-2xl font-extrabold text-[var(--ink)]">Página no encontrada</h1>
      <p className="mt-2 text-sm text-[var(--ink-muted)]">
        La ruta que buscás no existe o el juego todavía no fue publicado.
      </p>
      <Link
        href="/"
        className="btn-gold mt-5"
      >
        Volver al inicio
      </Link>
    </div>
  );
}
