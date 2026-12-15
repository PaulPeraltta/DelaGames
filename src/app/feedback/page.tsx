'use client';

import { useState } from 'react';

const FEEDBACK_CATEGORIES = [
  { value: 'sugerencia', label: 'Sugerencia' },
  { value: 'nuevo_juego', label: 'Idea de nuevo juego' },
  { value: 'error_tecnico', label: 'Error técnico' },
  { value: 'error_biblico', label: 'Error bíblico' },
  { value: 'contenido_inapropiado', label: 'Contenido inapropiado' },
  { value: 'agradecimiento', label: 'Agradecimiento' },
] as const;

export default function FeedbackPage() {
  const [category, setCategory] = useState<string>('sugerencia');
  const [nickname, setNickname] = useState('');
  const [congregation, setCongregation] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (message.trim().length < 5) {
      setStatus({ kind: 'err', text: 'Escribí un mensaje de al menos 5 caracteres.' });
      return;
    }
    setStatus({
      kind: 'ok',
      text: 'Formulario validado en cliente. La persistencia en la tabla `feedback` de Supabase (con antispam) se conecta al configurar `.env.local` en Fase 02.',
    });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <span className="pill-mint">Tu opinión suma</span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)]">
          Feedback y sugerencias
        </h1>
        <p className="text-sm text-[var(--soft)]">
          Tanto invitados como usuarios registrados pueden proponer juegos, reportar errores o
          compartir agradecimientos. Indicar tu congregación es totalmente voluntario.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[22px] border-2 border-[var(--line)] bg-[var(--panel)] p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="fb-cat" className="block text-sm font-semibold text-[var(--soft)]">
              Categoría
            </label>
            <select
              id="fb-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="game-input text-sm"
            >
              {FEEDBACK_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fb-nick" className="block text-sm font-semibold text-[var(--soft)]">
              Apodo (opcional)
            </label>
            <input
              id="fb-nick"
              value={nickname}
              onChange={(e) => setNickname(e.target.value.slice(0, 40))}
              placeholder="Ej: Sofía"
              className="game-input text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="fb-church" className="block text-sm font-semibold text-[var(--soft)]">
            Congregación / iglesia (opcional y privada)
          </label>
          <input
            id="fb-church"
            value={congregation}
            onChange={(e) => setCongregation(e.target.value.slice(0, 120))}
            placeholder="Ej: Del.A San Miguel"
            className="game-input text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="fb-msg" className="block text-sm font-semibold text-[var(--soft)]">
            Mensaje
          </label>
          <textarea
            id="fb-msg"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
            placeholder="Contanos tu sugerencia o el detalle del error..."
            className="game-input text-sm"
          />
        </div>

        <button type="submit" className="btn-gold text-sm">
          Enviar feedback
        </button>

        {status && (
          <p
            role="status"
            className={`rounded-2xl p-3.5 text-xs font-semibold leading-relaxed ${
              status.kind === 'ok'
                ? 'bg-[var(--mint)] text-[#1a1442]'
                : 'border-2 border-[var(--coral)] bg-[var(--dim)] text-[var(--coral)]'
            }`}
          >
            {status.text}
          </p>
        )}
      </form>
    </div>
  );
}
