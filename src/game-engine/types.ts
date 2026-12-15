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
