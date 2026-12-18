# DelaGames — Especificación maestra del proyecto

**Versión:** 1.0 de planificación  
**Fecha:** 15 de diciembre de 2026  
**Estado:** nueve etapas aprobadas; implementación pendiente  
**Identidad institucional:** Del.A  
**Idioma principal:** español

## 0. Cómo utilizar este documento

Este documento consolida las decisiones de planificación de DelaGames. Es la referencia funcional y técnica para desarrollar el sitio único, no una aplicación ya implementada. Los requisitos del producto completo se distinguen del MVP (primera versión pública). Las propuestas técnicas, cifras ilustrativas y cuestiones pendientes no deben interpretarse como verificaciones de capacidad, licencias o costos.

**Instrucciones para el desarrollo:** implementar por fases, mantener un único repositorio y un núcleo reutilizable, escribir pruebas, documentar cambios y no contratar servicios pagos sin autorización. No crear sitios independientes para cada juego. No inventar credenciales, contenido bíblico ni requisitos que contradigan este documento. Registrar las decisiones técnicas nuevas y las dependencias pendientes antes de activar funcionalidades en producción.

## 1. Identidad, propósito y alcance

DelaGames será una plataforma web gratuita, de identidad cristiana institucional Del.A, destinada al entretenimiento, aprendizaje e integración de niños, adolescentes, jóvenes, adultos y familias. Nace de las actividades de Del.A Youth Up Buenos Aires, pero estará disponible permanentemente para cualquier persona, incluso fuera de las reuniones.

- Nombre público: **DelaGames**.
- Acceso público, sin registro obligatorio para jugar o crear salas.
- Administración centralizada en la titular del proyecto y las personas que autorice.
- Cualquier congregante, familia o grupo externo podrá organizar su propia partida.
- Otras iglesias podrán utilizar la plataforma y, voluntariamente, indicar su congregación y enviar feedback. No se implementará gestión institucional independiente de otras iglesias.
- Juegos bíblicos y recreativos compatibles con valores cristianos; no se exige temática bíblica para todos los juegos.
- No habrá monetización, publicidad comercial, compras, suscripciones pagas ni apuestas.
- Ranking público opcional, con medidas de privacidad.
- Español como idioma predeterminado; arquitectura preparada para otros idiomas y versiones bíblicas autorizadas.
- Diseño adaptable a teléfonos, tablets y computadoras; prioridad móvil.

## 2. Usuarios, autenticación y permisos

### 2.1 Acceso y registro

Registro opcional mediante Google o correo electrónico y contraseña. Un invitado puede ingresar con un apodo, jugar, crear y administrar su propia sala, unirse mediante QR/código/enlace y enviar sugerencias. Una cuenta permite conservar historial, estadísticas, favoritos, experiencia, logros y participación voluntaria en rankings permanentes.

| Función | Invitado | Cuenta registrada |
|---|---|---|
| Jugar y crear salas | Sí | Sí |
| Participar individualmente o en equipos | Sí | Sí |
| Ranking de la partida | Sí | Sí |
| Feedback | Sí | Sí |
| Historial y estadísticas persistentes | No | Sí |
| Favoritos, XP, insignias y perfil | No | Sí |
| Ranking general permanente | No | Opcional |

### 2.2 Perfil (campos propuestos, pendientes de aprobación específica)

Apodo obligatorio; correo privado para cuentas; avatar opcional; iglesia opcional y privada por defecto; país y provincia/ciudad opcionales. No requerir nombre legal, teléfono, DNI ni domicilio. Minimizar datos y no exponer identidad de menores. Preferir avatares prediseñados; cualquier exposición pública de datos de menores deberá evaluarse antes del lanzamiento.

### 2.3 Roles

| Rol | Alcance |
|---|---|
| Superadministrador | Control total; autoriza y revoca roles especiales |
| Administrador autorizado | Gestión según permisos delegados |
| Editor de contenido | Crear y editar preguntas/desafíos, sin publicación salvo autorización |
| Diseñador | Imágenes, portadas y apariencia según permisos |
| Moderador | Revisar contribuciones, reportes y contenido |
| Evaluador | Probar borradores antes de publicar |
| Organizador oficial | Actividades institucionales, autorizado por la titular |
| Anfitrión | Cualquier usuario que crea y controla exclusivamente su sala |
| Jugador | Participa, envía sugerencias y propone contenido según reglas |

Crear una sala no implica ser administrador ni organizador oficial. Aplicar privilegio mínimo y autorización del lado servidor, no solamente ocultar botones. Permitir revocación de permisos. La misma persona puede jugar y actuar como anfitrión.

## 3. Identidad visual, experiencia y navegación

Diseño híbrido: interfaz general moderna, limpia e institucional Del.A; cada juego tiene ambientación propia (misterio para detectives, retro tecnológico para códigos, concurso para trivia, alegre para bingo). Modo claro/oscuro automático según sistema y selección manual persistente. Catálogo inspirado funcionalmente en portadas visuales de Poki, categorías/carruseles de Netflix y acceso rápido de Kahoot, sin copiar marcas ni recursos protegidos.

La elección del modo de juego (individual, crear sala o unirse con código) ocurre **dentro de cada juego**, en su pantalla de entrada y con su propia estética; "Iniciar juego" abre el juego directamente, sin un menú intermedio de la plataforma. El apodo y el avatar no se piden dentro del juego: vienen de la sesión, y quien llega sin sesión pasa antes por la pantalla "Antes de entrar" de la plataforma. Ver [docs/juegos/03](../juegos/03-pantalla-de-entrada-y-estetica.md).

### 3.1 Secciones

| Sección | Función |
|---|---|
| Inicio | Presentación, destacados y accesos rápidos |
| Explorar juegos | Catálogo, búsqueda y filtros |
| Crear partida | Elegir juego y configurar sala |
| Unirse a partida | Introducir código o seguir enlace/QR |
| Ranking | Clasificaciones públicas habilitadas |
| Novedades | Juegos nuevos y actualizaciones |
| Mis favoritos | Juegos guardados de la cuenta |
| Mi perfil | Historial, estadísticas, preferencias y privacidad |
| Feedback | Sugerencias y reportes |
| Acerca de nosotros | Identidad y propósito de Del.A |
| Administración | Acceso exclusivo autorizado |

Usar navegación sencilla, tarjetas con portadas y estados claros de carga, error, vacío y desconexión. Accesibilidad: contraste suficiente, ajuste de texto, teclado, foco visible, reducción de animaciones, volumen configurable, alternativas a señales por color o sonido. Logo, paleta, tipografía y recursos gráficos definitivos aún no definidos.

## 4. Motor de salas y multijugador

### 4.1 Modalidades

El núcleo debe admitir ocho modalidades; cada juego declara únicamente las compatibles: individual, multijugador competitivo, equipos con un dispositivo, equipos multidispositivo, cooperativo, proyección con respuestas desde celulares, presencial interactivo con desafíos físicos y práctica libre sin afectar ranking.

### 4.2 Acceso y visibilidad

Ingreso por código (por ejemplo seis dígitos), QR o enlace compartible. Salas privadas por defecto (no listadas), públicas (listadas) y protegidas con contraseña adicional. Código/QR no equivale a identidad ni autorización administrativa. Limitar intentos de ingreso, evitar colisiones de códigos y permitir expiración. No mostrar datos privados de participantes.

### 4.3 Controles del anfitrión

Configurar máximo de jugadores, modalidad, equipos manuales/automáticos, dificultad, rondas, tiempos, pistas y penalizaciones compatibles. Iniciar, pausar, reanudar, finalizar, reiniciar, bloquear ingreso, expulsar participantes, proyectar resultados y transferir el control (esta última función es secundaria en MVP).

### 4.4 Lobby y sincronización

Mostrar nombre del juego/anfitrión, código y QR, participantes, equipos, instrucciones, estado listo, cuenta regresiva y música opcional. Sincronizar conexión, equipos, cronómetro, progreso, puntajes y clasificación provisional/final. Reconexión automática y recuperación de estado al perder internet.

Objetivo inicial: hasta **100 participantes simultáneos por sala**, sujeto a pruebas de carga y cuotas de infraestructura; no es una capacidad comprobada. Debe funcionar también para reuniones familiares y grupos pequeños. Escalar a 100–300 o más solo tras validación.

### 4.5 Contrato técnico recomendado del motor

Separar estado persistente y eventos efímeros; servidor autoritativo para fases, tiempos, validación de respuestas y puntajes. Modelar estados: espera → cuenta regresiva → partida → pausa/reanudación → finalización/cancelación. Usar identificadores de ronda y envío, operaciones idempotentes, control de concurrencia y snapshots para reconexión. No enviar respuestas correctas al cliente antes de que corresponda revelarlas. Versionar configuración y contenido de partidas activas para que actualizaciones no las alteren. Mantener identidad de invitado mediante sesión temporal segura. El protocolo exacto se definirá en implementación.

## 5. Panel de administración y contenidos

El panel debe permitir gestionar contenidos sin editar código ni republicar la web para cada cambio editorial. Una mecánica nueva puede requerir desarrollo; una variante de una mecánica existente debe poder crearse mediante plantillas.

### 5.1 Dashboard

Usuarios registrados/activos, salas activas, partidas realizadas, juegos publicados y populares, congregaciones identificadas voluntariamente, feedback, reportes y estadísticas diarias/semanales/mensuales. Minimizar datos identificatorios en analítica.

### 5.2 Gestión editorial

Agregar juegos compatibles; editar títulos, descripciones, instrucciones, preguntas, respuestas, desafíos, pistas, niveles, portadas y categorías; vista previa, borradores, duplicación, publicación, despublicación, destacados y mantenimiento. Historial de versiones y auditoría. Un cambio editorial no requiere desplegar código si utiliza una mecánica ya instalada.

### 5.3 Constructor sin código — catálogo de motores previstos

| Motor | Aplicaciones |
|---|---|
| Preguntas y respuestas | Trivia bíblica y cultura general |
| Verdadero/falso | Conocimiento bíblico |
| Descifrar códigos | Código Bíblico |
| Completar palabras | Versículos y personajes |
| Ordenar elementos | Cronología y versículos |
| Encontrar parejas | Personajes y acontecimientos |
| Acertijos | Detectives Bíblicos |
| Secuencia de desafíos | Escape Room |
| Bingo | Humano y bíblico |
| Búsqueda del tesoro | Pistas y QR |
| Desafíos fotográficos | Integración presencial |
| Memoria visual | Cartas e imágenes |
| Encuestas/votaciones | Dinámicas grupales |
| Ruleta | Selección aleatoria |
| Ahorcado | Vocabulario |
| Sopa de letras | Vocabulario temático |

Implementar progresivamente; no todos los motores son requisitos de v1.0.

### 5.4 Administración general

Gestionar roles y permisos, usuarios suspendidos, moderación de apodos, cierre de salas, auditoría, copias de seguridad, versiones, doble factor administrativo y modo mantenimiento. Configurar logo, colores, banners, destacados, anuncios, categorías visibles, información institucional, redes, bienvenida, eventos, sonidos y avisos.

### 5.5 Feedback

Categorías: sugerencia, nuevo juego, error técnico, error bíblico, contenido inapropiado y agradecimiento. Estados: pendiente, en revisión, resuelto y descartado. Permitir envío a invitados y registrados; aplicar protección antispam.

### 5.6 Importaciones y exportaciones

Excel/XLSX y CSV para bancos de preguntas; JSON para configuraciones; Markdown para contenido estructurado; PNG/JPG/WebP para imágenes; MP3 para audio; PDF para exportar tarjetas, instrucciones y materiales imprimibles. Validar formatos, tamaños, derechos de uso y contenido; mostrar errores antes de confirmar importación. Importación masiva es secundaria en MVP.

### 5.7 Contribuciones comunitarias y moderación

Jugadores y administradores pueden proponer preguntas, respuestas, acertijos y desafíos en juegos compatibles. Formulario: pregunta, opciones según modalidad, respuesta correcta, fuente/referencia obligatoria para preguntas bíblicas, explicación opcional, dificultad, categoría e imagen opcional.

Tres niveles: validación automática de campos, duplicados, spam y formato; filtro contextual inteligente de contenido sensible; revisión humana para publicación pública. La IA puede señalar problemas, nunca autorizar automáticamente publicación pública. Aplicar también a contenido aportado por administradores, con autorización editorial explícita y trazabilidad.

Revisar lenguaje ofensivo, contenido sexual inapropiado para menores, violencia explícita, discriminación/odio, controversias políticas, ataques contra iglesias, interpretaciones doctrinales controvertidas, referencias erróneas, datos de terceros, respuestas ambiguas, publicidad y enlaces maliciosos. Considerar contexto: un relato bíblico con violencia no es necesariamente inapropiado. No presentar interpretaciones controvertidas como hechos universales.

Flujo: borrador → pendiente → observada (si corresponde) → en revisión → requiere corrección / aprobada / rechazada → publicada → archivada. Registrar autor, versión, revisor, decisión y fecha. Usuarios registrados podrán consultar estado y recibir notificación.

| Banco | Uso |
|---|---|
| Oficial DelaGames | Contenido creado y aprobado por administración |
| Comunidad | Aportes aprobados por revisión humana |
| Personal | Preguntas privadas personalizadas |
| Temporal | Eventos y reuniones especiales |

**Regla aprobada:** las preguntas personalizadas para partidas privadas pasan filtros automáticos, sin revisión humana previa obligatoria. No se publican en el catálogo ni cuentan para rankings clasificatorios. Si el filtro detecta riesgo o no está disponible, no habilitar automáticamente contenido no validado; definir rechazo, corrección o revisión según el caso. Las aportaciones públicas siempre requieren aprobación humana.

## 6. Catálogo y configuración de juegos

Categorías: conocimiento bíblico, memoria, lógica/estrategia, misterio/investigación, rompehielos, trabajo en equipo, movimiento, creatividad (dibujo/mímica/fotografía), música, cultura general, palabras, clásicos (ta-te-ti/cuatro en línea), dinámicas grupales y eventos especiales.

Filtros por edad (niños, adolescentes, jóvenes, adultos, familiar), dificultad (fácil, intermedia, difícil, experta), duración (menos de 5, hasta 15, hasta 30, más de 30 minutos; límites exactos ajustables), participantes, modalidad, temática, materiales y conexión. Como referencia institucional, Teens 13–17 y Youth 18–31; no imponer estas edades a todos los usuarios.

Ficha de juego: portada, descripción, instrucciones, edad recomendada, duración, mínimo/máximo de jugadores, modalidades, dificultad, materiales, valoraciones y botones de jugar/crear sala.

Configuración compatible por juego: banco, temática, rondas, dificultad, duración, puntuación, pistas, preguntas personalizadas, música/efectos y orden aleatorio. No ofrecer configuraciones incompatibles con la mecánica.

## 7. Puntajes, rankings y recompensas

### 7.1 Puntuación común

Cada juego define sus reglas: aciertos, velocidad, rachas, misiones, pistas, penalizaciones opcionales, objetivos cooperativos, finalización y desafíos especiales. El anfitrión puede ajustar parámetros en partidas recreativas cuando sean compatibles. Puntajes calculados/validados por servidor.

### 7.2 Clasificaciones

En vivo, final, por juego, general, semanal, mensual, histórico, por equipos, por evento y por congregación opcional. Ranking público voluntario, con apodo y sin datos personales. No exponer información de congregación sin consentimiento específico. Definir normalización entre juegos, desempates, zona horaria y períodos antes de implementar ranking global.

| Regla | Clasificatoria | Recreativa |
|---|---|---|
| Puntos y ranking de partida | Sí | Sí |
| Ranking general | Sí | No |
| XP | Sí | Limitada |
| Bancos oficiales/comunitarios aprobados | Sí | Sí |
| Preguntas privadas | No | Sí |
| Reglas modificables | Limitadas | Sí |

En partidas clasificatorias usar reglas y contenido versionados y comparables. Evitar ventajas por conocer preguntas propias; determinar reglas de elegibilidad antes del lanzamiento de rankings.

### 7.3 Experiencia y niveles

Separar puntos de partida de XP acumulada. XP por jugar, completar actividades, superar desafíos y contribuciones aprobadas. Valores ilustrativos (no definitivos): niveles 1–10 a 0, 100, 250, 500, 1.000, 2.000, 3.500, 5.000, 7.500 y 10.000 XP. Limitar explotación por repetición de actividades fáciles.

### 7.4 Insignias y recompensas

Ejemplos: Primer desafío (primera partida), Explorador (10 juegos), Detective bíblico (10 expedientes), Mente brillante (20 aciertos consecutivos), Descifrador, Memoria extraordinaria, Trabajo en equipo (10 partidas cooperativas), Sin pistas, Maestro del código, Colaborador (aporte aprobado), Creador de comunidad (10 salas), Veterano (100 partidas), Primera victoria e Imparable (5 victorias seguidas). Administración podrá configurar reglas e imágenes. Recompensas exclusivamente digitales: avatares, marcos, insignias, títulos, certificados y trofeos virtuales. No ventajas pagas ni recompensas aleatorias pagas.

### 7.5 Estadísticas y eventos

Perfil: partidas jugadas/ganadas, aciertos, tiempo promedio, favoritos, récords, XP/nivel, insignias, salas organizadas, aportes aprobados e historial. Eventos con fecha de inicio/fin, reglas y rankings independientes: Semana Bíblica, Youth Up Challenge, Copa DelaGames, desafío familiar, Escape Room especial y reto del mes.

### 7.6 Antitrampas

Validar respuestas y puntuación en servidor, evitar manipulación desde navegador y envíos repetidos, detectar anomalías, registrar actividad sospechosa, permitir revisión/anulación de resultados y limitar XP repetitiva. No sancionar automáticamente por una anomalía sin criterios adecuados. Los logros representan desempeño en el juego, nunca madurez espiritual.

## 8. Arquitectura técnica, seguridad y operación

### 8.1 Stack aprobado como propuesta técnica

| Componente | Tecnología |
|---|---|
| Web | Next.js + React + TypeScript |
| Estilos | Tailwind CSS |
| Datos | Supabase / PostgreSQL |
| Autenticación | Supabase Auth (Google y email/contraseña) |
| Tiempo real | Supabase Realtime |
| Archivos | Supabase Storage |
| Versionado | GitHub (repositorio único) |
| Publicación | Vercel |
| Instalación web | PWA |
| IA | Proveedor configurable, auxiliar y desactivable |

Verificar versiones compatibles, condiciones, cuotas, límites de conexiones, almacenamiento, correo y costos antes de adoptar planes. No se han verificado en esta planificación. Separar desarrollo, pruebas y producción (datos, secretos y permisos aislados). Dominio inicial Vercel; dominio propio o institucional opcional. Ejemplos no verificados: `delagames.vercel.app`, `delagames.com`.

### 8.2 Arquitectura modular

Separar shell de plataforma (inicio, catálogo, perfiles, rankings), motor de juegos, motor multijugador (salas/equipos/reloj/puntajes/reconexión), módulos de juegos, servicios compartidos (auth, moderación, logros, notificaciones, estadísticas) y administración. El motor no debe depender de un juego particular. Integrar nuevos juegos mediante contrato común y registro de módulos, sin reconstruir el núcleo. Las nuevas mecánicas sí pueden requerir código y despliegue.

### 8.3 PWA y notificaciones

Instalable desde navegador, ícono y apertura independiente, actualizaciones web, juegos individuales offline cuando sean compatibles. No asumir multijugador offline. Notificaciones internas, push cuando exista soporte y permiso, correo relevante; avisos promocionales/de actividad opcionales. Evitar cachear respuestas, secretos o datos privados indebidamente. PWA es secundaria en MVP.

### 8.4 Modelo conceptual de datos

No es todavía un esquema SQL definitivo. Usar IDs, relaciones, restricciones, timestamps, versionado y políticas RLS; separar datos públicos de privados.

| Entidad | Información y relaciones principales |
|---|---|
| Usuarios/perfiles | Cuenta auth, apodo, preferencias y privacidad |
| Roles/permisos | Asignaciones de usuario y alcance |
| Congregaciones | Identificación voluntaria, no espacio multi-tenant |
| Juegos/categorías | Metadatos, estado, motor, versión y etiquetas |
| Preguntas/bancos | Contenido, respuesta, fuente, dificultad, propietario y visibilidad |
| Contribuciones/moderación | Autor, propuesta/versiones, estados y revisión |
| Salas | Anfitrión, juego, reglas, acceso, estado y expiración |
| Participantes/equipos | Sala, sesión invitada o cuenta, rol y equipo |
| Partidas/rondas | Sala, configuración congelada, tiempos y resultados |
| Respuestas | Participante, ronda, envío idempotente y evaluación |
| Rankings | Resultados elegibles, período y alcance |
| Experiencia | Eventos XP y saldo derivado |
| Insignias | Definiciones y adjudicaciones |
| Eventos | Fechas, reglas y partidas asociadas |
| Favoritos | Usuario y juego |
| Feedback | Categoría, mensaje, estado y resolución |
| Notificaciones | Destinatario, tipo, lectura y preferencias |
| Auditoría | Actor, acción, objeto y fecha |

Diseñar migraciones reproducibles, índices por consultas reales, integridad referencial y retención de datos temporales. Definir esquema y políticas de acceso en documentación técnica antes de producción.

### 8.5 IA auxiliar

Moderación, detección de duplicados, generación de preguntas y pistas, clasificación, revisión de ambigüedades y posibles inconsistencias bíblicas. Sin publicación automática ni autoridad doctrinal. Activación/desactivación administrativa, cuotas y límites de costo. No enviar datos privados innecesarios al proveedor. Mantener validación básica sin IA y política segura para casos que no puedan validarse.

### 8.6 Seguridad y privacidad

HTTPS, autenticación segura, MFA administrativo, roles, RLS, validación del servidor, rate limiting, filtros de contenido, copias de seguridad, auditoría, eliminación de cuenta, minimización y privacidad por defecto. Secretos exclusivamente en servidor; nunca exponer claves privilegiadas al cliente. Políticas de archivos privados y URLs temporales cuando corresponda; límites de tipo/tamaño y acceso. Controlar sesión de anfitrión e invitado. Evitar chat público y mensajería privada en alcance inicial.

Antes de habilitar funciones para menores o fotos, definir consentimiento, visibilidad, moderación, retención y eliminación. No usar datos identificatorios de menores en rankings públicos. Preparar términos de uso, privacidad, cookies si corresponde, convivencia, moderación, participación de menores, contribuciones y propiedad intelectual. Verificar normativa aplicable y licencias de traducciones bíblicas (incluida RVR1960 si se utiliza), imágenes, música, letras y otros recursos antes de publicar. No se ha efectuado verificación jurídica o de licencias en esta planificación.

### 8.7 Costos y operación

Priorizar planes gratuitos/de bajo costo. Monitorear almacenamiento, base de datos, conexiones, IA, consumo y alertas; comprimir imágenes, caducar salas inactivas, limitar archivos, limpiar datos temporales y poder desactivar servicios opcionales. Ninguna contratación paga automática. Definir umbrales, responsables de incidentes y restauración de respaldos. No asumir que el plan gratuito soportará indefinidamente el alcance.

## 9. Plan de implementación aprobado

### 9.1 Principios

Arquitectura modular/escalable, código reutilizable/documentado, mobile first, seguridad desde el inicio, administración sin programación para contenidos, facilidad de uso, identidad Del.A, gratuidad y ausencia de publicidad. Priorizar entregas comprobables.

### 9.2 Fases

| Fase | Objetivo |
|---|---|
| 01 Foundation | Repositorio, infraestructura y estructura |
| 02 Core Platform | Navegación, usuarios y catálogo |
| 03 Game Engine | Contrato común y primera mecánica |
| 04 Multiplayer | Salas, equipos y sincronización |
| 05 Admin Center | Panel y contenido/moderación |
| 06 Game Library | Juegos iniciales y ampliación |
| 07 Community | Aportes avanzados y moderación |
| 08 Gamification | Ranking, XP y recompensas |
| 09 Events | Torneos y eventos |
| 10 Optimization | Seguridad, capacidad y rendimiento |

La seguridad, pruebas y control de costos se aplican desde la primera fase, no se postergan a la fase 10.

### 9.3 MVP: primera versión pública

| Área | Obligatorio | Secundario / posterior |
|---|---|---|
| Plataforma | Inicio, identidad, catálogo, búsqueda/categorías, claro/oscuro, responsive, invitado, Google y email, perfil básico, feedback | Favoritos, PWA |
| Multijugador | Crear sala, código/QR/enlace, lobby, anfitrión, conexiones en vivo, reloj, puntaje, ranking final, equipos, reconexión, proyección | Salas públicas, transferencia de anfitrión |
| Administración | Acceso seguro, usuarios, juegos, categorías, preguntas, publicar/despublicar, moderación básica de contribuciones, feedback | Importación masiva, estadísticas avanzadas, personalización completa |
| Seguridad | Autorización, RLS, validación servidor, privacidad, filtros, protección de cuentas administrativas | Optimización adicional según pruebas |

La etapa 05 aprobó contribuciones y personalización privada; para el MVP, la moderación básica debe existir si se habilitan aportes. Los flujos avanzados de contribución quedan para v1.1. No activar preguntas privadas sin filtro operativo. Ranking global/XP/insignias no son requisitos de v1.0.

### 9.4 Juegos iniciales y orden previsto

1. **Trivia Bíblica** — preguntas, respuestas, cronómetro y multijugador.
2. **Código Bíblico** — descifrado con teclado numérico, respuestas escritas, pistas y niveles.
3. **Verdadero o Falso** — dinámica rápida y proyección.
4. Bingo Humano — actividades presenciales.
5. Detectives Bíblicos — pistas, investigación y equipos.
6. Escape Room — secuencias y cooperación.
7. Memotest — memoria visual.
8. Búsqueda del tesoro — QR y movimiento.

Primera versión pública: los tres primeros juegos. Especificaciones particulares, bancos de preguntas, reglas exactas, diseño y pruebas de cada juego se elaborarán por separado. Los demás juegos y motores se incorporarán progresivamente. No confundir prototipos HTML previos con módulos ya integrados y verificados.

### 9.5 Roadmap orientativo (sin fechas comprometidas)

| Versión | Alcance |
|---|---|
| v0.1 Alpha | Base, autenticación y catálogo |
| v0.2 Alpha | Motor y primera trivia |
| v0.3 Beta | Salas y equipos |
| v0.4 Beta | Administración y moderación |
| v1.0 | Lanzamiento público MVP |
| v1.1 | Contribuciones avanzadas |
| v1.2 | Rankings generales y estadísticas |
| v1.3 | XP, niveles e insignias |
| v1.4 | Nuevos motores |
| v1.5 | Eventos y torneos |
| v2.0 | Ampliación y optimización |

### 9.6 Repositorio propuesto

```text
DelaGames/
├── src/
│   ├── app/
│   ├── components/
│   ├── games/
│   │   ├── trivia/
│   │   ├── codigo-biblico/
│   │   ├── verdadero-falso/
│   │   ├── detectives/
│   │   └── escape-room/
│   ├── game-engine/
│   ├── multiplayer/
│   ├── admin/
│   ├── auth/
│   ├── services/
│   ├── hooks/
│   ├── types/
│   └── utils/
├── public/
│   ├── branding/
│   ├── images/
│   ├── audio/
│   ├── icons/
│   └── games/
├── supabase/
│   ├── migrations/
│   ├── functions/
│   └── seed/
├── tests/
├── docs/
├── README.md
├── SPECIFICATION.md
├── ARCHITECTURE.md
├── (docs/juegos/ — desarrollo de juegos)
├── SECURITY.md
├── ROADMAP.md
├── CHANGELOG.md
└── .env.example
```

Estructura orientativa; ajustar a convenciones de las tecnologías elegidas sin perder separación de responsabilidades. Guardar este documento como `SPECIFICATION.md` o en `docs/`. No incluir credenciales reales en Git.

### 9.7 Estándar de integración de un juego

Cada módulo declara ID único, nombre, slug, descripción, portada, categorías, edad, dificultad, modalidades, mínimo/máximo de participantes, duración, esquema de configuración, reglas de puntuación, versión, estado (borrador/pruebas/publicado/mantenimiento), instrucciones, recursos imprimibles/audiovisuales y requisitos de moderación. Además, documentar eventos de juego, transición de estados, validación de respuestas, resultado, compatibilidad de proyección y reconexión. El contrato exacto de tipos y API se establece en `docs/juegos/01-contrato-game-module.md` antes de crear módulos independientes.

### 9.8 Criterios de aceptación y pruebas

| Escenario | Resultado esperado |
|---|---|
| Android, iPhone, PC | Interfaz y funciones compatibles |
| Invitado | Juega y crea sala sin registro |
| Google/email | Registro, inicio y recuperación seguros |
| QR/código/enlace | Entrada a sala correcta |
| Lobby y equipos | Estado coherente en dispositivos |
| Multijugador y reloj | Sincronización consistente |
| Desconexión | Recuperación de sesión y estado sin duplicar puntos |
| Puntajes | Validación servidor, manipulación rechazada |
| Administración | Usuario no autorizado no accede ni ejecuta acciones |
| Moderación | Contenido inapropiado bloqueado o derivado; público no se publica sin aprobación |
| Privacidad | Datos personales y archivos protegidos |
| Capacidad | Prueba de carga hasta objetivo de 100 participantes; documentar límite real |
| Actualizaciones | Partida activa mantiene versión/configuración |
| Eliminación de cuenta | Flujo correcto según retención definida |
| Accesibilidad | Navegación, contraste, reducción de movimiento y controles utilizables |
| Costos | Límites y alertas comprobados antes de escalar |

Complementar pruebas unitarias, integración, end-to-end, permisos/RLS y carga. Documentar resultados y defectos; no declarar completada una funcionalidad sin evidencia. Si no se alcanza el objetivo de capacidad, limitar salas al máximo validado y registrar el bloqueo antes de lanzamiento.

### 9.9 Fuera de alcance inicial

Chat público, mensajes privados, aplicaciones nativas Android/iOS, red social, videollamadas, marketplace, publicidad comercial, suscripciones, compras internas y gestión institucional de otras iglesias. No monetización. PWA en lugar de aplicaciones nativas. No incorporar estas funciones por iniciativa del desarrollador sin nueva decisión expresa.

## 10. Pendientes y decisiones de implementación

Las nueve etapas han sido aprobadas. Los siguientes puntos no bloquean el inicio de la infraestructura, pero deben resolverse antes de habilitar las funciones correspondientes:

| Pendiente | Momento de resolución |
|---|---|
| Campos definitivos del perfil y reglas para menores | Antes de registro público |
| Logo, paleta, tipografía y recursos institucionales | Antes de cerrar diseño visual |
| Titularidad y permisos de cuentas técnicas, dominio | Antes de despliegue |
| Cuotas, costos, versiones y licencias de proveedores | Antes de contratar o configurar producción |
| Traducciones bíblicas autorizadas y derechos audiovisuales | Antes de publicar contenido |
| Términos, privacidad, retención, consentimiento y fotografías | Antes de activar tratamiento correspondiente |
| Contrato del motor, esquema SQL/RLS y protocolo realtime | Durante Foundation/Game Engine |
| Límites de salas y capacidad total concurrente | Tras pruebas de carga |
| Reglas concretas de moderación, fallos del filtro y proveedor IA | Antes de habilitar aportes |
| Reglas de XP, desempates y normalización de ranking | Antes de gamificación pública |
| Especificaciones y contenidos de cada juego | Antes de implementar cada módulo |
| Valoraciones, reglas de publicación y notificaciones | Antes de habilitar cada función |

Las recomendaciones técnicas adicionales de este documento (idempotencia, snapshots, estados, controles de sesión y pruebas específicas) desarrollan los requisitos aprobados; no constituyen decisiones de producto independientes ya validadas. No se ha escrito ni probado código de la nueva plataforma ni verificado disponibilidad de dominio o capacidad real.

## 11. Primer paso de desarrollo

Iniciar Foundation: repositorio único, documentación, estructura modular, entornos separados, configuración segura de Next.js/TypeScript/Tailwind y Supabase, diseño del contrato de módulos y modelo de autorización. Preparar catálogo con datos de prueba claramente identificados, sin simular multijugador real ni publicar contenido sin validar. Luego construir la plataforma base y el primer motor siguiendo el roadmap. Cada juego tendrá su propia especificación subordinada a esta especificación maestra.

**Fin de la especificación maestra — DelaGames.**
