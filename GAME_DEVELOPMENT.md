# Guía de desarrollo de juegos — DelaGames

> Define el contrato técnico (`GameModule`) para integrar nuevos juegos sin modificar el núcleo de la plataforma (§9.7 de [SPECIFICATION.md](./SPECIFICATION.md)).

## 1. Contrato obligatorio (`GameModule`)

Todo módulo ubicado en `src/games/<slug>/index.ts` debe exportar un objeto que cumpla la interfaz `GameModule` definida en `src/game-engine/types.ts`:

- **Identidad**: `id` único, `slug` URL-safe, `name`, `shortDescription`, `description`, `version` (semver), `status` (`borrador | pruebas | publicado | mantenimiento`).
- **Clasificación**: `engine` (mecánica base), `categories`, `ageGroups`, `difficulty`, `modalities` (solo las realmente soportadas), `minPlayers`, `maxPlayers`, `estimatedMinutes`, `requiresConnection`, `materials`.
- **Presentación**: `theme` (ambientación visual propia del juego), `coverImage` (opcional), `instructions` (paso a paso), `printableResources`, `audioVisualResources`.
- **Configuración y reglas**:
  - `configSchema`: lista tipada de opciones configurables compatibles con la mecánica (rondas, tiempo, dificultad, pistas, etc.). Nunca ofrecer parámetros incompatibles.
  - `scoring`: política de puntuación (`basePoints`, `speedBonus`, `streakBonus`, `penaltyEnabled`, `rankedEligible`).
  - `moderation`: si admite aportes comunitarios y si exige referencia bíblica obligatoria.
- **Capacidades técnicas (`runtime`)**:
  - `supportsProjection`: compatibilidad con pantalla grande + respuestas desde celulares.
  - `supportsReconnection`: capacidad de reconstruir vista desde snapshot del servidor.
  - `events`: catálogo de eventos de dominio del juego.
  - `stateTransitions`: tabla explícita de transiciones válidas.
  - `answerValidation`: estrategia declarada (siempre ejecutada en servidor).

## 2. Registro de módulos

Los juegos se registran de forma centralizada en `src/games/registry.ts` usando `createGameRegistry()` (`src/game-engine/registry.ts`), que valida automáticamente en tiempo de carga y en pruebas:

1. Unicidad de `id` y `slug`.
2. Validez de rangos (`minPlayers >= 1`, `maxPlayers >= minPlayers`, `estimatedMinutes > 0`).
3. Presencia de al menos una categoría, una modalidad y un grupo etario.
4. Esquema de configuración coherente (valores por defecto dentro de rangos permitidos).

## 3. Reglas de seguridad para módulos de juego

1. **Cero respuestas en el cliente antes de revelar**: el snapshot enviado al cliente durante la fase activa jamás incluye la respuesta correcta.
2. **Idempotencia**: cada envío de respuesta incluye `roundId` y `submissionId` único por jugador/ronda.
3. **Versionado de contenido**: al iniciar una partida, se congela la versión de la configuración y del banco seleccionado para que ediciones posteriores no alteren partidas en curso.
4. **Sin datos de prueba en producción**: los módulos de Fase 01 nacen en estado `borrador` con marca `isSampleData: true` hasta contar con especificación propia, banco verificado y pruebas completas.

## 4. Checklist para pasar un juego a `publicado`

- [ ] Especificación particular del juego documentada en `docs/games/<slug>.md`.
- [ ] Banco de contenido verificado y con referencias/licencias validadas.
- [ ] Reglas de evaluación y puntaje implementadas y probadas en servidor.
- [ ] Pruebas unitarias de validación de respuestas, empate y reconexión.
- [ ] Pruebas responsive en Android, iPhone y PC, incluyendo accesibilidad básica.
