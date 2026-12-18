# 03 · Pantalla de entrada y estética propia

Decisión de diseño (diciembre 2026). Aplica a todo juego nuevo y a los existentes cuando se migren.

## Principio

**"Iniciar juego" abre el juego, no un menú.** Desde la ficha, las tarjetas, el modal de detalle o el acceso por QR, la plataforma monta directamente el componente del juego dentro de `GameLauncher`. La plataforma **no** muestra una pantalla intermedia de "Elegí cómo querés jugar".

## Requisitos

1. **El juego es dueño de su primera pantalla (pantalla de entrada).** Ahí ofrece los modos que declara en `modalities`: *Individual*, *Crear sala*, *Unirse* (código de 6 caracteres o QR) y, solo en los juegos que lo soporten, *Encontrar rival*. Solo se muestran los modos realmente soportados. Textos base:
   - Individual: "Jugá solo a tu ritmo o en modo práctica libre."
   - Crear sala: "Armá una partida para amigos, familia o proyector."
   - Unirse: "Ingresá con un código de 6 dígitos o QR."
   - Encontrar rival: "Te emparejamos con otra persona para jugar ahora." (ver la sección de abajo).
2. **Estética propia.** La pantalla de entrada y todas las pantallas internas usan el `theme` del juego (colores, tipografía, formas y componentes propios) y **no** los componentes de marca de la plataforma. La identidad de Dela Games vive en el catálogo, las fichas y la navegación, no dentro de los juegos. Ejemplo: Mil Razones usa fichas, casilleros punteados y botones 3D dorado y menta sobre azul noche ([ver su documento](./catalogo/mil-razones.md)).
3. **Marco mínimo de la plataforma.** Es lo único común a todos los juegos: una barra superior discreta con "Dela Games", pantalla completa y **Salir**. Debe estar siempre visible y con contraste suficiente sobre el fondo de cada juego.
4. **Campo de código.** Seis caracteres; el juego lo dibuja con su estética (en Mil Razones, seis casilleros punteados). El acceso `/unirse?code=XXXXXX` (QR o enlace) pasa primero por la plataforma, que busca a qué juego pertenece el código y abre **ese juego** en este paso, con el código ya cargado. `/unirse` es solo esa puerta técnica: no es un modo ni una lista de salas.
5. **El juego no pide apodo ni avatar: la identidad se resuelve antes de entrar.** El apodo y el avatar vienen de la sesión (cuenta, o invitado que ya los eligió). Si la persona **no tiene sesión** (por ejemplo, escaneó un QR sin haber entrado nunca), la plataforma muestra primero la pantalla **"Antes de entrar"** (ver el flujo de abajo), y recién después abre el juego. El juego solo recibe a alguien que ya tiene identidad. Esto vale para *Unirse*, *Crear sala*, *Individual* y *Encontrar rival*.
6. **Contenido mínimo.** Identidad del juego, modos con su descripción corta, el código para unirse, estados de carga ("Iniciando…", "Creando sala…", "Cargando sala…", "Buscando rival…") y de error (código inválido, "La sala se cerró", "Saliste de la sala", "Reconectando…", "No encontramos rival, probá de nuevo").
7. **Accesibilidad y responsive.** Android, iPhone y PC; objetivos táctiles de al menos 44 px; contraste de texto de al menos 4.5:1; respetar "animaciones reducidas"; el mismo flujo en vertical (celular) y en horizontal (pantalla grande o proyector).

## Flujo de identidad antes de entrar

Decisión de diseño (diciembre 2026). Resuelve el caso de quien llega sin cuenta ni sesión de invitado, por ejemplo con un QR o un enlace a una sala.

1. La persona llega a un juego o a `/unirse?code=XXXXXX`.
2. La plataforma comprueba si hay sesión (cuenta o invitado). **Si la hay**, sigue de largo: abre el juego, con el código ya cargado si lo hubo.
3. **Si no la hay**, muestra **"Antes de entrar"**: una línea de contexto ("Vas a entrar a una sala de Mil Razones · ABC123"), el campo **Apodo**, los **5 avatares de invitado** y el botón **Entrar a la sala**. Debajo, dos salidas: **¿Ya tenés cuenta? Iniciar sesión** y **Crear cuenta**.
4. Al terminar (como invitado, iniciando sesión o creando cuenta) la plataforma **conserva el destino y el código** y abre el juego. No hay que volver a escanear ni a escribir nada.

Reglas:
- Es **el mismo formulario de invitado de Acceder**, con la línea de contexto y sin perder el destino. Mantiene sus validaciones (apodo de al menos 2 caracteres, hoy) y el límite de 5 avatares para invitados.
- Se pide **una sola vez**, en la plataforma. Ningún juego muestra su propio campo de apodo.
- Si el destino es un juego sin código (por ejemplo, **Iniciar juego** desde la ficha), la línea de contexto dice "Vas a jugar [juego]".
- Queda fuera de este flujo la pantalla de error de código ("No encontramos esa sala"), que pertenece a `/unirse`.
- **Pendiente de decidir:** un botón opcional **Entrar rápido** con apodo y avatar automáticos (por ejemplo, para reuniones con proyector), que se podría cambiar después desde el Perfil.

Diseño: en el canvas, filas "Antes de entrar" en las secciones Desktop y Mobile, en claro y oscuro, con su estado de error.

## Encontrar rival (modo opcional)

Decisión de diseño (diciembre 2026). **No hay lista de salas abiertas** en ningún juego. En su lugar, los juegos de a dos o con modalidad competitiva pueden ofrecer **Encontrar rival**: un botón que empareja a la persona con otra que también esté buscando, sin elegir sala ni escribir códigos.

- Lo muestra el juego en su pantalla de entrada, con su estética, junto a los otros modos. Solo aparece si el juego lo soporta.
- Mientras busca, el juego muestra "Buscando rival…" con un botón para cancelar. Si no aparece nadie, ofrece volver a intentar, jugar solo o crear una sala.
- Usa la identidad de la sesión (apodo y avatar), igual que los demás modos.
- Se complementa con **Invitar a jugar** a un amigo (pantalla Amigos), que sí es una invitación a alguien conocido.

**Seguridad (decisión de diciembre 2026).** Hoy **no hay chat ni mensajes** entre jugadores: quien se empareja solo comparte una partida, y lo único visible del otro es su apodo y su avatar prediseñado. Con esa condición, Encontrar rival **no genera un riesgo actual y no bloquea su construcción**. **Hay que volver a revisarlo cuando existan Amigos y mensajes**, o cualquier forma de contacto entre jugadores, porque ahí cambia la exposición de los menores ([SPECIFICATION §2.2](../producto/SPECIFICATION.md)).

**Pendiente de definir al construirlo** (no es parte del contrato actual):
- **Si se agrega contacto entre jugadores** (amigos, mensajes): reglas para emparejar con desconocidos, como emparejamiento por franja de edad o por congregación, apodos y avatares prediseñados y un botón de reportar.
- **Invitados.** ¿Pueden usar Encontrar rival? Los invitados son solo locales y no tienen ranking.
- Cuántos jugadores empareja cada juego, cuánto espera, qué pasa si alguien se desconecta y si cuenta para el ranking.
- Cómo se declara en el contrato (hoy `modalities` no tiene este valor) y qué infraestructura de emparejamiento lo sostiene.

## Cómo se comprueba

Es el ítem `pantallaEntrada` del [checklist](./05-checklist-de-conformidad.md). La evidencia es la ruta del componente de entrada del juego (por convención, `src/games/<slug>/EntryScreen.tsx`); una prueba automática verifica que el archivo exista.

> **Pendiente de reflejar en código:** hoy el overlay de la plataforma (`GameOverlay`, vista de menú) todavía muestra el menú de modos. Mientras esa pantalla no exista en un juego, el ítem queda sin cumplir y el juego permanece bloqueado.

## Ejemplo de referencia (no es el diseño final)

El canvas de diseño de Dela Games incluye una pantalla de entrada de **ejemplo** para Mil Razones: el título armado con fichas, tres botones grandes (Jugar solo, Crear sala, Unirme) y el código de sala en seis casilleros punteados, sobre el azul noche del juego. Ilustra el principio de este documento. **No es el diseño definitivo:** el diseño final de la pantalla de entrada de Mil Razones se hace más adelante.
