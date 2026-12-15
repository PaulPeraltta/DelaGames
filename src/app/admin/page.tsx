import type { Metadata } from 'next';
import { Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ADMIN_SECTIONS } from '@/admin/config';
import { canAccessAdminPanel } from '@/auth/permissions';
import { ROLE_LABELS, ROLE_PERMISSIONS, type AppRole } from '@/auth/roles';
import { isSupabaseConfigured } from '@/services/supabase/config';

export const metadata: Metadata = {
  title: 'Administración',
};

export default function AdminPage() {
  const supabaseReady = isSupabaseConfigured();
  // En Fase 01 sin sesión autenticada, el actor no posee roles privilegiados.
  const currentRoles: readonly AppRole[] = ['jugador'];
  const authorized = canAccessAdminPanel(currentRoles);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-[var(--ink)]">Panel de administración</h1>
        <p className="max-w-2xl text-sm text-[var(--ink-muted)]">
          Acceso restringido por roles en servidor y políticas RLS de PostgreSQL. Crear una sala
          como anfitrión nunca otorga permisos administrativos.
        </p>
      </div>

      <section
        aria-label="Estado de autenticación administrativa"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
            {authorized ? (
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-2 text-sm">
            <h2 className="text-base font-bold text-[var(--ink)]">
              {supabaseReady
                ? 'Se requiere iniciar sesión con un rol autorizado'
                : 'Supabase aún no está conectado en este entorno local'}
            </h2>
            <p className="text-[var(--ink-muted)]">
              {supabaseReady
                ? 'La verificación real de sesión y MFA administrativo se activa en Fase 02/05.'
                : 'Cuando conectes tu proyecto siguiendo docs/SUPABASE_SETUP.md (`.env.local` + migración `0001_foundation.sql`), podrás autenticarte y asignar tu rol de superadministrador.'}
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-[var(--ink)]">
          Módulos administrativos planificados (Fase 05)
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ADMIN_SECTIONS.map((sec) => (
            <div
              key={sec.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 opacity-85"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink-muted)]">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  {sec.requiredPermission}
                </span>
                <span className="text-xs font-semibold text-[var(--ink-muted)]">
                  {sec.targetPhase}
                </span>
              </div>
              <h3 className="mt-3 font-bold text-[var(--ink)]">{sec.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                {sec.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-[var(--ink)]">Matriz de roles (RBAC)</h2>
        <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--ink)]">
              <tr>
                <th className="px-4 py-3 font-bold">Rol</th>
                <th className="px-4 py-3 font-bold">Permisos concedidos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {(Object.keys(ROLE_PERMISSIONS) as AppRole[]).map((role) => (
                <tr key={role}>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-[var(--ink)]">
                    {ROLE_LABELS[role]}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--ink-muted)]">
                    {ROLE_PERMISSIONS[role].join(', ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
