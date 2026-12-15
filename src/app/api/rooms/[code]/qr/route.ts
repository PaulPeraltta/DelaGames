import QRCode from 'qrcode';
import { NextResponse } from 'next/server';
import { getLiveRoomByCode } from '@/multiplayer/room-store';

interface RouteContext {
  params: Promise<{ code: string }>;
}

/**
 * Genera el código QR en SVG exclusivamente para salas activas existentes.
 */
export async function GET(request: Request, context: RouteContext) {
  const { code } = await context.params;
  const room = getLiveRoomByCode(code);
  if (!room) {
    return NextResponse.json({ error: 'Sala no encontrada.' }, { status: 404 });
  }

  const reqUrl = new URL(request.url);
  const requestedUrl = reqUrl.searchParams.get('url');

  // Solo aceptamos URLs que apunten a `/unirse?code=<room.code>`
  let target = `${reqUrl.origin}/unirse?code=${room.code}`;
  if (requestedUrl) {
    try {
      const parsed = new URL(requestedUrl);
      if (
        (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        parsed.pathname === '/unirse' &&
        parsed.searchParams.get('code') === room.code
      ) {
        target = parsed.toString();
      }
    } catch {
      // Ignoramos URL malformada y usamos fallback seguro
    }
  }

  const svg = await QRCode.toString(target, {
    type: 'svg',
    margin: 3,
    color: { dark: '#1a1442', light: '#ffffff' },
  });

  return new NextResponse(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'private, max-age=300',
    },
  });
}
