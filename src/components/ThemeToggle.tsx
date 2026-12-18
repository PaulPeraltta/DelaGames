'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '@/hooks/useTheme';

const LABELS: Record<ThemePreference, string> = {
  system: 'Tema: Automático',
  light: 'Tema: Claro',
  dark: 'Tema: Oscuro',
};

export function ThemeToggle() {
  const { preference, cycleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={cycleTheme}
      aria-label={`${LABELS[preference]}. Tocá para cambiar el tema.`}
      title={LABELS[preference]}
      className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] px-3 py-1.5 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--dash)] hover:bg-[var(--dim)]"
    >
      {preference === 'dark' ? (
        <Moon className="h-4 w-4 text-amber-400" aria-hidden="true" />
      ) : preference === 'light' ? (
        <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />
      ) : (
        <Monitor className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
      )}
      <span className="hidden sm:inline">
        {preference === 'system' ? 'Auto' : preference === 'light' ? 'Claro' : 'Oscuro'}
      </span>
    </button>
  );
}
