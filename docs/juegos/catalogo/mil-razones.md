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

## 5. Pantalla de entrada y estética

Debe cumplir [03 · Pantalla de entrada y estética](../03-pantalla-de-entrada-y-estetica.md) (**pendiente de implementar**; hoy el juego pasa por el menú de modos de la plataforma): al tocar **Iniciar juego** se abre el juego, y su primera pantalla ofrece los dos modos que soporta, **Individual** y **Sala** (crear o unirse con código), con la estética propia de Mil Razones.

- **Fondo y paneles:** azul noche `#1a1442`, paneles `#241c55`, bordes `#4a3f94`, línea punteada `#6b5fc4`.
- **Fichas:** doradas `#ffcf5a` con sombra `#b8892a`; menta `#8ff0d6` con sombra `#3fae94` cuando la letra está completa. Texto `#1a1442`, peso 800.
- **Casilleros vacíos:** borde punteado `#6b5fc4`, texto menta. Son también el **campo del código de sala** (seis casilleros).
- **Botones:** 3D, dorado para la acción principal (Jugar solo) y menta para Crear sala; contorno punteado para Unirme.
- **Tipografía:** Lexend. Reloj en anillo circular menta.
- Componentes existentes: `.letter-tile`, `.letter-tile-mint`, `.letter-tile-gap`, `.mr-tiles` y `.btn-gold` / `.btn-mint` / `.btn-ghost-dark` en `src/app/globals.css`.

Estado: hay una pantalla de **ejemplo** en el canvas de diseño (título armado con fichas, tres botones Jugar solo / Crear sala / Unirme y el código en seis casilleros punteados). Es solo una referencia: el diseño definitivo de Mil Razones se hace más adelante.

## 6. Integración con el Game Engine

Cumple íntegramente el contrato `GameEngineAdapter` definido en [02 · Motor de juego](../02-motor-de-juego.md):
- Las palabras y versículos nunca viajan al cliente durante la fase `activa`.
- Toda validación, normalización y puntaje corren en servidor con idempotencia por `submissionId`.
