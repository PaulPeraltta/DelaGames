import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Acerca de nosotros',
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <span className="inline-flex rounded-full bg-[var(--surface-muted)] px-3 py-1 text-xs font-semibold text-[var(--ink)]">
          Identidad institucional Del.A
        </span>
        <h1 className="text-3xl font-extrabold text-[var(--ink)]">Acerca de DelaGames</h1>
      </div>

      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
        <p>
          <strong className="text-[var(--ink)]">DelaGames</strong> nace de las actividades de{' '}
          <strong className="text-[var(--ink)]">Del.A Youth Up Buenos Aires</strong> con el objetivo
          de ofrecer una plataforma web gratuita, cuidada y accesible para el entretenimiento,
          aprendizaje e integración de niños, adolescentes, jóvenes, adultos y familias.
        </p>
        <p>
          Está abierta de forma permanente para cualquier grupo, familia o congregación que quiera
          organizar sus propias partidas, sin publicidad comercial, sin suscripciones pagas y sin
          registro obligatorio para participar.
        </p>
        <p>
          Todos los juegos —bíblicos y recreativos— se diseñan bajo valores cristianos, privacidad
          por defecto y respeto especial en el cuidado de menores.
        </p>
      </div>
    </div>
  );
}
