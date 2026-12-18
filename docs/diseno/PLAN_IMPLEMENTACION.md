# Plan para llevar el diseño de DelaGames al código

Estado: aprobado (diciembre 2026). El diseño completo está en el canvas "DelaGames · Branding" y el inventario en [DESIGN_INVENTORY.md](./DESIGN_INVENTORY.md). Cada etapa termina en algo que se puede ver y probar.

## Etapa 0 · Base de diseño
Pasar marca y tokens al código: colores (coral, tinta, hueso, fichas), tipografía Outfit en lugar de Lexend, botones con relieve y modo claro/oscuro. Sin pantallas nuevas todavía.
Listo cuando: los componentes base (botón, tarjeta, campo, etiqueta, interruptor) existen y se ven bien en los dos temas.

## Etapa 1 · Marco de la plataforma
Barra lateral con iconos (Inicio, Juegos, Categorías, Mis juegos, Amigos con "Pronto"), encabezado simple (logo, buscador, tema, cuenta) y barra inferior de mobile con cinco pestañas.
Listo cuando: se navega en desktop y mobile sin pantallas rotas.

## Etapa 2 · Identidad y acceso
Acceder con tres caminos, formularios, estados de error y "Olvidé mi clave", y la pantalla "Antes de entrar". Los avatares pasan a imágenes (`public/avatars`), 5 para invitado y 8 con cuenta.
Listo cuando: un invitado nuevo llega con un código y entra a la sala con apodo y avatar.

## Etapa 3 · Catálogo
Inicio (continuar, destacados, recomendados), Juegos con filtros, Categorías, detalle de categoría, ficha del juego y la ventana de vista rápida. Estados vacíos y "Pronto".
Listo cuando: se explora todo el catálogo en ambos temas.

## Etapa 4 · Perfil
Perfil con cuenta e invitado, edición de avatar y de datos, congregación (Dela u Otro), nombre de usuario `@` y privacidad. Estadísticas y favoritos quedan en diseño hasta que existan los datos.
Listo cuando: se guarda un perfil y el invitado ve los datos difuminados con el aviso.

## Etapa 5 · Páginas simples
Feedback con sus estados, Acerca de con el texto nuevo, la 404 y las pantallas "sin acceso" del panel de administración.
Listo cuando: las cuatro páginas coinciden con el diseño en desktop y mobile.

## Etapa 6 · Entrada de los juegos
Puerta `/unirse` (solo código, sin apodo) y la pantalla de entrada propia de cada juego, sin menú intermedio. Esto desbloquea el ítem `pantallaEntrada` del checklist de conformidad.
Listo cuando: "Iniciar juego" abre el juego directo y Mil Razones deja de estar bloqueado por ese ítem.

## Etapa 7 · Lo que depende de datos nuevos
Amigos (necesita `@usuario` y tablas), estadísticas y favoritos del perfil, y Encontrar rival. Se revisa la seguridad con menores cuando existan amigos y mensajes.
Listo cuando: cada función tiene su modelo de datos y reglas de acceso aprobados.

## Etapa 8 · Panel de administración
Portada con los seis módulos y, uno por uno, cada módulo real. El primero con uso inmediato es moderación y feedback.
Es la Fase 05 del roadmap.

## Reglas para todas las etapas
Una etapa por vez, con pruebas y revisión de contraste en claro y oscuro.
No se cambia el motor de juegos ni las reglas de seguridad al pasar el diseño.
Los textos del diseño reemplazan a los actuales, empezando por Acerca de (sin Youth Up).

## Preguntas para decidir antes de empezar
¿Se hace una rama aparte para el rediseño?
¿Se mantiene el diseño actual de Mil Razones hasta rediseñarlo por dentro?
¿Entrar rápido con nombre automático entra en la etapa 2 o queda para después?
