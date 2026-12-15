-- =============================================================================
-- DelaGames — Seed exclusivo de DESARROLLO (NO ejecutar en producción)
-- Todos los registros llevan is_sample_data = true y estado = 'borrador'.
-- =============================================================================

insert into public.games (
  id, slug, name, short_description, description, engine, status, version,
  categories, age_groups, modalities, difficulty, min_players, max_players,
  estimated_minutes, is_featured, is_sample_data
) values
(
  'trivia-biblica',
  'trivia',
  'Trivia Bíblica',
  'Preguntas rápidas con cronómetro y proyección en pantalla grande.',
  '[DATO DE PRUEBA] Módulo MVP de preguntas y respuestas con cronómetro sincronizado, puntaje por velocidad y modo proyección para reuniones.',
  'preguntas_respuestas',
  'borrador',
  '0.1.0',
  array['conocimiento_biblico', 'dinamicas_grupales'],
  array['adolescentes', 'jovenes', 'adultos', 'familiar'],
  array['individual', 'multijugador_competitivo', 'equipos_multidispositivo', 'proyeccion_celulares', 'practica_libre'],
  'intermedia',
  1,
  100,
  10,
  true,
  true
),
(
  'codigo-biblico',
  'codigo-biblico',
  'Código Bíblico',
  'Descifrá pistas, palabras y códigos numéricos contra reloj.',
  '[DATO DE PRUEBA] Módulo MVP de descifrado con teclado numérico, respuestas escritas, pistas progresivas y niveles de dificultad.',
  'descifrar_codigos',
  'borrador',
  '0.1.0',
  array['logica_estrategia', 'palabras', 'conocimiento_biblico'],
  array['adolescentes', 'jovenes', 'adultos', 'familiar'],
  array['individual', 'multijugador_competitivo', 'cooperativo', 'proyeccion_celulares', 'practica_libre'],
  'intermedia',
  1,
  100,
  15,
  true,
  true
),
(
  'verdadero-o-falso',
  'verdadero-falso',
  'Verdadero o Falso',
  'Dinámica ágil de afirmaciones rápidas ideal para grupos y proyector.',
  '[DATO DE PRUEBA] Módulo MVP de respuesta instantánea para romper el hielo y repasar relatos y principios bíblicos.',
  'verdadero_falso',
  'borrador',
  '0.1.0',
  array['conocimiento_biblico', 'rompehielos'],
  array['ninos', 'adolescentes', 'jovenes', 'adultos', 'familiar'],
  array['individual', 'multijugador_competitivo', 'equipos_un_dispositivo', 'proyeccion_celulares', 'practica_libre'],
  'facil',
  1,
  100,
  5,
  true,
  true
)
on conflict (id) do nothing;
