import { ARENAS, PRESET_DECKS } from '../data/cards';
import type { MatchState, SavedMatchEntry, UserSettings } from '../types/clash';

const STORAGE_KEYS = {
  SETTINGS: 'cr_helper_settings_v1',
  MATCH_STATE: 'cr_helper_match_state_v1',
  HISTORY: 'cr_helper_history_v1',
};

export const DEFAULT_SETTINGS: UserSettings = {
  playstyle: 'Balanced',
  defaultArena: ARENAS[ARENAS.length - 1],
  autoElixirPhase: true,
  maxAlternatives: 3,
  compactCards: false,
};

export const DEFAULT_MATCH_STATE: MatchState = {
  playerDeck: [...PRESET_DECKS[0].cards],
  playerElixir: 5.0,
  opponentKnownCards: [],
  opponentLastCardId: null,
  opponentElixir: 5.0,
  arena: ARENAS[ARENAS.length - 1],
  remainingSeconds: 180,
  isOvertime: false,
  playerTowers: { leftPrincess: 2534, king: 4008, rightPrincess: 2534 },
  opponentTowers: { leftPrincess: 2534, king: 4008, rightPrincess: 2534 },
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(): UserSettings {
  return { ...DEFAULT_SETTINGS, ...safeRead<Partial<UserSettings>>(STORAGE_KEYS.SETTINGS, {}) };
}

export function saveSettings(settings: UserSettings): boolean {
  return safeWrite(STORAGE_KEYS.SETTINGS, settings);
}

export function loadMatchState(): MatchState {
  const saved = safeRead<Partial<MatchState>>(STORAGE_KEYS.MATCH_STATE, {});
  return {
    ...DEFAULT_MATCH_STATE,
    ...saved,
    playerTowers: { ...DEFAULT_MATCH_STATE.playerTowers, ...(saved.playerTowers ?? {}) },
    opponentTowers: { ...DEFAULT_MATCH_STATE.opponentTowers, ...(saved.opponentTowers ?? {}) },
  };
}

export function saveMatchState(state: MatchState): boolean {
  return safeWrite(STORAGE_KEYS.MATCH_STATE, state);
}

export function loadMatchHistory(): SavedMatchEntry[] {
  return safeRead<SavedMatchEntry[]>(STORAGE_KEYS.HISTORY, []);
}

export function saveMatchHistory(history: SavedMatchEntry[]): boolean {
  return safeWrite(STORAGE_KEYS.HISTORY, history);
}

export function clearAllHelperData(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    window.localStorage.removeItem(STORAGE_KEYS.MATCH_STATE);
    window.localStorage.removeItem(STORAGE_KEYS.HISTORY);
  } catch {
    // Ignore storage errors
  }
}
