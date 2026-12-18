import type {
  AgeGroup,
  Difficulty,
  DurationBucket,
  GameCategory,
  GameEngineType,
  GameModality,
  GameStatus,
} from '@/types/domain';

export type ConfigFieldType = 'number' | 'boolean' | 'select';

export interface GameConfigField {
  key: string;
  label: string;
  type: ConfigFieldType;
  defaultValue: number | boolean | string;
  min?: number;
  max?: number;
  options?: readonly { value: string; label: string }[];
  description?: string;
}

export interface GameScoringPolicy {
  basePoints: number;
  speedBonus: boolean;
  streakBonus: boolean;
  penaltyEnabled: boolean;
  rankedEligible: boolean;
}

export interface GameTheme {
  accentClass: string;
  badgeClass: string;
  mood: string;
}

export interface GameModerationPolicy {
  acceptsCommunityContributions: boolean;
  requiresBibleReferenceForBiblicalBank: boolean;
  allowsPrivateCustomBank: boolean;
}

export interface GameRuntimeContract {
  supportsProjection: boolean;
  supportsReconnection: boolean;
  answerValidation: 'server_authoritative';
  events: readonly string[];
  stateTransitions: readonly string[];
}


/** Ítems del checklist que un módulo declara con evidencia (ver docs/juegos/05-checklist-de-conformidad.md). */
export type DeclaredConformanceId =
  | 'adaptador'
  | 'documento'
  | 'pantallaEntrada'
  | 'sinFiltrarRespuestas'
  | 'idempotencia'
  | 'versionCongelada'
  | 'pruebasMotor'
  | 'pruebasEmpateReconexion'
  | 'bancoVerificado'
  | 'pruebasResponsive';

/** Ítems que se calculan solos a partir del módulo. */
export type AutoConformanceId = 'registro' | 'portada' | 'sinDatosDePrueba';

export type ConformanceItemId = AutoConformanceId | DeclaredConformanceId;

export interface ConformanceEvidence {
  /** `true` solo si el ítem está realmente cumplido. */
  met: boolean;
  /** Qué lo prueba: descripción, o quién lo aprobó y cuándo (ítems de aprobación humana). */
  evidence: string;
  /** Ruta desde la raíz del repositorio que debe existir; la verifica tests/game-conformance.test.ts. */
  evidencePath?: string;
}

export type GameConformance = Partial<Record<DeclaredConformanceId, ConformanceEvidence>>;

export interface GameModule {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  version: string;
  status: GameStatus;
  engine: GameEngineType;
  categories: readonly GameCategory[];
  ageGroups: readonly AgeGroup[];
  difficulty: Difficulty;
  modalities: readonly GameModality[];
  minPlayers: number;
  maxPlayers: number;
  estimatedMinutes: number;
  requiresConnection: boolean;
  materials: readonly string[];
  instructions: readonly string[];
  printableResources: readonly string[];
  audioVisualResources: readonly string[];
  theme: GameTheme;
  coverImage?: string;
  configSchema: readonly GameConfigField[];
  scoring: GameScoringPolicy;
  moderation: GameModerationPolicy;
  runtime: GameRuntimeContract;
  /** Declaración de cumplimiento del checklist. Vacía = el juego está bloqueado. */
  conformance: GameConformance;
  isFeatured: boolean;
  isSampleData: boolean;
}

export interface CatalogFilters {
  query?: string;
  category?: GameCategory | 'all';
  ageGroup?: AgeGroup | 'all';
  difficulty?: Difficulty | 'all';
  modality?: GameModality | 'all';
  duration?: DurationBucket | 'all';
  includeDrafts?: boolean;
}
