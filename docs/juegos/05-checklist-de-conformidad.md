# 05 · Checklist de conformidad (la puerta de cada juego)

Un juego **no se puede jugar** hasta cumplir **los 13 ítems**. El bloqueo es real y está en tres lugares:

- **Servidor:** `POST /api/game-sessions` y `POST /api/rooms` rechazan crear una partida o una sala de un juego que no cumple (HTTP 403, con la lista de lo que falta).
- **Interfaz:** el botón "Iniciar juego" queda como **Pronto** y el overlay del juego muestra qué requisitos faltan.
- **Pruebas:** `tests/game-conformance.test.ts` verifica que cada evidencia declarada exista y sea cierta.

El estado del juego (`borrador`, `pruebas`, `publicado`) y los datos de la base **no** habilitan nada; solo la conformidad declarada en el código.

## Los 13 ítems

| N.º | Clave (`conformance`) | Ítem | Cómo se verifica |
| --- | --- | --- | --- |
| 1 | `registro` | Módulo registrado con contrato válido ([01](./01-contrato-game-module.md)). | Automático. |
| 2 | `adaptador` | Adaptador `GameEngineAdapter` registrado en el motor ([02](./02-motor-de-juego.md)). | Declarado + prueba (el adaptador debe existir en `src/game-engine/adapters.ts`). |
| 3 | `documento` | Documento propio del juego en `catalogo/<slug>.md` (plantilla). | Declarado + prueba (el archivo debe existir). |
| 4 | `portada` | Portada declarada (`coverImage`). | Automático. |
| 5 | `pantallaEntrada` | Pantalla de entrada propia, con los modos soportados y la estética del juego ([03](./03-pantalla-de-entrada-y-estetica.md)). | Declarado + prueba (el componente debe existir). |
| 6 | `sinFiltrarRespuestas` | La respuesta correcta nunca llega al cliente antes de revelar ([04](./04-seguridad-de-modulos.md)). | Declarado + prueba automatizada en `tests/`. |
| 7 | `idempotencia` | Envíos idempotentes por `submissionId`. | Declarado + prueba automatizada. |
| 8 | `versionCongelada` | Se congela la versión de configuración y de banco al iniciar la partida. | Declarado + prueba automatizada. |
| 9 | `pruebasMotor` | Pruebas de puntaje, expiración de tiempo y ciclo completo hasta `finalizada`. | Declarado + prueba automatizada. |
| 10 | `pruebasEmpateReconexion` | Pruebas de empate y de reconexión. | Declarado + prueba automatizada. |
| 11 | `bancoVerificado` | Banco de contenido verificado, con referencias y licencias validadas. | **Aprobación humana** registrada. |
| 12 | `pruebasResponsive` | Pruebas responsive en Android, iPhone y PC, con accesibilidad básica. | **Aprobación humana** registrada. |
| 13 | `sinDatosDePrueba` | Sin datos de prueba (`isSampleData: false`). | Automático. |

## Cómo se declara un ítem

En `src/games/<slug>/index.ts`:

```ts
conformance: {
  adaptador: {
    met: true,
    evidence: 'Adaptador del motor registrado',
    evidencePath: 'src/games/<slug>/adapter.ts', // la prueba verifica que exista
  },
  bancoVerificado: {
    met: true,
    evidence: 'Aprobado por <nombre> el <fecha>: referencias y licencias revisadas',
  },
},
```

- Un ítem **no declarado** o con `met: false` cuenta como pendiente.
- Todo ítem con `met: true` debe llevar `evidence`. Si es verificable en el repositorio, además `evidencePath` (ruta desde la raíz): la prueba falla si el archivo no existe.
- No se declara `met: true` sin la evidencia real. Declarar algo falso es peor que dejarlo pendiente.

## Aprobaciones humanas (ítems 11 y 12)

No se pueden automatizar. Las registra la persona responsable, indicando quién aprobó y cuándo, en `evidence`. Sin ese registro el ítem sigue pendiente.

## Desarrollo local

Para poder probar un juego mientras se lo construye, en **desarrollo** (nunca en producción) se puede desbloquear con la variable de entorno:

```bash
NEXT_PUBLIC_DELAGAMES_ALLOW_NONCONFORMING=1
```

Se ignora por completo cuando `NODE_ENV === 'production'`. Con la variable activa la interfaz muestra un aviso de que el juego **no cumple**.
