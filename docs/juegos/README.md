# Desarrollo de juegos — DelaGames

Todo lo necesario para crear, integrar y publicar un juego está en esta carpeta. Si algo sobre juegos no está acá, no es un requisito.

> **Regla de oro:** un juego **no se puede jugar** hasta cumplir *todos* los ítems del [checklist de conformidad](./05-checklist-de-conformidad.md). No es una recomendación: el sistema lo bloquea (en el servidor, en la interfaz y en las pruebas).

## Mapa de documentos

| Documento | Para qué sirve | Cuándo leerlo |
| --- | --- | --- |
| [01 · Contrato `GameModule`](./01-contrato-game-module.md) | Qué declara un juego (identidad, clasificación, presentación, reglas) y cómo se registra. | Al empezar un juego. |
| [02 · Motor de juego](./02-motor-de-juego.md) | Ciclo de vida, estados y funciones que todo juego debe respetar; APIs. | Al escribir el adaptador. |
| [03 · Pantalla de entrada y estética](./03-pantalla-de-entrada-y-estetica.md) | Los modos (Individual, Crear sala, Unirse y, si el juego lo soporta, Encontrar rival) viven dentro del juego, con su propia estética. El juego no pide apodo: lo toma de la sesión. | Al diseñar el juego. |
| [04 · Seguridad de los módulos](./04-seguridad-de-modulos.md) | Reglas de seguridad obligatorias. | Antes de escribir pruebas. |
| [05 · Checklist de conformidad](./05-checklist-de-conformidad.md) | Los 13 ítems que desbloquean un juego, cómo se declaran y cómo se verifican. | Siempre; es la puerta final. |
| [Plantilla de juego](./plantilla-juego.md) | Estructura del documento propio de cada juego. | Al crear `catalogo/<slug>.md`. |
| [Catálogo](./catalogo/) | Un documento por juego (reglas, puntaje, banco, estética). | Para ver un ejemplo completo: [Mil Razones](./catalogo/mil-razones.md). |

## Cómo se crea un juego (en orden)

1. Copiar la [plantilla](./plantilla-juego.md) a `catalogo/<slug>.md` y completarla (reglas, puntaje, banco, estética y pantalla de entrada).
2. Crear el módulo `src/games/<slug>/index.ts` según el [contrato](./01-contrato-game-module.md) y registrarlo en `src/games/registry.ts`. Nace en estado `borrador` con `conformance: {}`.
3. Escribir el adaptador del motor (`src/games/<slug>/adapter.ts`) y registrarlo en `src/game-engine/adapters.ts` ([motor](./02-motor-de-juego.md)).
4. Crear la pantalla de entrada del juego con su estética ([03](./03-pantalla-de-entrada-y-estetica.md)).
5. Escribir las pruebas que exigen [04](./04-seguridad-de-modulos.md) y el [checklist](./05-checklist-de-conformidad.md).
6. Ir declarando cada ítem cumplido en `conformance`, con su evidencia. Cuando están todos, el juego se habilita solo.

## Estados de un juego

`borrador` → `pruebas` → `publicado` (y `mantenimiento`). El estado es informativo: **lo que habilita jugar es la conformidad**, no el estado. Cambiar el estado a mano, o en la base de datos, no desbloquea un juego.

## Verificación

```bash
npm test      # incluye tests/game-conformance.test.ts: verifica evidencias y bloqueo
```
