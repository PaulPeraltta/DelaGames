'use client';

import Link from 'next/link';
import { LogIn } from 'lucide-react';
import { getAvatarByKey } from '@/auth/avatars';
import { useSession } from '@/hooks/useSession';

export function UserMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { kind, loading, profile } = useSession();

  if (loading) {
    return (
      <span
        aria-hidden="true"
        className="inline-block h-9 w-20 animate-pulse rounded-xl bg-[var(--dim)]"
      />
    );
  }

  if (kind !== 'anonymous' && profile) {
    const avatar = getAvatarByKey(profile.avatarKey);
    return (
      <Link
        href="/perfil"
        onClick={onNavigate}
        title={kind === 'account' ? 'Mi perfil (cuenta)' : 'Mi perfil (invitado)'}
        className="inline-flex items-center gap-2 rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] px-2.5 py-1.5 text-sm font-bold text-[var(--ink)] transition hover:border-[var(--gold)]"
      >
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-lg text-sm ${avatar.bgClass}`}
          aria-hidden="true"
        >
          {avatar.emoji}
        </span>
        <span className="max-w-[96px] truncate">{profile.nickname}</span>
      </Link>
    );
  }

  return (
    <Link
      href="/acceder"
      onClick={onNavigate}
      className="btn-gold py-1.5 px-3.5 text-xs sm:text-sm"
    >
      <LogIn className="h-4 w-4" aria-hidden="true" />
      <span>Entrar</span>
    </Link>
  );
}
