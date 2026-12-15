import { redirect } from 'next/navigation';
import { getGameBySlug } from '@/services/catalog';

interface CreateRedirectPageProps {
  searchParams: Promise<{ juego?: string }>;
}

/**
 * Crear sala ahora vive dentro de cada juego (`/juegos/[slug]`).
 * Mantenemos `/crear` como redirección limpia para enlaces antiguos.
 */
export default async function CreateRedirectPage({ searchParams }: CreateRedirectPageProps) {
  const { juego } = await searchParams;
  if (juego && getGameBySlug(juego)) {
    redirect(`/juegos/${juego}`);
  }
  redirect('/juegos');
}
