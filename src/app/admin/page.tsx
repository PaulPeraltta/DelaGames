import type { Metadata } from 'next';
import Link from 'next/link';
import { Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ADMIN_SECTIONS } from '@/admin/config';
import { canAccessAdminPanel, hasPermission } from '@/auth/permissions';
import { ROLE_LABELS, ROLE_PERMISSIONS, type AppRole } from '@/auth/roles';
import { getServerSession } from '@/auth/session';

export const metadata: Metadata = {
  title: 'Administración',
};

export default async function AdminPage() {
  const session = await getServerSession();
  const authorized = session.authenticated && canAccessAdminPanel(session.roles);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-[var(--ink)]">Panel de administración</h1>
        <p className="max-w-2xl text-sm text-[var(--soft)]">
          Acceso restringido por roles en servidor y políticas RLS de PostgreSQL. Crear una sala
          como anfitrión nunca otorga permisos administrativos.
        </p>
      </div>

      <section
        aria-label="Estado de autenticación administrativa"
        className="rounded-[22px] border-2 border-[var(--line)] bg-[var(--panel)] p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              authorized
                ? 'bg-[var(--mint)] text-[#1a1442]'
                : 'bg-[var(--gold)]/20 text-[var(--gold2)] dark:text-[var(--gold)]'
            }`}
          >
            {authorized ? (
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-2 text-sm">
            <h2 className="text-base font-extrabold text-[var(--ink)]">
              {authorized
                ? `Sesión autorizada (${session.roles.map((r) => ROLE_LABELS[r]).join(', ')})`
                : !session.supabaseReady
                  ? 'Supabase aún no está conectado en este entorno local'
                  : session.authenticated
                    ? 'Tu cuenta no posee roles administrativos asignados'
                    : 'Se requiere iniciar sesión con un rol autorizado'}
            </h2>
            <p className="text-[var(--soft)]">
              {authorized
                ? 'Las herramientas editoriales completas se habilitan en Fase 05 (Admin Center).'
                : !session.supabaseReady
                  ? 'Cuando conectes tu proyecto siguiendo docs/SUPABASE_SETUP.md (`.env.local` + migración `0001_foundation.sql`), podrás autenticarte y asignar tu rol de superadministrador.'
                  : 'Iniciá sesión con una cuenta que tenga rol autorizado en `public.user_roles`.'}
            </p>
            {session.supabaseReady && !session.authenticated && (
              <Link href="/acceder" className="btn-gold mt-2 inline-flex py-2 text-xs">
                Ir a iniciar sesión
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold text-[var(--ink)]">
          Módulos administrativos planificados (Fase 05)
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ADMIN_SECTIONS.map((sec) => {
            const allowed = authorized && hasPermission(session.roles, sec.requiredPermission);
            return (
              <div
                key={sec.id}
                className={`rounded-[20px] border-2 border-[var(--line)] bg-[var(--panel)] p-5 ${
                  allowed ? '' : 'opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--dim)] px-2.5 py-0.5 text-xs font-semibold text-[var(--soft)]">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    {sec.requiredPermission}
                  </span>
                  <span className="text-xs font-semibold text-[var(--soft)]">
                    {sec.targetPhase}
                  </span>
                </div>
                <h3 className="mt-3 font-extrabold text-[var(--ink)]">{sec.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--soft)]">
                  {sec.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold text-[var(--ink)]">Matriz de roles (RBAC)</h2>
        <div className="overflow-x-auto rounded-[20px] border-2 border-[var(--line)] bg-[var(--panel)]">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b-2 border-[var(--line)] bg-[var(--dim)] text-[var(--ink)]">
              <tr>
                <th className="px-4 py-3 font-bold">Rol</th>
                <th className="px-4 py-3 font-bold">Permisos concedidos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]/60">
              {(Object.keys(ROLE_PERMISSIONS) as AppRole[]).map((role) => (
                <tr key={role}>
                  <td className="whitespace-nowrap px-4 py-3 font-bold text-[var(--ink)]">
                    {ROLE_LABELS[role]}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--soft)]">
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
