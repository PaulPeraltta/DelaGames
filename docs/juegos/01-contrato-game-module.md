# 01 · Contrato `GameModule`

> Define el contrato técnico para integrar nuevos juegos sin modificar el núcleo de la plataforma (§9.7 de [SPECIFICATION.md](../producto/SPECIFICATION.md)).

## 1. Contrato obligatorio

Todo módulo ubicado en `src/games/<slug>/index.ts` debe exportar un objeto que cumpla la interfaz `GameModule` definida en `src/game-engine/types.ts`:

- **Identidad**: `id` único, `slug` URL-safe, `name`, `shortDescription`, `description`, `version` (semver), `status` (`borrador | pruebas | publicado | mantenimiento`).
- **Clasificación**: `engine` (mecánica base), `categories`, `ageGroups`, `difficulty`, `modalities` (solo las realmente soportadas), `minPlayers`, `maxPlayers`, `estimatedMinutes`, `requiresConnection`, `materials`.
- **Presentación**: `theme` (ambientación visual propia del juego), `coverImage`, `instructions` (paso a paso), `printableResources`, `audioVisualResources`. La pantalla de entrada se rige por [03](./03-pantalla-de-entrada-y-estetica.md).
- **Configuración y reglas**:
  - `configSchema`: lista tipada de opciones configurables compatibles con la mecánica (rondas, tiempo, dificultad, pistas, etc.). Nunca ofrecer parámetros incompatibles.
  - `scoring`: política de puntuación (`basePoints`, `speedBonus`, `streakBonus`, `penaltyEnabled`, `rankedEligible`).
  - `moderation`: si admite aportes comunitarios y si exige referencia bíblica obligatoria.
- **Capacidades técnicas (`runtime`)**:
  - `supportsProjection`: compatibilidad con pantalla grande y respuestas desde celulares.
  - `supportsReconnection`: capacidad de reconstruir la vista desde un snapshot del servidor.
  - `events`: catálogo de eventos de dominio del juego.
  - `stateTransitions`: tabla explícita de transiciones válidas.
  - `answerValidation`: estrategia declarada (siempre ejecutada en servidor).
- **Conformidad (`conformance`)**: la declaración de qué ítems del [checklist](./05-checklist-de-conformidad.md) cumple el juego, cada uno con su evidencia. **Un módulo nuevo empieza con `conformance: {}` y está bloqueado hasta completarla.**

## 2. Registro de módulos

Los juegos se registran de forma centralizada en `src/games/registry.ts` usando `createGameRegistry()` (`src/game-engine/registry.ts`), que valida automáticamente en tiempo de carga y en pruebas:

1. Unicidad de `id` y `slug`.
2. Validez de rangos (`minPlayers >= 1`, `maxPlayers >= minPlayers`, `estimatedMinutes > 0`).
3. Presencia de al menos una categoría, una modalidad y un grupo etario.
4. Esquema de configuración coherente (valores por defecto dentro de rangos permitidos).

Estar registrado **no** habilita jugar: eso lo decide la conformidad ([05](./05-checklist-de-conformidad.md)).
