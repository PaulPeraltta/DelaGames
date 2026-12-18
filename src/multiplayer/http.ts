import { NextResponse } from 'next/server';
import { StateConflictError } from '@/storage/mutate';
import { RoomError } from './room-engine';

/** Convierte un error de sala o de almacenamiento en la respuesta HTTP correspondiente. */
export function roomErrorResponse(err: unknown, fallbackMessage: string): NextResponse {
  if (err instanceof RoomError) {
    return NextResponse.json({ error: err.message }, { status: err.statusCode });
  }
  if (err instanceof StateConflictError) {
    return NextResponse.json({ error: err.message }, { status: 503, headers: { 'Retry-After': '1' } });
  }
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
