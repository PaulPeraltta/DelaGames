# Roadmap — DelaGames

> Roadmap por fases basado en §9.2 y §9.5 de [SPECIFICATION.md](./SPECIFICATION.md). Sin fechas comprometidas; cada hito requiere pruebas verificables.

| Fase / Versión | Estado | Alcance principal |
| --- | --- | --- |
| **01 Foundation** (`v0.1`) | Completada | Repositorio único, documentación técnica, estructura modular Next.js/TS/Tailwind, migración inicial SQL/RLS de Supabase, contrato `GameModule`, RBAC, estilo visual, portadas 2D y catálogo con datos de prueba marcados. |
| **02 Core Platform** (`v0.1 Alpha`) | Completada (lista para conectar `.env.local`) | Navegación Roblox-style, acceso opcional (invitado + Google/email con Supabase Auth y `/auth/callback`), middleware de sesión, **Mi perfil** con avatares prediseñados y privacidad por defecto, `/api/feedback` con antispam y catálogo conectado a Supabase con fallback local. |
| **03 Game Engine** (`v0.2 Alpha`) | Completada | Motor autoritativo agnóstico (`docs/juegos/02-motor-de-juego.md`, `runtime.ts`, `scoring.ts`), APIs idempotentes `/api/game-sessions/*` y primer juego 100% jugable en modo individual: **Mil Razones** (`completar_palabras`) con fichas, reloj circular, ronda doble ×2 y pruebas automatizadas. |
| **04 Multiplayer** (`v0.3 Beta`) | Completada | Salas en vivo con código de 6 dígitos, QR SVG, enlace `/unirse?code=`, lobby anfitrión/proyector, modo equipos (Dorado vs Menta), pausa/reanudación, expulsión/vaciar sala, bloqueo de ingreso, sincronización por snapshot y pruebas automatizadas. |
| **05 Admin Center** (`v0.4 Beta`) | Pendiente | Panel protegido por roles/RLS para gestionar juegos, categorías, preguntas, moderación básica y feedback. |
| **06 Game Library** (`v1.0 MVP`) | Pendiente | Lanzamiento público MVP con los 3 primeros juegos verificados: **Trivia Bíblica**, **Código Bíblico** y **Verdadero o Falso**. |
| **07 Community** (`v1.1`) | Pendiente | Contribuciones comunitarias avanzadas, flujo de moderación completo y filtros operativos para bancos privados. |
| **08 Gamification** (`v1.2–v1.3`) | Pendiente | Rankings generales normalizados, estadísticas de perfil, XP, niveles e insignias. |
| **09 Events** (`v1.4–v1.5`) | Pendiente | Nuevos motores (Bingo Humano, Detectives Bíblicos, Escape Room, Memotest, Búsqueda del tesoro) y eventos/torneos. |
| **10 Optimization** (`v2.0`) | Pendiente | Pruebas de carga hasta 100 participantes por sala, auditoría de seguridad, PWA completa y optimización de costos. |
