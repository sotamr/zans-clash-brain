import { describe, expect, it } from 'vitest';
import { CARDS, PRESET_DECKS } from '../../data/cards';
import { analyzeDeck } from '../deckAnalyzer';
import { analyzeMatch, getElixirPhase } from '../strategyEngine';
import type { MatchState } from '../../types/clash';

const baseState: MatchState = {
  playerDeck: [...PRESET_DECKS[0].cards], // Hog 2.6
  playerElixir: 7,
  opponentKnownCards: ['goblin-barrel', 'princess'],
  opponentLastCardId: 'goblin-barrel',
  opponentElixir: 4,
  arena: 'Arena 23 - Legendary Arena',
  remainingSeconds: 120,
  isOvertime: false,
  playerTowers: { leftPrincess: 2534, king: 4008, rightPrincess: 2534 },
  opponentTowers: { leftPrincess: 2100, king: 4008, rightPrincess: 2534 },
};

describe('Strategy Engine', () => {
  it('detects 1x, 2x, and 3x elixir phases accurately', () => {
    expect(getElixirPhase(120, false)).toBe('1x Elixir');
    expect(getElixirPhase(45, false)).toBe('2x Double Elixir');
    expect(getElixirPhase(90, true)).toBe('2x Double Elixir');
    expect(getElixirPhase(40, true)).toBe('3x Triple Elixir');
  });

  it('recommends The Log as the top counter to Goblin Barrel in Hog 2.6', () => {
    const result = analyzeMatch(baseState, 'Balanced', 3);
    expect(result.primaryRecommendation.cardId).toBe('the-log');
    expect(result.primaryRecommendation.elixirTradeNote).toContain('+1 Elixir Trade');
    expect(result.counterToLastMove?.cardId).toBe('the-log');
    expect(result.alternatives.length).toBe(3);
  });

  it('recommends saving elixir when player is at very low elixir with no immediate threat', () => {
    const lowElixirState: MatchState = {
      ...baseState,
      playerElixir: 1.5,
      opponentLastCardId: null,
      opponentElixir: 2,
    };
    const result = analyzeMatch(lowElixirState, 'Balanced', 3);
    expect(result.primaryRecommendation.action).toBe('SAVE ELIXIR');
  });

  it('recommends Fireball finish when opponent tower is in spell finish range', () => {
    const lowTowerState: MatchState = {
      ...baseState,
      playerElixir: 6,
      opponentLastCardId: null,
      opponentTowers: { leftPrincess: 190, king: 4008, rightPrincess: 2534 },
    };
    const result = analyzeMatch(lowTowerState, 'Aggressive', 3);
    expect(result.primaryRecommendation.cardId).toBe('fireball');
    expect(result.primaryRecommendation.action).toBe('ATTACK');
  });
});

describe('Deck Analyzer', () => {
  it('evaluates Hog 2.6 Cycle with accurate average elixir and archetype', () => {
    const report = analyzeDeck(PRESET_DECKS[0].cards);
    expect(report.averageElixir).toBe(2.6);
    expect(report.archetype).toBe('Fast Cycle');
    expect(report.overallScore).toBeGreaterThanOrEqual(75);
  });

  it('identifies missing small spell and win condition on a flawed deck', () => {
    const flawed = ['pekka', 'golem', 'giant', 'mega-knight', 'lava-hound', 'mini-pekka', 'knight', 'valkyrie'];
    const report = analyzeDeck(flawed);
    expect(report.weaknesses.some((w) => w.includes('Small Spell'))).toBe(true);
    expect(report.suggestions.length).toBeGreaterThan(0);
  });

  it('has valid card references in the database', () => {
    expect(CARDS.length).toBeGreaterThanOrEqual(45);
    const ids = new Set(CARDS.map((c) => c.id));
    for (const preset of PRESET_DECKS) {
      expect(preset.cards.length).toBe(8);
      for (const id of preset.cards) {
        expect(ids.has(id)).toBe(true);
      }
    }
  });
});
