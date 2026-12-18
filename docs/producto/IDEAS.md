# Ideas (backlog)

Ideas de juegos y de la plataforma, anotadas sin compromiso de fase ni fecha. Cuando una idea de juego se decida, pasa a su propia especificación en `docs/juegos/catalogo/<slug>.md` (ver la plantilla en `docs/juegos/plantilla-juego.md`) y se agrega al [ROADMAP](./ROADMAP.md).

---

## Tutti Frutti Cristiano

**Estado:** idea anotada. **Anotada el:** 2026-12-17.

### La idea
Un tutti frutti (o "basta") con temática cristiana. Los jugadores reciben una letra y completan categorías antes de que termine el tiempo. Las categorías son de dos tipos:
- **Cosas de la Biblia:** personajes, libros, lugares, objetos, animales, milagros, etc.
- **Cosas de la iglesia:** instrumentos, objetos del templo, ministerios, cantos, celebraciones, etc.

### Requisito pedido: distintos niveles
El juego debe poder jugarse por distintos rangos de edad y conocimiento. Los niveles quedan **por definir**; una primera propuesta, para discutir:

| Nivel | Público | Qué cambia |
|---|---|---|
| Inicial | Niños | Pocas categorías (3 a 4), muy conocidas, más tiempo por ronda |
| Intermedio | Adolescentes y familias | Más categorías, mezcla de Biblia e iglesia |
| Avanzado | Jóvenes y adultos | Categorías difíciles o específicas, menos tiempo |

Cada nivel podría variar: cantidad de categorías, tiempo por ronda, letras permitidas (evitar las difíciles en niveles bajos) y dificultad de las categorías.

### Preguntas abiertas
- ¿Se juega **individual**, **en sala** (con QR, como Mil Razones) o ambos?
- **Validación de respuestas:** el reto principal. Una respuesta libre ("David", "Dina") no se puede comprobar contra una lista cerrada. Opciones: banco de respuestas aceptadas por letra y categoría, validación del anfitrión, o votación entre jugadores.
- **Puntaje:** ¿10 puntos por respuesta válida y 5 si se repite con otro jugador, como el tutti frutti clásico? ¿Bono por velocidad como en Mil Razones?
- **Categorías:** ¿fijas por nivel o elegidas por el anfitrión al crear la sala?
- **Fase del roadmap:** podría encajar con los motores nuevos de la fase 09, o antes si reutiliza el motor de salas de la fase 04.

### Referencias en el proyecto
- Desarrollo de juegos (contrato, motor, checklist): `docs/juegos/README.md`.
- Ejemplo de especificación completa: `docs/juegos/catalogo/mil-razones.md`.
- Categorías de catálogo existentes: Palabras y Conocimiento bíblico (`src/types/domain.ts`).

---

## Foto de perfil y avatar propio (plataforma)

**Estado:** idea anotada. **Anotada el:** 2026-12-18.

### La idea
Hoy el perfil se elige entre 8 avatares prediseñados. A futuro:
- **Foto de perfil:** subir una foto propia.
- **Avatar propio:** crear un avatar combinando colores, formas y accesorios.

### Decisión de diseño ya tomada (dic. 2026)
- Los 8 avatares actuales (Estrella, Rayo, Brújula, Libro, Cohete, Corona, Música, Fuego) pasan de **emoji de texto a imagen vectorial propia**, para que se vean idénticos en Android, iPhone y PC. Se guardarían como archivos en `public/avatars/<key>.svg` y `PresetAvatar` ganaría un campo de imagen (hoy tiene `emoji`).
- **Dos niveles de elección (decidido 2026-12-18):** el **invitado** elige entre **5** avatares (Estrella, Rayo, Brújula, Libro, Cohete). Con **cuenta** se amplía a los **8** (suma Corona, Música y Fuego) y, a futuro, "Tu foto" y "Tu avatar". Foto y avatar propio no tienen sentido para un invitado, que no tiene perfil guardado.
- En Acceder, el invitado ve solo los 5 y una línea que invita a crear una cuenta para tener más. "Tu foto" y "Tu avatar" aparecen en **Perfil**, con la etiqueta **Pronto**.
- Código: `PresetAvatar` necesitaría un indicador de cuáles están disponibles para invitados.

### Preguntas abiertas
- **Menores de edad (§2.2):** la foto libre es el riesgo principal. ¿Revisión previa, permiso de un adulto, o solo para cuentas registradas y mayores?
- **Almacenamiento:** Supabase Storage con límites de tamaño y formato.
- **Avatar propio:** ¿qué piezas (colores, formas, accesorios) y qué tan editable?
- **Fase del roadmap:** por definir.

---

## Preguntados Bíblico (duelo 1 contra 1)

**Estado:** idea anotada. **Anotada el:** 2026-12-18. **Corregida el mismo día:** la primera versión de esta nota lo describía como juego grupal, y no lo es.

### La idea
Un juego al estilo de Preguntados, con temática bíblica. Su base es el **duelo 1 contra 1 por turnos**:
- Cada turno se gira una **ruleta** que cae en una categoría (Antiguo Testamento, Nuevo Testamento, Personajes, Milagros, Parábolas, Lugares, Vida de la iglesia…).
- Quien juega responde una pregunta de opción múltiple. Si acierta, sigue; si falla, pasa el turno al rival.
- Acertar varias veces seguidas en una categoría da una **corona** (o "personaje") de esa categoría. Gana quien reúne todas primero.
- En el original las partidas son **asíncronas**: cada jugador juega su turno cuando puede, y la partida dura días.

### Diferencia con lo que ya existe
No es lo mismo que **Trivia Bíblica**. Trivia Bíblica es simultánea y grupal (todos responden a la vez, con proyector y hasta 100 jugadores). Este juego es de a dos y por turnos, así que son juegos distintos y no un modo del otro.

### Decisión tomada (2026-12-18)
**Será asíncrono,** como el original: cada jugador juega su turno cuando puede y la partida dura días. Consecuencias que se aceptan con esta decisión:
- **Requiere cuenta registrada.** Un invitado es solo local y no puede retomar una partida desde otro dispositivo. Esta idea depende de que la cuenta (Supabase) esté activa.
- **Hay que guardar cada partida en la base de datos** (jugadores, turno actual, coronas, preguntas ya usadas), con reglas de acceso (RLS) para que solo los dos jugadores la vean.
- **Hay que avisar al rival cuando es su turno:** una lista de "tus partidas" dentro de la plataforma y, más adelante, notificaciones.
- **Hay que resolver las partidas abandonadas:** un plazo máximo por turno, tras el cual se pierde el turno o se cierra la partida.
- **La respuesta se valida siempre en el servidor,** para que nadie vea la respuesta correcta antes de contestar.
- Queda descartada, por ahora, la versión sincrónica en una misma sala.

### ¿Es posible? Sí, pero pide más que reutilizar el motor
- **Lo que se reutiliza:** el motor `preguntas_respuestas` ya valida respuestas en servidor y puede servir como base de las preguntas.
- **Lo que no existe y habría que construir:**
  - **Partida por turnos entre dos jugadores,** con estado guardado entre turnos. Hoy el motor y las salas son sincrónicos y en memoria.
  - **Retar a alguien:** por código, enlace o QR, y quizás una lista de amigos.
  - **Partidas asíncronas:** requieren guardar la partida y avisar al rival cuando es su turno. Eso pide cuenta y base de datos; un invitado, que hoy es solo local, no podría retomar la partida desde otro dispositivo.
  - **Ruleta y coronas por categoría,** que no están en el motor.

### Lo que más trabajo da: el banco de preguntas
- Hacen falta **muchas preguntas** por categoría, con 1 respuesta correcta y 3 incorrectas creíbles. En un duelo repetido las preguntas se agotan rápido.
- **Revisión doctrinal y bíblica:** cada pregunta debería llevar su cita (libro, capítulo y versículo) y revisarse antes de publicarse. Encaja con el Admin Center de la fase 05.
- **Niveles de dificultad,** como en el Tutti Frutti, para que jueguen distintos rangos de edad.

### Preguntas abiertas
- ¿Cuánto dura el plazo por turno antes de perderlo (por ejemplo, 48 horas)?
- ¿Cómo se avisa del turno: solo dentro de la plataforma, o también por correo o notificación?
- ¿Solo contra una persona conocida, o también contra rivales al azar? Lo segundo exige emparejamiento y moderación, y hay menores de por medio (§2.2 de la especificación).
- ¿Qué versión de la Biblia se usa para las preguntas y las citas?
- ¿Quién escribe y revisa el banco de preguntas?
- **Fase del roadmap:** por definir. Probablemente después de la fase 05 (Admin Center).

### Referencias en el proyecto
- Juego relacionado pero distinto: `src/games/trivia/index.ts` (grupal y simultáneo).
- Motor y contrato: `docs/juegos/README.md`.

---

## Plataforma tipo Roblox (visión de arquitectura)

**Estado:** idea anotada, sin decidir. **Anotada el:** 2026-12-18.

### La idea
Que los jóvenes entren siempre a esta plataforma a ver y jugar todos los juegos, sin apps externas por juego, como en Roblox. Cada juego es un módulo que se carga al entrar; lo compartido (cuenta, perfil, avatar, salas, catálogo y rankings) vive en la plataforma.

### Equivalencias con Roblox
| Roblox | DelaGames |
|---|---|
| Cliente de Roblox | Esta web (o PWA instalada) |
| Motor de Roblox | Librería de juegos web compartida (por ejemplo Phaser para 2D o Three.js para 3D) |
| Servidores de Roblox | Capa de tiempo real propia, con salas por WebSocket |
| Cuentas, amigos, avatar | Lo que ya existe: cuenta, perfil y avatares |
| Cada juego | Un módulo que se descarga solo al entrar |

### Límites a tener presentes
- **Motor:** en el navegador el techo es más bajo que el de Roblox. Un 2D de carreras o un cooperativo sencillo son realistas; un 3D pesado no, sobre todo en celulares básicos.
- **Servidores:** los juegos de acción en vivo necesitan servidores de tiempo real con costo propio. Hoy el proyecto consulta el estado cada 0,5 s, lo cual sirve para turnos y preguntas pero no para carreras.
- **Contenido de terceros:** hoy los juegos los hace el equipo. Abrirlo a otros exigiría revisión de seguridad (ver `docs/juegos/04-seguridad-de-modulos.md`).
- **Peso:** hoy `GameLauncher.tsx` importa Mil Razones de forma estática, así que todas las páginas con tarjetas cargan el código del juego. Cada juego debería cargarse solo al lanzarse.
- **PWA y apps:** hoy no hay `manifest` ni service worker (fase 10). Una app nativa envuelta no mejora el rendimiento por sí sola; aporta tiendas y notificaciones push, útiles para avisar turnos de Preguntados.

### Pasos sugeridos (recomendación, no decisión)
1. Cargar cada juego solo cuando se lanza (importación diferida).
2. Ampliar el contrato `GameModule` con un tipo "tiempo real": lienzo de juego, canal en vivo y ciclo de vida (montar, pausar, redimensionar, salir).
3. Elegir una sola vez el motor web compartido para los juegos de acción.
4. Hacer un prototipo de carrera 2D con 2 a 4 jugadores y probarlo en celulares reales para medir latencia y costo.
5. Dejar lo nativo (tiendas) para después, solo si hace falta.

Cuando se decida, esta sección pasa a `ARCHITECTURE.md` y se quita de aquí.

