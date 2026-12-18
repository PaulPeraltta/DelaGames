/**
 * Clave del cliente para limitar uso. Detrás de un proxy confiable (Vercel, Railway)
 * `x-forwarded-for` lo fija la plataforma. Sin esos encabezados (desarrollo local)
 * todos comparten la clave 'local'.
 */
export function getClientKey(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) {
    const first = fwd.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'local';
}
