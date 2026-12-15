'use client';

import { useEffect, useState } from 'react';
import { useSession } from '@/hooks/useSession';
import { FEEDBACK_CATEGORIES, type FeedbackCategory } from '@/services/feedback';

export default function FeedbackPage() {
  const { profile } = useSession();
  const [category, setCategory] = useState<FeedbackCategory>('sugerencia');
  const [nickname, setNickname] = useState('');
  const [congregation, setCongregation] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // honeypot antispam
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (profile?.nickname && !nickname) {
      setNickname(profile.nickname);
    }
    if (profile?.congregationName && !congregation) {
      setCongregation(profile.congregationName);
    }
  }, [profile, nickname, congregation]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    if (message.trim().length < 5) {
      setStatus({ kind: 'err', text: 'Escribí un mensaje de al menos 5 caracteres.' });
      return;
    }

    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          nickname,
          congregation,
          message,
          website,
        }),
      });
      const payload = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setStatus({ kind: 'err', text: payload.error ?? 'No se pudo enviar tu mensaje.' });
        return;
      }
      setMessage('');
      setStatus({
        kind: 'ok',
        text: payload.message ?? '¡Gracias! Recibimos tu feedback.',
      });
    } catch {
      setStatus({ kind: 'err', text: 'No se pudo conectar con el servidor. Probá de nuevo.' });
    } finally {
      setSubmitting(false);
    }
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
        {/* Campo honeypot oculto para bots */}
        <input
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="fb-cat" className="block text-sm font-semibold text-[var(--soft)]">
              Categoría
            </label>
            <select
              id="fb-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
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

        <button type="submit" disabled={submitting} className="btn-gold text-sm disabled:opacity-50">
          {submitting ? 'Enviando…' : 'Enviar feedback'}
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
