# Especificación de juego — Mil Razones

> **Slug:** `mil-razones` · **Motor:** `completar_palabras` · **Origen:** evolución directa del prototipo `legacy/mil-razones-python/mil_razones.py`.

## 1. Descripción y objetivo

**Mil Razones** es un desafío rápido de palabras bíblicas en el que los participantes deben descubrir una palabra oculta antes de que termine el reloj, combinando cinco dinámicas:

1. **Letras ocultas** (ej. `S _ N _ D _ D` → `SANIDAD`)
2. **Palabra secreta** (ej. `P R _ S _ N C _ A` → `PRESENCIA`)
3. **Anagrama** (ej. `V O P R I S Ó I N` → `PROVISIÓN`)
4. **Adivinanza** (pregunta + casilleros vacíos según longitud)
5. **Completá la frase** (frase incompleta + casilleros vacíos)

La última ronda de cada partida es siempre la **Ronda doble (`×2`)**: `MISERICORDIA`.

## 2. Configuración compatible

| Parámetro | Tipo | Valores / Rango | Defecto |
| --- | --- | --- | --- |
| `rounds` | `select` | `6`, `12`, `16` | `6` |
| `secondsPerRound` | `number` | `15` a `45` segundos | `25` |

## 3. Reglas de validación y puntaje

- **Normalización de texto (`normalizeWord`)**: convierte a mayúsculas, aplica descomposición Unicode NFD, elimina marcas diacríticas (tildes) y conserva solo caracteres alfanuméricos. Ej.: `provisión` ≡ `PROVISION`.
- **Puntaje por acierto**:
  - `base = 100`
  - `speedBonus = round(100 * (1 - elapsedMs / durationMs))` (entre `0` y `100`)
  - `multiplicador = 2` en la última ronda (**Ronda doble**), `1` en el resto.
  - Total posible por ronda normal: **100 a 200 pts**. Ronda doble final: **200 a 400 pts**.
- **Sin penalización por error**: respuesta incorrecta o sin responder otorga `0 pts`.

## 4. Revelación y cierre

- Al responder (en modo individual), al agotar el cronómetro o al tocar **Revelar**, el servidor revela:
  - Palabra completa (se rellenan los casilleros faltantes en color menta).
  - Cita bíblica y versículo correspondiente.
- Al finalizar todas las rondas se muestra puntaje total, cantidad de aciertos, mejor racha y resumen de las palabras descubiertas.

## 5. Integración con el Game Engine

Cumple íntegramente el contrato `GameEngineAdapter` definido en [GAME_ENGINE.md](../../GAME_ENGINE.md):
- Las palabras y versículos nunca viajan al cliente durante la fase `activa`.
- Toda validación, normalización y puntaje corren en servidor con idempotencia por `submissionId`.
