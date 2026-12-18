# 04 · Seguridad de los módulos de juego

Reglas obligatorias para todo juego. Cada una se comprueba con una prueba automatizada (ver [checklist](./05-checklist-de-conformidad.md)).

1. **Cero respuestas en el cliente antes de revelar** (`sinFiltrarRespuestas`): el snapshot enviado al cliente durante la fase activa jamás incluye la respuesta correcta.
2. **Idempotencia** (`idempotencia`): cada envío de respuesta incluye `roundId` y `submissionId` único por jugador y ronda; un envío repetido no cuenta dos veces.
3. **Versionado de contenido** (`versionCongelada`): al iniciar una partida se congela la versión de la configuración y del banco seleccionado, para que ediciones posteriores no alteren partidas en curso.
4. **Sin datos de prueba en producción** (`sinDatosDePrueba`): los módulos de Fase 01 nacen en `borrador` con `isSampleData: true` hasta contar con especificación propia, banco verificado y pruebas completas.
5. **Validación siempre en servidor**: permisos, transiciones de fase, tiempos, respuestas y puntajes. El contrato declara `answerValidation: 'server_authoritative'` y el registro lo exige.
