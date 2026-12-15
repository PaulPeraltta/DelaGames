'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, ShieldCheck, UserRound } from 'lucide-react';
import { DEFAULT_AVATAR_KEY, PRESET_AVATARS, getAvatarByKey } from '@/auth/avatars';
import {
  createDefaultProfile,
  validateProfileInput,
  type PreferredTheme,
  type UserProfileData,
} from '@/auth/profile-validation';
import { useSession } from '@/hooks/useSession';
import { useTheme } from '@/hooks/useTheme';

export default function ProfilePage() {
  const router = useRouter();
  const { kind, loading, email, profile, saveGuestProfile, setAccountProfile, signOut } =
    useSession();
  const { setTheme } = useTheme();

  const [form, setForm] = useState<UserProfileData>(() =>
    profile ?? createDefaultProfile('', DEFAULT_AVATAR_KEY),
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (profile) {
      setForm(profile);
    }
  }, [profile]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl rounded-[22px] border-2 border-[var(--line)] bg-[var(--panel)] p-8 text-center text-sm text-[var(--soft)]">
        Cargando perfil…
      </div>
    );
  }

  if (kind === 'anonymous') {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-[24px] border-2 border-[var(--line)] bg-[var(--panel)] p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--gold)] text-[#1a1442] shadow-[0_4px_0_var(--gold2)]">
          <UserRound className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-extrabold text-[var(--ink)]">Todavía no ingresaste</h1>
        <p className="text-sm text-[var(--soft)]">
          Podés elegir un apodo como invitado en segundos o iniciar sesión con tu cuenta.
        </p>
        <Link href="/acceder" className="btn-gold inline-flex text-sm">
          Ir a Entrar
        </Link>
      </div>
    );
  }

  const avatar = getAvatarByKey(form.avatarKey);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = validateProfileInput(form);
    if (!parsed.ok || !parsed.data) {
      setNotice({ kind: 'err', text: parsed.error ?? 'Revisá los campos del perfil.' });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      setTheme(parsed.data.preferredTheme);

      if (kind === 'account') {
        const res = await fetch('/api/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed.data),
        });
        const payload = (await res.json()) as { error?: string; profile?: UserProfileData };
        if (!res.ok) {
          setNotice({ kind: 'err', text: payload.error ?? 'No se pudo guardar el perfil.' });
          return;
        }
        setAccountProfile(payload.profile ?? parsed.data);
        setNotice({ kind: 'ok', text: 'Perfil guardado en tu cuenta.' });
      } else {
        saveGuestProfile(parsed.data);
        setNotice({ kind: 'ok', text: 'Perfil de invitado actualizado en este dispositivo.' });
      }
    } catch {
      setNotice({ kind: 'err', text: 'Error de conexión al guardar. Probá de nuevo.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    router.push('/');
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span
            className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl shadow-sm ${avatar.bgClass}`}
            aria-hidden="true"
          >
            {avatar.emoji}
          </span>
          <div>
            <span className="pill-mint">
              {kind === 'account' ? 'Cuenta registrada' : 'Sesión de invitado (local)'}
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-[var(--ink)] sm:text-3xl">
              {form.nickname || 'Mi perfil'}
            </h1>
            {email && <p className="text-xs font-medium text-[var(--soft)]">{email} · privado</p>}
          </div>
        </div>

        <button type="button" onClick={handleSignOut} className="btn-ghost py-2 text-xs sm:text-sm">
          <LogOut className="h-4 w-4 text-[var(--coral)]" aria-hidden="true" />
          {kind === 'account' ? 'Cerrar sesión' : 'Salir de invitado'}
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-[24px] border-2 border-[var(--line)] bg-[var(--panel)] p-5 shadow-sm sm:p-6"
      >
        <div className="space-y-1.5">
          <label htmlFor="prof-nick" className="block text-sm font-bold text-[var(--ink)]">
            Apodo visible (obligatorio)
          </label>
          <input
            id="prof-nick"
            value={form.nickname}
            onChange={(e) => setForm((p) => ({ ...p, nickname: e.target.value.slice(0, 25) }))}
            className="game-input text-base font-semibold"
          />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-bold text-[var(--ink)]">Avatar prediseñado</p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {PRESET_AVATARS.map((av) => {
              const active = form.avatarKey === av.key;
              return (
                <button
                  key={av.key}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, avatarKey: av.key }))}
                  aria-label={av.label}
                  aria-pressed={active}
                  title={av.label}
                  className={`flex h-12 items-center justify-center rounded-xl border-2 text-xl transition ${
                    active
                      ? 'border-[var(--gold)] bg-[var(--dim)] shadow-[0_3px_0_var(--gold2)]'
                      : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--dash)]'
                  }`}
                >
                  {av.emoji}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="prof-church" className="block text-xs font-bold text-[var(--soft)]">
              Congregación / iglesia (opcional)
            </label>
            <input
              id="prof-church"
              value={form.congregationName}
              onChange={(e) =>
                setForm((p) => ({ ...p, congregationName: e.target.value.slice(0, 120) }))
              }
              placeholder="Ej: Del.A San Miguel"
              className="game-input text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prof-theme" className="block text-xs font-bold text-[var(--soft)]">
              Tema preferido
            </label>
            <select
              id="prof-theme"
              value={form.preferredTheme}
              onChange={(e) =>
                setForm((p) => ({ ...p, preferredTheme: e.target.value as PreferredTheme }))
              }
              className="game-input text-sm"
            >
              <option value="system">Automático (según sistema)</option>
              <option value="light">Claro</option>
              <option value="dark">Oscuro</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prof-country" className="block text-xs font-bold text-[var(--soft)]">
              País (opcional)
            </label>
            <input
              id="prof-country"
              value={form.country}
              onChange={(e) => setForm((p) => ({ ...p, country: e.target.value.slice(0, 80) }))}
              placeholder="Ej: Argentina"
              className="game-input text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prof-region" className="block text-xs font-bold text-[var(--soft)]">
              Provincia / ciudad (opcional)
            </label>
            <input
              id="prof-region"
              value={form.region}
              onChange={(e) => setForm((p) => ({ ...p, region: e.target.value.slice(0, 80) }))}
              placeholder="Ej: Buenos Aires"
              className="game-input text-sm"
            />
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border-2 border-[var(--line)] bg-[var(--dim)]/50 p-4">
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--ink)]">
            <ShieldCheck className="h-4 w-4 text-[var(--mint2)] dark:text-[var(--mint)]" aria-hidden="true" />
            Privacidad por defecto
          </p>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[var(--ink)]">
            <input
              type="checkbox"
              checked={form.congregationPublic}
              onChange={(e) => setForm((p) => ({ ...p, congregationPublic: e.target.checked }))}
              className="mt-0.5 h-4 w-4 accent-[#ffcf5a]"
            />
            <span>Permitir mostrar mi congregación voluntariamente (privada por defecto).</span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[var(--ink)]">
            <input
              type="checkbox"
              checked={form.rankingOptIn}
              disabled={kind !== 'account'}
              onChange={(e) => setForm((p) => ({ ...p, rankingOptIn: e.target.checked }))}
              className="mt-0.5 h-4 w-4 accent-[#ffcf5a] disabled:opacity-50"
            />
            <span>
              Participar en rankings generales públicos cuando se habiliten{' '}
              {kind !== 'account' ? '(requiere cuenta registrada)' : ''}.
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[var(--ink)]">
            <input
              type="checkbox"
              checked={form.reducedMotion}
              onChange={(e) => setForm((p) => ({ ...p, reducedMotion: e.target.checked }))}
              className="mt-0.5 h-4 w-4 accent-[#ffcf5a]"
            />
            <span>Preferir animaciones reducidas.</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={saving} className="btn-gold text-sm disabled:opacity-50">
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
          {kind === 'guest' && (
            <Link href="/acceder" className="text-xs font-bold text-[var(--soft)] hover:underline">
              ¿Querés conservar historial? Crear cuenta →
            </Link>
          )}
        </div>

        {notice && (
          <p
            role="status"
            className={`rounded-2xl p-3 text-xs font-bold leading-relaxed ${
              notice.kind === 'ok'
                ? 'bg-[var(--mint)] text-[#1a1442]'
                : 'border-2 border-[var(--coral)] bg-[var(--dim)] text-[var(--coral)]'
            }`}
          >
            {notice.text}
          </p>
        )}
      </form>
    </div>
  );
}
