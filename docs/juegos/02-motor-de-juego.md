# 02 · Motor de juego (Game Engine) — DelaGames

> **Documento rector de motor de juegos.** Todo juego nuevo que se incorpore a **DelaGames** (tanto en modo individual como multijugador) **debe respetar obligatoriamente** las funciones, estados, invariantes de seguridad y contratos definidos aquí. Referencia subordinada a [SPECIFICATION.md](../producto/SPECIFICATION.md) y [ARCHITECTURE.md](../tecnica/ARCHITECTURE.md).

---

## 1. Propósito y principio de diseño

El **Game Engine** (`src/game-engine/`) es el núcleo reutilizable que controla el ciclo de vida de cualquier partida en servidor. **El motor nunca depende de un juego concreto.**

Cada juego aporta únicamente:
1. Su **definición de catálogo** (`GameModule` en `src/games/<slug>/index.ts`, registrada en `src/games/registry.ts`).
2. Su **adaptador de mecánica** (`GameEngineAdapter` en `src/games/<slug>/adapter.ts`, registrado en `src/game-engine/adapters.ts`).
3. Su **interfaz de jugador/anfitrión** (componente React que consume exclusivamente el `EngineSessionSnapshot` del servidor).

---

## 2. Ciclo de vida obligatorio de una sesión

Toda sesión ejecutada por el motor atraviesa únicamente estas fases:

```text
activa  ──(respuesta válida / tiempo agotado / revelar)──►  revelada
  ▲                                                             │
  │                                                             │
  └─────────────(avanzar ronda si quedan rondas)────────────────┤
                                                                ▼
                                                           finalizada
```

*(En Fase 04 Multijugador, este ciclo de rondas corre dentro del estado `partida` de la máquina de estados de sala `espera → cuenta_regresiva → partida → pausa → finalizada/cancelada` definida en `src/multiplayer/state-machine.ts`.)*

### Operaciones centrales del motor (`src/game-engine/runtime.ts`)

| Función | Responsabilidad | Obligatoria |
| --- | --- | --- |
| `createEngineSession(adapter, options, nowMs)` | Congela la configuración normalizada, construye y versiona las rondas de la partida e inicia la ronda 0 en fase `activa`. | Sí |
| `getEngineSnapshot(session, adapter, nowMs)` | Devuelve el estado sanitizado para el cliente. Si el cronómetro expiró (`remainingMs === 0`), transiciona automáticamente a `revelada`. | Sí |
| `submitEngineAnswer(session, adapter, submission, nowMs)` | Valida `roundId`, garantiza **idempotencia** por `submissionId`, rechaza respuestas fuera de tiempo o duplicadas, delega la evaluación al adaptador y actualiza puntaje/racha en servidor. | Sí |
| `revealEngineRound(session, nowMs)` | Permite revelar una ronda activa (al agotarse el tiempo, al saltar en modo individual o por acción del anfitrión). | Sí |
| `advanceEngineRound(session, nowMs)` | Avanza de `revelada` a la siguiente ronda `activa`, o cierra la partida en `finalizada` cuando fue la última ronda. | Sí |

---

## 3. Contrato obligatorio del adaptador (`GameEngineAdapter`)

Todo juego jugable debe implementar `GameEngineAdapter<TConfig, TRound, TAnswerPayload, TPublicPrompt, TReveal>` en `src/game-engine/runtime.ts`:

```ts
export interface GameEngineAdapter<
  TConfig extends Record<string, unknown>,
  TRound extends EngineRoundBase,
  TAnswerPayload,
  TPublicPrompt,
  TReveal,
> {
  readonly gameId: string;
  readonly gameVersion: string;
  readonly isSampleBank: boolean;

  /** Valida y acota la configuración elegida contra los límites del módulo. */
  normalizeConfig(raw: Record<string, unknown>): TConfig;

  /** Construye el arreglo congelado de rondas para esta partida. */
  buildRounds(config: TConfig): TRound[];

  /**
   * Proyecta SOLO los datos públicos permitidos durante la fase `activa`.
   * PROHIBIDO incluir respuestas correctas, soluciones ni pistas reveladas.
   */
  serializePublicPrompt(round: TRound): TPublicPrompt;

  /**
   * Evalúa la respuesta en servidor y calcula puntaje/normalización.
   */
  evaluateAnswer(
    round: TRound,
    payload: TAnswerPayload,
    context: EvaluationContext,
  ): AnswerEvaluation;

  /** Proyecta solución, explicación y/o referencia al entrar en fase `revelada`. */
  serializeReveal(round: TRound): TReveal;
}
```

### Reglas estrictas para cada función del adaptador

1. **`normalizeConfig`**: nunca confiar en parámetros enviados por el cliente. Acotar rangos (`min`/`max`) y aplicar valores por defecto seguros.
2. **`buildRounds`**: la lista generada queda congelada en la sesión; ediciones posteriores del banco en base de datos nunca alteran partidas en curso (§4.5).
3. **`serializePublicPrompt`**: **invariante de seguridad crítica** — jamás incluir `answer`, `correctOptionId`, `solution`, `verse` ni datos derivados que permitan deducir la respuesta inspeccionando la red del navegador.
4. **`evaluateAnswer`**: toda comparación (normalización Unicode, tildes, opciones, códigos) y todo cálculo de puntos ocurre exclusivamente en servidor. Usar los helpers comunes de `src/game-engine/scoring.ts`.
5. **`serializeReveal`**: solo se invoca cuando `session.phase === 'revelada'` o en el resumen final `finalizada`.

---

## 4. Invariantes de seguridad, tiempo e idempotencia

1. **Cero respuestas anticipadas**: mientras `snapshot.phase === 'activa'`, `snapshot.reveal` es estrictamente `null`.
2. **Idempotencia por `submissionId`**: cada envío desde el cliente incluye `{ roundId, submissionId, payload }`.
   - Si llega nuevamente el mismo `submissionId` para la misma ronda (ej. reintento por microcorte de Wi-Fi), el motor devuelve el mismo resultado sin duplicar puntos ni incrementar racha dos veces.
   - Si llega un `submissionId` distinto para una ronda ya respondida, el motor lo rechaza con error `409 Conflict`.
3. **Autoridad del reloj**: el tiempo transcurrido (`elapsedMs = nowMs - roundStartedAtMs`) se calcula exclusivamente en servidor. Cualquier respuesta recibida después de `roundDurationMs` (con margen técnico mínimo definido por servidor) se rechaza.
4. **Sesión con token**: las rutas `/api/game-sessions/[id]/*` exigen el encabezado `x-session-token` validado con `crypto.timingSafeEqual`.
5. **Reconexión por snapshot**: ante una recarga o pérdida momentánea de conexión, `GET /api/game-sessions/[id]` devuelve el snapshot completo actual para reconstruir la interfaz sin perder estado.

---

## 5. Sistema común de puntuación (`src/game-engine/scoring.ts`)

El motor provee funciones puras compartidas para mantener coherencia entre juegos:

- `calculateSpeedScore({ basePoints, maxSpeedBonus, elapsedMs, durationMs, multiplier })`:
  - Base: `basePoints` (ej. `100`)
  - Bonus de velocidad lineal acotado a `[0, maxSpeedBonus]`: `Math.round(maxSpeedBonus * (1 - elapsedMs / durationMs))`
  - Multiplicador de ronda (ej. `1` normal, `2` en ronda doble final).
- `calculateStreakBonus(streak, step, maxBonus)`: bonificación opcional por aciertos consecutivos.
- Los puntajes de partida se mantienen separados de la XP acumulada (§7.3).

---

## 6. API HTTP estándar del Game Engine

| Endpoint | Método | Función |
| --- | --- | --- |
| `/api/game-sessions` | `POST` | Crea una sesión de juego congelando configuración (`{ gameId, config }`) y devuelve `{ sessionId, token, snapshot }`. |
| `/api/game-sessions/[id]` | `GET` | Devuelve `{ snapshot }` sanitizado para reconexión/sincronización. |
| `/api/game-sessions/[id]/answer` | `POST` | Envía `{ roundId, submissionId, payload }` de forma idempotente y devuelve `{ snapshot, result }`. |
| `/api/game-sessions/[id]/reveal` | `POST` | Revela la ronda actual (por tiempo agotado o salto voluntario) y devuelve `{ snapshot }`. |
| `/api/game-sessions/[id]/next` | `POST` | Avanza a la siguiente ronda o cierra la partida en `finalizada` y devuelve `{ snapshot }`. |

---

## 7. Checklist obligatorio para integrar un juego futuro al Game Engine

El checklist completo y vigente está en [05 · Checklist de conformidad](./05-checklist-de-conformidad.md). Un juego que no lo cumple **no se puede jugar**. Del lado del motor, antes de integrar cualquier juego nuevo:

- [ ] Documento propio en `catalogo/<slug>.md` con reglas, puntuación y banco.
- [ ] Módulo declarado en `src/games/<slug>/index.ts` y registrado en `src/games/registry.ts`.
- [ ] Adaptador `GameEngineAdapter` en `src/games/<slug>/adapter.ts` y registrado en `src/game-engine/adapters.ts`.
- [ ] Componente de juego montado dentro de `GameLauncher` (sin romper el overlay ni la navegación global).
- [ ] Pantalla de entrada propia del juego, con sus modos y su estética, sin menú intermedio de la plataforma ([03](./03-pantalla-de-entrada-y-estetica.md)).
- [ ] Pruebas automatizadas en `tests/` verificando:
  1. Que `getEngineSnapshot` en fase `activa` **no filtra la respuesta**.
  2. Evaluación correcta/incorrecta y cálculo de puntaje en servidor.
  3. Idempotencia con `submissionId` repetido y rechazo de doble respuesta.
  4. Expiración de tiempo y ciclo completo hasta `finalizada`.
