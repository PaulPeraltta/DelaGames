export type GameCategory =
  | 'conocimiento_biblico'
  | 'memoria'
  | 'logica_estrategia'
  | 'misterio_investigacion'
  | 'rompehielos'
  | 'trabajo_en_equipo'
  | 'movimiento'
  | 'creatividad'
  | 'musica'
  | 'cultura_general'
  | 'palabras'
  | 'clasicos'
  | 'dinamicas_grupales'
  | 'eventos_especiales';

export type AgeGroup = 'ninos' | 'adolescentes' | 'jovenes' | 'adultos' | 'familiar';

export type Difficulty = 'facil' | 'intermedia' | 'dificil' | 'experta';

export type DurationBucket = 'lt5' | 'lte15' | 'lte30' | 'gt30';

export type GameModality =
  | 'individual'
  | 'multijugador_competitivo'
  | 'equipos_un_dispositivo'
  | 'equipos_multidispositivo'
  | 'cooperativo'
  | 'proyeccion_celulares'
  | 'presencial_interactivo'
  | 'practica_libre';

export type GameEngineType =
  | 'preguntas_respuestas'
  | 'verdadero_falso'
  | 'descifrar_codigos'
  | 'completar_palabras'
  | 'ordenar_elementos'
  | 'encontrar_parejas'
  | 'acertijos'
  | 'secuencia_desafios'
  | 'bingo'
  | 'busqueda_tesoro'
  | 'desafios_fotograficos'
  | 'memoria_visual'
  | 'encuestas_votaciones'
  | 'ruleta'
  | 'ahorcado'
  | 'sopa_de_letras';

export type GameStatus = 'borrador' | 'pruebas' | 'publicado' | 'mantenimiento';

export const CATEGORY_LABELS: Record<GameCategory, string> = {
  conocimiento_biblico: 'Conocimiento bíblico',
  memoria: 'Memoria',
  logica_estrategia: 'Lógica y estrategia',
  misterio_investigacion: 'Misterio e investigación',
  rompehielos: 'Rompehielos',
  trabajo_en_equipo: 'Trabajo en equipo',
  movimiento: 'Movimiento',
  creatividad: 'Creatividad',
  musica: 'Música',
  cultura_general: 'Cultura general',
  palabras: 'Palabras',
  clasicos: 'Clásicos',
  dinamicas_grupales: 'Dinámicas grupales',
  eventos_especiales: 'Eventos especiales',
};

export const AGE_GROUP_LABELS: Record<AgeGroup, string> = {
  ninos: 'Niños',
  adolescentes: 'Adolescentes',
  jovenes: 'Jóvenes',
  adultos: 'Adultos',
  familiar: 'Familiar',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  facil: 'Fácil',
  intermedia: 'Intermedia',
  dificil: 'Difícil',
  experta: 'Experta',
};

export const MODALITY_LABELS: Record<GameModality, string> = {
  individual: 'Individual',
  multijugador_competitivo: 'Multijugador competitivo',
  equipos_un_dispositivo: 'Equipos (1 dispositivo)',
  equipos_multidispositivo: 'Equipos multidispositivo',
  cooperativo: 'Cooperativo',
  proyeccion_celulares: 'Proyección + celulares',
  presencial_interactivo: 'Presencial interactivo',
  practica_libre: 'Práctica libre',
};

export const DURATION_LABELS: Record<DurationBucket, string> = {
  lt5: 'Menos de 5 min',
  lte15: 'Hasta 15 min',
  lte30: 'Hasta 30 min',
  gt30: 'Más de 30 min',
};

export const STATUS_LABELS: Record<GameStatus, string> = {
  borrador: 'Borrador (Foundation)',
  pruebas: 'En pruebas',
  publicado: 'Publicado',
  mantenimiento: 'Mantenimiento',
};
