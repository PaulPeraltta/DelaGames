import Link from 'next/link';
import { getAppEnvironment, isSupabaseConfigured } from '@/services/supabase/config';

export function SiteFooter() {
  const supabaseReady = isSupabaseConfigured();
  const env = getAppEnvironment();

  return (
    <footer className="mt-auto border-t-2 border-[var(--line)] bg-[var(--panel)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-7 text-sm text-[var(--soft)] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1">
          <p className="font-extrabold tracking-tight text-[var(--ink)]">
            DELA San Miguel · <span className="text-[#35297f] dark:text-[var(--gold)]">DelaGames</span>
          </p>
          <p>
            Plataforma gratuita, sin publicidad ni monetización · Fase 01 (
            <span className="font-mono text-xs">{env}</span>)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              supabaseReady
                ? 'bg-[var(--mint)] text-[#1a1442]'
                : 'bg-[var(--dim)] text-[var(--ink)] dark:text-[var(--gold)]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                supabaseReady ? 'bg-[#1a1442]' : 'bg-[var(--coral)]'
              }`}
              aria-hidden="true"
            />
            {supabaseReady ? 'Supabase conectado' : 'Modo local (sin Supabase)'}
          </span>
          <Link href="/acerca" className="font-semibold hover:text-[var(--ink)] hover:underline">
            Acerca de
          </Link>
          <Link href="/feedback" className="font-semibold hover:text-[var(--ink)] hover:underline">
            Feedback
          </Link>
        </div>
      </div>
    </footer>
  );
}
