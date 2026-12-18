# Inventario de pantallas y modales de DelaGames

Documento para el equipo de diseño. Sale de leer el código (diciembre 2026), no de ver la app renderizada: describe estructura, flujos y textos, no el aspecto visual final.

Resumen: **12 rutas**, **4 modales/overlays** y **3 pantallas internas de juego**.

## Índice
1. [Elementos fijos en todas las páginas](#1-elementos-fijos-en-todas-las-páginas)
2. [Páginas (rutas)](#2-páginas-rutas)
3. [Componentes reutilizables](#3-componentes-reutilizables)
4. [Modales y overlays](#4-modales-y-overlays)
5. [Pantallas internas de Mil Razones](#5-pantallas-internas-de-mil-razones)
6. [Catálogo actual de juegos](#6-catálogo-actual-de-juegos)
7. [Decisiones pendientes de diseño](#7-decisiones-pendientes-de-diseño)

---

## 1. Elementos fijos en todas las páginas

- **Header pegajoso**
  - Logo Del.A, "DELAGAMES" y subtítulo "Youth Up · Del.A".
  - Navegación: Inicio, Categorías, Juegos, Feedback, Acerca de. En móvil se colapsa en un menú hamburguesa.
  - Controles: UserMenu (botón "Entrar", o avatar con apodo si hay sesión), enlace "Admin" y botón de tema claro/oscuro.
- **Footer:** "DELA San Miguel · DelaGames" y enlaces a Acerca y Feedback.
- **Contenedor:** ancho máximo de 1152px, con tema claro y oscuro.

---

## 2. Páginas (rutas)

| Ruta | Para qué sirve |
|---|---|
| `/` | Landing principal |
| `/juegos` | Catálogo con filtros |
| `/juegos/[slug]` | Ficha de un juego |
| `/categorias` | Grilla de temáticas |
| `/categorias/[category]` | Juegos de una categoría |
| `/acceder` | Entrar como invitado o con cuenta |
| `/perfil` | Perfil y privacidad |
| `/unirse` | Entrar a una sala con código |
| `/feedback` | Sugerencias y reportes |
| `/acerca` | Texto institucional |
| `/admin` | Panel de roles (solo vista) |
| `/404` | Página no encontrada |

`/explorar` redirige a `/categorias`. `/crear` redirige a la ficha del juego (si viene `?juego=`) o a `/juegos`.

### 2.1 `/` — Landing principal
- **Hero oscuro con portada del juego destacado** (el primero del catálogo, hoy Código Bíblico).
  - Etiqueta "Novedad · Plataforma Del.A en construcción" con 9 fichas "DELAGAMES" (una letra por ficha).
  - Título "Destacado: [nombre]", o "Elegí un juego y armá tu sala en segundos" si no hay juego.
  - Descripción corta y dos botones: **Iniciar juego** (abre el overlay de juego) y **Ver detalles** (abre el modal de detalle).
- **Fila "Recomendados para jugar":** etiqueta "Datos de prueba", enlace "Ver todos" y tarjetas de juego en scroll horizontal.
- **Fila "Ideales para pantalla grande y grupos":** juegos de 10 minutos o menos, o con proyección en celulares. Enlace "Catálogo".
- **Fila "Categorías":** las 6 primeras, en tarjetas de color con emoji, nombre y conteo ("Próximamente", "1 juego" o "N juegos").

### 2.2 `/juegos` — Catálogo
- **Encabezado:** etiqueta "Catálogo completo · Datos de prueba", título "Todos los juegos", una frase y botón "Ver categorías".
- **Buscador y filtros:**
  - Campo "Buscar juegos...".
  - 5 selectores: categoría, edad, dificultad, modalidad y duración. En móvil se abren en un panel con el botón "Ver resultados (N)"; en escritorio van en línea, con botón para limpiar.
  - Chips de filtros activos, cada uno con su "x".
- **Resultados:** "Mostrando N de M juegos" y grilla de tarjetas.
- **Estado vacío:** "No encontramos juegos con esos filtros" y botón "Ver todos los juegos".

### 2.3 `/juegos/[slug]` — Ficha del juego
- **Navegación:** enlaces "← Todos los juegos" y "Ver categorías".
- **Hero con portada:** etiqueta del estado de ánimo del juego, estado y versión, e insignia "Beta · Fase 01" si son datos de muestra. Título, descripción corta y botón "Iniciar juego".
- **Columna principal:** "Cómo se juega" con la descripción y una lista numerada de pasos.
- **Panel lateral "Detalles del juego":** duración, jugadores, dificultad y validación ("En servidor"). Después las modalidades con ✓, y las categorías (enlaces) y edades como etiquetas.

### 2.4 `/categorias` — Grilla de temáticas
- Etiqueta "Elegí una temática", título "Categorías" y botón "Ver todos los juegos".
- Tarjetas con degradado de color, emoji, conteo ("Pronto", "1 juego" o "N juegos"), nombre, descripción y flecha.
- Son 8 categorías: Conocimiento Bíblico 📖, Lógica y Estrategia 🔐, Rompehielos ⚡, Dinámicas Grupales 🎤, Palabras 🔤, Misterio e Investigación 🕵️, Trabajo en Equipo 🤝, Memoria 🧠.

### 2.5 `/categorias/[category]` — Detalle de categoría
- Enlace "← Volver a categorías" y encabezado con emoji, etiqueta "Categoría", nombre y descripción.
- **Con juegos:** "N juegos disponibles en esta categoría" y grilla de tarjetas.
- **Sin juegos:** mensaje "Todavía no hay juegos cargados en [nombre]", una explicación y dos botones: "Ver todos los juegos" y "Sugerir un juego".

### 2.6 `/acceder` — Entrar
- Etiqueta "Sin registro obligatorio para jugar", título "Entrá a DelaGames" y una frase.
- Dos pestañas: **Invitado** y **Cuenta**.
- **Pestaña Invitado:** campo "Tu apodo" (máximo 25 caracteres), grilla de avatares con emoji y nombre, y botón "Seguir como invitado". El error de validación sale en rojo.
- **Pestaña Cuenta:**
  - Aviso de configuración: si falta Supabase, una nota explica que Google y correo se activan al agregar las claves en `.env.local`.
  - Botón "Continuar con Google", separador "o con tu correo" y tres sub-modos: "Iniciar sesión", "Crear cuenta" y "Olvidé mi clave".
  - Campos: apodo (solo al registrarse), correo y contraseña. Mensajes de éxito o error.

### 2.7 `/perfil` — Perfil
- **Estados:** "Cargando perfil…", "Todavía no ingresaste" (con botón "Ir a Entrar") y el formulario completo con sesión.
- **Cabecera:** avatar grande, etiqueta ("Cuenta registrada" o "Sesión de invitado (local)"), apodo, correo (privado) y botón "Cerrar sesión" o "Salir de invitado".
- **Campos:** apodo, avatares, congregación, tema (Automático, Claro u Oscuro), país y provincia.
- **Privacidad por defecto (3 casillas):** mostrar mi congregación, participar en rankings (requiere cuenta) y animaciones reducidas.
- **Cierre:** botón "Guardar cambios", aviso de éxito o error y, para invitados, el enlace "¿Querés conservar historial? Crear cuenta →".

### 2.8 `/unirse` — Unirse a una sala
- Icono de QR, título "Unirse a una sala" y una frase.
- Formulario con "Código de sala" (6 caracteres; se rellena solo si el enlace trae `?code=`) y "Tu nombre o apodo". Botón "Entrar al juego".
- Al entrar se abre el **Modal C** (sala del jugador). Mientras carga se ve "Cargando sala…".

> **Decisión de diseño (dic. 2026):** esta pantalla es solo la **puerta técnica** del QR y de los enlaces (`/unirse?code=`). Recibe el código, busca a qué juego pertenece y abre ese juego en su paso de unirse. **Ya no pide apodo:** el apodo y el avatar vienen de la sesión (cuenta o invitado), así que queda solo el código y los estados "Buscando tu sala…" y error ("No encontramos esa sala"). Si la persona **no tiene sesión** (ni cuenta ni invitado), antes de abrir el juego pasa por la pantalla **"Antes de entrar"**: apodo y uno de los 5 avatares de invitado, con las salidas Iniciar sesión y Crear cuenta, y luego sigue a la sala con el código intacto. Hoy el código todavía pide el apodo en esta pantalla. Detalle en [docs/juegos/03](../juegos/03-pantalla-de-entrada-y-estetica.md).

### 2.9 `/feedback`
- Etiqueta "Tu opinión suma", título "Feedback y sugerencias" y una frase.
- Formulario: categoría, apodo, congregación (opcional y privada) y mensaje (mínimo 5, máximo 2000 caracteres). Lleva un campo oculto antispam. Botón "Enviar feedback".
- Un aviso de éxito o error aparece debajo.

### 2.10 `/acerca`
- Etiqueta "Identidad institucional Del.A", título "Acerca de DelaGames" y 3 párrafos de texto. Es la página más simple: solo texto.

### 2.11 `/admin`
- Título "Panel de administración" y un recuadro de estado con icono: autorizado, sin Supabase, sin roles o sin sesión. A veces trae el botón "Ir a iniciar sesión".
- **Módulos planificados:** tarjetas con candado, permiso requerido y fase del plan en que llegan. Se ven atenuadas si no hay acceso.
- **Matriz de roles:** tabla de "Rol" contra "Permisos concedidos".

### 2.12 `/404`
- "404", "Página no encontrada", una frase y botón "Volver al inicio".

---

## 3. Componentes reutilizables

- **Tarjeta de juego (`GameCard`):** portada, etiquetas de modalidad, estado ("Beta" o "Jugable"), jugadores y duración. Tiene un botón de detalles y otro de jugar.
- **Fila de tarjetas:** scroll horizontal en la home; grillas en el catálogo y en las categorías.
- **Botones:** dos tamaños, normal (44px de alto) y grande `btn-lg` (52px, para acciones principales). Variantes: `btn-gold`, `btn-mint`, `btn-ghost` y `btn-ghost-dark` (secundario para zonas oscuras fijas).
- **Fichas de letras:** las usa Mil Razones y la marca "DELAGAMES" de la home.
- **Tokens de color:** definidos en `src/app/globals.css`, con modo claro y oscuro. Hay variantes `--danger-text`, `--mint-text` y `--gold-text` para texto sobre fondo claro.

---

## 4. Modales y overlays

### Modal A — Detalle del juego (`GameDetailModal`)
Se abre desde "Ver detalles" en la home y desde las tarjetas. Es una **vista rápida**: la página completa del juego es la [ficha](#23-juegosslug--ficha-del-juego), a la que lleva el enlace "Ver ficha completa".
- **Portada** con el estado de ánimo del juego y el nombre en grande, botón ✕ y la insignia "Jugable" o "Beta".
- **Resumen:** estado, versión, descripción corta, 3 mini-datos (duración, jugadores, dificultad) y las categorías.
- **Acciones:** "Iniciar juego" (botón principal) y "Ver ficha completa".
- **No incluye** "Cómo se juega" ni todas las etiquetas: eso queda solo en la ficha, para no duplicar información. (Decisión de diseño, dic. 2026.)
- **Comportamiento:** en móvil sale como hoja desde abajo y en escritorio como ventana centrada. Se cierra con Escape o tocando fuera. Bloquea el scroll de la página y se monta sobre toda la app.
- **Salida:** "Iniciar juego" cierra este modal y abre el juego (si no hay sesión, pasa antes por "Antes de entrar").

### Modal B — Overlay de juego a pantalla completa (`GameOverlay`)
Fondo navy. Barra superior con "Modos", botón de pantalla completa y "Salir". Tiene 6 vistas:
1. **Menú "Elegí cómo querés jugar":** 3 opciones: Individual ("Jugá solo a tu ritmo o en modo práctica libre"), Crear sala ("Armá una partida para amigos, familia o proyector") y Unirse ("Ingresá con un código de 6 dígitos o QR").
2. **Modo individual:** opciones del juego y botón "Comenzar ahora" (o "Iniciando…"), más "Cambiar modo".
3. **Jugando solo:** monta el reproductor de Mil Razones en modo solo (ver sección 5).
4. **Crear sala en vivo:** selector de modalidad, campos de configuración del juego y "Reglas de la sala". Botón "Abrir sala" (o "Creando sala…").
5. **Unirse a sala:** "Código de sala" y "Tu nombre o apodo", con botón "Entrar a la sala". Los avisos de error van en rojo.
6. **Jugando en sala:** monta el reproductor de sala, como anfitrión o como jugador.

### Modal C — Sala del jugador en `/unirse`
Diálogo a pantalla completa en navy, con botón "Salir". Abre el reproductor de sala en rol jugador.

### Modal D — Confirmaciones en línea
No son diálogos reales. Los botones de vaciar sala y reiniciar se "arman" durante 3 segundos y piden un segundo toque para confirmar.

---

## 5. Pantallas internas de Mil Razones

### 5.1 Modo solo (`MilRazonesPlayer`)
1. **Ronda activa:** anillo de cuenta regresiva, fichas de letras con huecos punteados, una pista, el campo "Tu respuesta" (placeholder "Escribí acá") y el botón de enviar.
2. **Revelada:** fichas completadas en menta, resultado y puntaje. Avanza sola a la siguiente ronda.
3. **Finalizada:** "Resultados finales", "Puntaje total", "¡Gracias por jugar!" y confeti. Botones "Jugar de nuevo" y "Cambiar modo".
- **Pie:** "DELA San Miguel".

### 5.2 Sala en vivo (`MilRazonesRoomPlayer`)

**Anfitrión (pantalla grande o proyector)**
- **Espera:** código QR ("Escaneá para jugar"), código de sala en grande, URL, selector de red local, estado "Ingreso bloqueado", lista de jugadores ("Todavía no entró nadie…") y una "x" para quitar a cada uno.
- **Partida:** cuenta regresiva, lista "Ya respondieron" y botón "Mostrar respuesta".
- **Revelada:** respuestas por jugador, con "Sin responder" para quienes no contestaron.
- **Pausa:** aviso "Partida en pausa".
- **Resultados finales:** podio (los 5 primeros) y "Jugar de nuevo".
- **Controles:** "Iniciar juego", modo equipos, bloquear o desbloquear ingreso, pausar, vaciar y reiniciar.

**Jugador (celular)**
- **Espera:** "¡Ya estás adentro!".
- **Cuenta atrás:** "¡Preparate!".
- **Ronda activa:** campo para responder y, después, "Respuesta recibida. Esperá la revelación…".
- **Revelada:** su resultado, su posición y una cuenta regresiva a la siguiente ronda.
- **Final:** su posición ("2.º de N") y los 3 primeros.

**Estados de error (ambos roles)**
- **"La sala se cerró":** el anfitrión finalizó la sala o expiró por inactividad.
- **"Saliste de la sala":** te sacaron o vaciaron la sala.
- **"Reconectando…":** aviso cuando se corta la conexión.

---

## 6. Catálogo actual de juegos

| Juego | Estado |
|---|---|
| Mil Razones | Pruebas (el único jugable) |
| Código Bíblico | Borrador |
| Trivia Bíblica | Borrador |
| Verdadero o Falso | Borrador |

Código Bíblico, Trivia y Verdadero o Falso solo existen como ficha y portada. Al lanzarlos no hay juego detrás.

---

## 7. Decisiones pendientes de diseño

- **Mil Razones vive en una zona oscura fija,** aunque el sitio esté en modo claro. Hay que decidir si es intencional.
- **El menú del overlay** (Individual, Crear, Unirse) repite lo que hacen `/unirse` y los botones de la ficha. Son tres puertas al mismo flujo. **Decidido (diciembre 2026):** ese menú deja de ser un paso de la plataforma y pasa a ser la primera pantalla de cada juego, con su estética (ver [docs/juegos/03](../juegos/03-pantalla-de-entrada-y-estetica.md)). Este inventario sigue describiendo el código actual hasta que se implemente.
- **Los avisos "Datos de prueba" y "Beta · Fase 01"** son provisorios y habría que quitarlos para producción.
- **`/acerca` y `/admin`** son las páginas más pobres visualmente: la primera es solo texto y la segunda solo informa.
- **Aún no se verificó a ojo** el aspecto de los botones unificados ni del header más alto en celular.
