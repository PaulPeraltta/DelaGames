'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, Sparkles, UserRound } from 'lucide-react';
import { DEFAULT_AVATAR_KEY, PRESET_AVATARS } from '@/auth/avatars';
import { createDefaultProfile, validateNickname } from '@/auth/profile-validation';
import { useSession } from '@/hooks/useSession';
import { getSupabaseBrowserClient } from '@/services/supabase/client';

type AccessTab = 'guest' | 'account';
type AccountMode = 'login' | 'register' | 'reset';

export default function AccessPage() {
  const router = useRouter();
  const { supabaseReady, saveGuestProfile, profile } = useSession();

  const [tab, setTab] = useState<AccessTab>('guest');
  const [guestNick, setGuestNick] = useState(profile?.nickname ?? '');
  const [guestAvatar, setGuestAvatar] = useState(profile?.avatarKey ?? DEFAULT_AVATAR_KEY);
  const [guestError, setGuestError] = useState<string | null>(null);

  const [accountMode, setAccountMode] = useState<AccountMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountNick, setAccountNick] = useState('');
  const [busy, setBusy] = useState(false);
  const [accountMsg, setAccountMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  function handleGuestSubmit(e: React.FormEvent) {
    e.preventDefault();
    const check = validateNickname(guestNick);
    if (!check.ok || !check.data) {
      setGuestError(check.error ?? 'Ingresá un apodo válido.');
      return;
    }
    setGuestError(null);
    saveGuestProfile(createDefaultProfile(check.data, guestAvatar));
    router.push('/');
  }

  async function handleGoogleLogin() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setAccountMsg({
        kind: 'err',
        text: 'Supabase aún no está configurado en `.env.local`. Mientras tanto podés entrar como invitado.',
      });
      return;
    }
    setBusy(true);
    setAccountMsg(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/perfil`,
        },
      });
      if (error) {
        setAccountMsg({ kind: 'err', text: error.message });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setAccountMsg({
        kind: 'err',
        text: 'Supabase aún no está configurado en `.env.local`. Seguí docs/SUPABASE_SETUP.md al conectar tu proyecto.',
      });
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setAccountMsg({ kind: 'err', text: 'Ingresá un correo electrónico válido.' });
      return;
    }

    setBusy(true);
    setAccountMsg(null);
    try {
      if (accountMode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/auth/callback?next=/perfil`,
        });
        if (error) {
          setAccountMsg({ kind: 'err', text: error.message });
        } else {
          setAccountMsg({
            kind: 'ok',
            text: 'Si el correo está registrado, enviamos un enlace para restablecer la contraseña.',
          });
        }
        return;
      }

      if (password.length < 8) {
        setAccountMsg({ kind: 'err', text: 'La contraseña debe tener al menos 8 caracteres.' });
        return;
      }

      if (accountMode === 'register') {
        const nickCheck = validateNickname(accountNick);
        if (!nickCheck.ok || !nickCheck.data) {
          setAccountMsg({ kind: 'err', text: nickCheck.error ?? 'Apodo inválido.' });
          return;
        }
        const { error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/perfil`,
            data: { full_name: nickCheck.data },
          },
        });
        if (error) {
          setAccountMsg({ kind: 'err', text: error.message });
        } else {
          setAccountMsg({
            kind: 'ok',
            text: '¡Cuenta creada! Revisá tu correo para confirmar el acceso o iniciá sesión.',
          });
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          setAccountMsg({ kind: 'err', text: 'Correo o contraseña incorrectos.' });
        } else {
          router.push('/perfil');
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="space-y-2 text-center">
        <span className="pill-mint">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Sin registro obligatorio para jugar
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)]">
          Entrá a DelaGames
        </h1>
        <p className="text-sm text-[var(--soft)]">
          Elegí un apodo como invitado para jugar al instante, o ingresá con tu cuenta para guardar
          tu perfil y preferencias.
        </p>
      </div>

      <div className="rounded-[24px] border-2 border-[var(--line)] bg-[var(--panel)] p-5 shadow-sm sm:p-6">
        <div className="grid grid-cols-2 gap-2.5 border-b-2 border-[var(--line)]/60 pb-4">
          <button
            type="button"
            onClick={() => setTab('guest')}
            className={tab === 'guest' ? 'btn-gold py-2.5 text-sm' : 'btn-ghost py-2.5 text-sm'}
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
            Invitado
          </button>
          <button
            type="button"
            onClick={() => setTab('account')}
            className={tab === 'account' ? 'btn-mint py-2.5 text-sm' : 'btn-ghost py-2.5 text-sm'}
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            Cuenta
          </button>
        </div>

        {tab === 'guest' ? (
          <form onSubmit={handleGuestSubmit} className="mt-5 space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="guest-nickname" className="block text-sm font-bold text-[var(--ink)]">
                Tu apodo
              </label>
              <input
                id="guest-nickname"
                value={guestNick}
                onChange={(e) => setGuestNick(e.target.value.slice(0, 25))}
                placeholder="Ej: Pastora Marcela"
                autoComplete="off"
                className="game-input text-base font-semibold"
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-bold text-[var(--ink)]">Elegí tu avatar</p>
              <div className="grid grid-cols-4 gap-2">
                {PRESET_AVATARS.map((av) => {
                  const active = guestAvatar === av.key;
                  return (
                    <button
                      key={av.key}
                      type="button"
                      onClick={() => setGuestAvatar(av.key)}
                      aria-pressed={active}
                      className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-2.5 text-xs font-bold transition ${
                        active
                          ? 'border-[var(--gold)] bg-[var(--dim)] shadow-[0_3px_0_var(--gold2)]'
                          : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--dash)]'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg ${av.bgClass}`}
                        aria-hidden="true"
                      >
                        {av.emoji}
                      </span>
                      <span className="truncate text-[11px] text-[var(--ink)]">{av.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {guestError && (
              <p role="alert" className="text-xs font-bold text-[var(--coral)]">
                {guestError}
              </p>
            )}

            <button type="submit" className="btn-gold w-full py-3.5 text-base">
              Seguir como invitado
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-5">
            {!supabaseReady && (
              <p className="rounded-2xl border-2 border-[var(--line)] bg-[var(--dim)] p-3.5 text-xs font-semibold leading-relaxed text-[var(--ink)]">
                El inicio de sesión con Google y correo se activa apenas agregues tus claves en{' '}
                <code className="font-mono">.env.local</code> (ver{' '}
                <code className="font-mono">docs/SUPABASE_SETUP.md</code>). Mientras tanto podés
                probar todo con el modo <strong>Invitado</strong>.
              </p>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleLogin}
              className="btn-ghost w-full py-3 text-sm font-bold disabled:opacity-50"
            >
              Continuar con Google
            </button>

            <div className="flex items-center gap-3 text-xs font-semibold text-[var(--soft)]">
              <span className="h-px flex-1 bg-[var(--line)]" />
              <span>o con tu correo</span>
              <span className="h-px flex-1 bg-[var(--line)]" />
            </div>

            <div className="flex gap-2 text-xs font-bold">
              {(
                [
                  ['login', 'Iniciar sesión'],
                  ['register', 'Crear cuenta'],
                  ['reset', 'Olvidé mi clave'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setAccountMode(mode);
                    setAccountMsg(null);
                  }}
                  className={`rounded-xl px-3 py-1.5 transition ${
                    accountMode === mode
                      ? 'bg-[var(--dim)] text-[var(--ink)] ring-2 ring-[var(--gold)]'
                      : 'text-[var(--soft)] hover:text-[var(--ink)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              {accountMode === 'register' && (
                <div className="space-y-1">
                  <label htmlFor="acc-nick" className="block text-xs font-bold text-[var(--soft)]">
                    Apodo visible
                  </label>
                  <input
                    id="acc-nick"
                    value={accountNick}
                    onChange={(e) => setAccountNick(e.target.value.slice(0, 25))}
                    placeholder="Ej: Lucas"
                    className="game-input text-sm"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label htmlFor="acc-email" className="block text-xs font-bold text-[var(--soft)]">
                  Correo electrónico (privado)
                </label>
                <input
                  id="acc-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  autoComplete="email"
                  className="game-input text-sm"
                />
              </div>

              {accountMode !== 'reset' && (
                <div className="space-y-1">
                  <label htmlFor="acc-pass" className="block text-xs font-bold text-[var(--soft)]">
                    Contraseña (mínimo 8 caracteres)
                  </label>
                  <input
                    id="acc-pass"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={accountMode === 'register' ? 'new-password' : 'current-password'}
                    className="game-input text-sm"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="btn-mint w-full py-3 text-sm disabled:opacity-50"
              >
                {accountMode === 'login'
                  ? 'Iniciar sesión'
                  : accountMode === 'register'
                    ? 'Crear cuenta gratuita'
                    : 'Enviar enlace de recuperación'}
              </button>

              {accountMsg && (
                <p
                  role="status"
                  className={`rounded-2xl p-3 text-xs font-bold leading-relaxed ${
                    accountMsg.kind === 'ok'
                      ? 'bg-[var(--mint)] text-[#1a1442]'
                      : 'border-2 border-[var(--coral)] bg-[var(--dim)] text-[var(--coral)]'
                  }`}
                >
                  {accountMsg.text}
                </p>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
