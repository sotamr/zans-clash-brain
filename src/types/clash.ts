export type CardType = 'Troop' | 'Spell' | 'Building';

export type CardRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Champion';

export type TargetType = 'Ground' | 'Air' | 'Both' | 'Buildings' | 'Area';

export type CardRole =
  | 'Win Condition'
  | 'Tank'
  | 'Mini Tank'
  | 'Swarm'
  | 'Anti-Air'
  | 'Splash'
  | 'Cycle'
  | 'Small Spell'
  | 'Big Spell'
  | 'Building'
  | 'Tank Killer'
  | 'Support';

export interface Card {
  id: string;
  name: string;
  elixir: number;
  type: CardType;
  rarity: CardRarity;
  targets: TargetType;
  roles: CardRole[];
  description: string;
  strengths: string[];
  weaknesses: string[];
  counters: string[]; // Card IDs that this card counters well
  counteredBy: string[]; // Card IDs that counter this card
  synergies: string[]; // Card IDs that pair well with this card
  isWinCondition?: boolean;
  isAirUnit?: boolean;
  hitsAir?: boolean;
  isSplash?: boolean;
  isSpell?: boolean;
  isBuilding?: boolean;
}

export interface TowerHealth {
  leftPrincess: number;
  king: number;
  rightPrincess: number;
}

export type PlaystylePreference = 'Balanced' | 'Aggressive' | 'Defensive';

export type PriorityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type TacticalAction = 'DEFEND' | 'ATTACK' | 'COUNTER-PUSH' | 'SAVE ELIXIR' | 'CYCLE';

export interface MatchState {
  playerDeck: string[]; // 8 card IDs
  playerElixir: number; // 0 - 10
  opponentKnownCards: string[]; // up to 8 card IDs
  opponentLastCardId: string | null;
  opponentElixir: number; // 0 - 10
  arena: string;
  remainingSeconds: number; // 180 down to 0 (or overtime)
  isOvertime: boolean;
  playerTowers: TowerHealth;
  opponentTowers: TowerHealth;
}

export interface MoveRecommendation {
  rank: number;
  cardId: string | null; // null when action is SAVE ELIXIR
  cardName: string;
  elixirCost: number;
  action: TacticalAction;
  priority: PriorityLevel;
  confidence: number; // 0 - 100
  placement: string;
  elixirTradeNote: string;
  explanation: string;
  factors: {
    elixirEfficiency: number;
    defensiveValue: number;
    towerDamagePotential: number;
    synergyAndCycle: number;
  };
}

export interface MatchAnalysisResult {
  summary: string;
  elixirAdvantage: number; // positive = player ahead
  elixirPhase: '1x Elixir' | '2x Double Elixir' | '3x Triple Elixir';
  threatLevel: PriorityLevel;
  primaryRecommendation: MoveRecommendation;
  alternatives: MoveRecommendation[];
  counterToLastMove: MoveRecommendation | null;
}

export interface DeckAnalysisResult {
  averageElixir: number;
  fourCardCycleCost: number;
  offenseScore: number; // 0 - 100
  defenseScore: number; // 0 - 100
  airDefenseScore: number; // 0 - 100
  spellCoverageScore: number; // 0 - 100
  synergyScore: number; // 0 - 100
  overallScore: number; // 0 - 100
  archetype: string;
  strengths: string[];
  weaknesses: string[];
  suggestions: {
    removeCardId: string;
    addCardId: string;
    reason: string;
  }[];
}

export interface SavedMatchEntry {
  id: string;
  savedAt: string;
  label: string;
  matchState: MatchState;
  analysis: MatchAnalysisResult;
}

export interface UserSettings {
  playstyle: PlaystylePreference;
  defaultArena: string;
  autoElixirPhase: boolean;
  maxAlternatives: number;
  compactCards: boolean;
}
