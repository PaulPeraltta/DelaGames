import type { GameModule } from '@/game-engine/types';

export const milRazonesModule: GameModule = {
  id: 'mil-razones',
  slug: 'mil-razones',
  name: 'Mil Razones',
  shortDescription:
    'Descubrí palabras ocultas, anagramas y adivinanzas bíblicas antes que termine el reloj.',
  description:
    'El desafío original de Del.A Youth Up evolucionado sobre el Game Engine de DelaGames: combina letras ocultas, palabra secreta, anagramas, adivinanzas, completá la frase y una ronda final doble (×2) con su versículo bíblico.',
  version: '1.0.0',
  status: 'pruebas',
  engine: 'completar_palabras',
  categories: ['palabras', 'conocimiento_biblico', 'dinamicas_grupales'],
  ageGroups: ['adolescentes', 'jovenes', 'adultos', 'familiar'],
  difficulty: 'intermedia',
  modalities: [
    'individual',
    'multijugador_competitivo',
    'proyeccion_celulares',
    'practica_libre',
  ],
  minPlayers: 1,
  maxPlayers: 100,
  estimatedMinutes: 4,
  requiresConnection: true,
  materials: ['Celular o computadora', 'Proyector o TV opcional'],
  instructions: [
    'Elegí 6, 12 o 16 rondas (la última siempre es la Ronda doble ×2).',
    'En cada ronda tenés 25 segundos para descubrir y escribir la palabra oculta.',
    'Cuanto más rápido respondas, más puntos ganás (no importan mayúsculas ni tildes).',
    'Al revelar se completan las fichas en menta y se muestra el versículo bíblico.',
  ],
  printableResources: [],
  audioVisualResources: [],
  theme: {
    accentClass: 'from-[#1a1442] via-[#35297f] to-[#4a3f94]',
    badgeClass: 'bg-[#2b2363] text-[#8ff0d6]',
    mood: 'Desafío de palabras',
  },
  coverImage: '/games/mil-razones-cover.jpg',
  configSchema: [
    {
      key: 'rounds',
      label: 'Cantidad de rondas',
      type: 'select',
      defaultValue: '6',
      options: [
        { value: '6', label: '6 rondas (hasta 4 min)' },
        { value: '12', label: '12 rondas (hasta 7 min)' },
        { value: '16', label: '16 rondas (hasta 10 min)' },
      ],
      description: 'Incluye siempre la Ronda doble final (×2 puntos).',
    },
    {
      key: 'secondsPerRound',
      label: 'Segundos por ronda',
      type: 'number',
      defaultValue: 25,
      min: 15,
      max: 45,
    },
  ],
  scoring: {
    basePoints: 100,
    speedBonus: true,
    streakBonus: false,
    penaltyEnabled: false,
    rankedEligible: true,
  },
  moderation: {
    acceptsCommunityContributions: true,
    requiresBibleReferenceForBiblicalBank: true,
    allowsPrivateCustomBank: true,
  },
  runtime: {
    supportsProjection: true,
    supportsReconnection: true,
    answerValidation: 'server_authoritative',
    events: ['round:started', 'answer:submitted', 'round:revealed', 'game:finished'],
    stateTransitions: ['activa->revelada', 'revelada->activa', 'revelada->finalizada'],
  },
  conformance: {
    adaptador: {
      met: true,
      evidence: 'Adaptador del motor registrado en src/game-engine/adapters.ts',
      evidencePath: 'src/games/mil-razones/adapter.ts',
    },
    documento: {
      met: true,
      evidence: 'Especificación del juego en el catálogo de docs/juegos',
      evidencePath: 'docs/juegos/catalogo/mil-razones.md',
    },
    sinFiltrarRespuestas: {
      met: true,
      evidence: 'Prueba: la respuesta correcta no se filtra mientras la ronda está activa',
      evidencePath: 'tests/game-engine-runtime.test.ts',
    },
    idempotencia: {
      met: true,
      evidence: 'Prueba: idempotencia por submissionId y rechazo de un segundo envío distinto',
      evidencePath: 'tests/game-engine-runtime.test.ts',
    },
    pruebasMotor: {
      met: true,
      evidence: 'Pruebas: expiración del reloj, puntaje y partida completa con ronda doble',
      evidencePath: 'tests/game-engine-runtime.test.ts',
    },
    pantallaEntrada: {
      met: false,
      evidence: 'Pendiente: hoy usa el menú de modos de la plataforma (GameOverlay); falta EntryScreen propia',
    },
    versionCongelada: {
      met: false,
      evidence: 'Pendiente: no se congela la versión de configuración y banco al iniciar',
    },
    pruebasEmpateReconexion: {
      met: false,
      evidence: 'Pendiente: faltan pruebas de empate y de reconexión',
    },
    bancoVerificado: {
      met: false,
      evidence: 'Pendiente de aprobación humana: referencias y licencias del banco',
    },
    pruebasResponsive: {
      met: false,
      evidence: 'Pendiente de aprobación humana: pruebas en Android, iPhone y PC',
    },
  },
  isFeatured: true,
  isSampleData: false,
};
