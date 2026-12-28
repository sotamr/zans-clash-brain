import { CARD_MAP, CARDS } from '../data/cards';
import type { Card, DeckAnalysisResult } from '../types/clash';

export function analyzeDeck(deckIds: string[]): DeckAnalysisResult {
  const cards = deckIds
    .map((id) => CARD_MAP[id])
    .filter((c): c is Card => Boolean(c));

  if (cards.length === 0) {
    return {
      averageElixir: 0,
      fourCardCycleCost: 0,
      offenseScore: 0,
      defenseScore: 0,
      airDefenseScore: 0,
      spellCoverageScore: 0,
      synergyScore: 0,
      overallScore: 0,
      archetype: 'Incomplete Deck',
      strengths: [],
      weaknesses: ['Add 8 cards to analyze your deck.'],
      suggestions: [],
    };
  }

  const totalElixir = cards.reduce((sum, c) => sum + c.elixir, 0);
  const averageElixir = Number((totalElixir / cards.length).toFixed(1));
  const sortedCosts = [...cards].map((c) => c.elixir).sort((a, b) => a - b);
  const fourCardCycleCost = sortedCosts.slice(0, 4).reduce((sum, c) => sum + c, 0);

  const winConditions = cards.filter((c) => c.isWinCondition);
  const airDefenders = cards.filter((c) => c.hitsAir);
  const smallSpells = cards.filter((c) => c.roles.includes('Small Spell'));
  const bigSpells = cards.filter((c) => c.roles.includes('Big Spell'));
  const buildings = cards.filter((c) => c.isBuilding);
  const tankKillers = cards.filter((c) => c.roles.includes('Tank Killer'));
  const splashCards = cards.filter((c) => c.isSplash);
  const miniTanks = cards.filter((c) => c.roles.includes('Mini Tank') || c.roles.includes('Tank'));

  // Calculate scores (0 - 100)
  const offenseScore = Math.min(
    100,
    Math.round(
      (winConditions.length >= 1 ? 55 : 20) +
        (winConditions.length >= 2 ? 15 : 0) +
        (bigSpells.length >= 1 ? 15 : 0) +
        (smallSpells.length >= 1 ? 10 : 0) +
        (averageElixir <= 3.8 ? 5 : 0)
    )
  );

  const defenseScore = Math.min(
    100,
    Math.round(
      20 +
        (buildings.length >= 1 ? 25 : 0) +
        (tankKillers.length >= 1 ? 20 : 0) +
        (miniTanks.length >= 1 ? 15 : 0) +
        (splashCards.length >= 1 ? 10 : 0) +
        (airDefenders.length >= 2 ? 10 : 0)
    )
  );

  const airDefenseScore = Math.min(
    100,
    Math.round(airDefenders.length * 24 + (airDefenders.some((c) => c.roles.includes('Anti-Air')) ? 18 : 0))
  );

  const spellCoverageScore = Math.min(
    100,
    Math.round((smallSpells.length >= 1 ? 50 : 0) + (bigSpells.length >= 1 ? 45 : 0) + (smallSpells.length + bigSpells.length >= 2 ? 5 : 0))
  );

  // Pairwise synergy check
  let synergyLinks = 0;
  for (const card of cards) {
    for (const other of cards) {
      if (card.id !== other.id && card.synergies.includes(other.id)) {
        synergyLinks += 1;
      }
    }
  }
  const synergyScore = Math.min(100, Math.round(35 + synergyLinks * 6));

  const overallScore = Math.round(
    offenseScore * 0.25 +
      defenseScore * 0.25 +
      airDefenseScore * 0.2 +
      spellCoverageScore * 0.15 +
      synergyScore * 0.15
  );

  // Detect Archetype
  let archetype = 'Balanced Midrange';
  if (cards.length < 8) {
    archetype = `Incomplete (${cards.length}/8 cards)`;
  } else if (averageElixir <= 3.1 && winConditions.length >= 1) {
    archetype = 'Fast Cycle';
  } else if (cards.some((c) => ['golem', 'lava-hound', 'giant'].includes(c.id))) {
    archetype = 'Beatdown';
  } else if (cards.some((c) => c.id === 'goblin-barrel') && cards.some((c) => c.id === 'princess')) {
    archetype = 'Spell Bait';
  } else if (cards.some((c) => c.id === 'x-bow')) {
    archetype = 'Siege';
  } else if (cards.some((c) => c.id === 'graveyard' || c.id === 'miner')) {
    archetype = 'Control';
  } else if (cards.some((c) => c.id === 'battle-ram' || c.id === 'ram-rider')) {
    archetype = 'Bridge Spam';
  }

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const suggestions: { removeCardId: string; addCardId: string; reason: string }[] = [];

  if (winConditions.length >= 1) {
    strengths.push(`Clear win condition (${winConditions.map((c) => c.name).join(', ')})`);
  } else {
    weaknesses.push('No reliable Win Condition to consistently damage Crown Towers.');
  }

  if (averageElixir <= 3.5) {
    strengths.push(`Fast ${averageElixir} average elixir (${fourCardCycleCost}-elixir 4-card cycle).`);
  } else if (averageElixir > 4.3) {
    weaknesses.push(`Heavy ${averageElixir} average elixir—risk of getting out-cycled in 1x elixir.`);
  }

  if (smallSpells.length >= 1 && bigSpells.length >= 1) {
    strengths.push('Complete spell coverage (both Small Spell and Big Spell).');
  } else {
    if (smallSpells.length === 0) {
      weaknesses.push('Missing a Small Spell (e.g., The Log, Zap, Arrows) for swarms and Goblin Barrel.');
    }
    if (bigSpells.length === 0) {
      weaknesses.push('Missing a Big Spell (e.g., Fireball, Poison) for finishing low-HP towers and clearing support.');
    }
  }

  if (airDefenders.length >= 3) {
    strengths.push('Strong anti-air coverage against Balloon and LavaLoon.');
  } else if (airDefenders.length < 2) {
    weaknesses.push('Weak air defense—vulnerable to Balloon, Lava Hound, and Bats.');
  }

  if (buildings.length >= 1) {
    strengths.push(`Includes defensive building (${buildings.map((c) => c.name).join(', ')}) to pull Hog Rider and tanks.`);
  } else if (tankKillers.length === 0) {
    weaknesses.push('No defensive building or dedicated Tank Killer—struggles against Hog Rider, Giant, and Golem.');
  }

  // Generate up to 2 concrete swap suggestions
  const deckSet = new Set(cards.map((c) => c.id));
  const mostExpensiveNonWin = [...cards]
    .filter((c) => !c.isWinCondition)
    .sort((a, b) => b.elixir - a.elixir)[0];

  if (smallSpells.length === 0 && mostExpensiveNonWin) {
    const candidate = CARDS.find((c) => c.id === 'the-log' && !deckSet.has(c.id)) ?? CARDS.find((c) => c.id === 'zap' && !deckSet.has(c.id));
    if (candidate) {
      suggestions.push({
        removeCardId: mostExpensiveNonWin.id,
        addCardId: candidate.id,
        reason: `Adds a cheap ${candidate.elixir}-elixir Small Spell to answer swarms and lower your cycle cost.`,
      });
    }
  }

  if (winConditions.length === 0 && cards.length >= 1) {
    const replaceTarget = cards.find((c) => !c.isSpell) ?? cards[cards.length - 1];
    const candidate = CARDS.find((c) => c.id === 'hog-rider' && !deckSet.has(c.id)) ?? CARDS.find((c) => c.isWinCondition && !deckSet.has(c.id));
    if (candidate && replaceTarget) {
      suggestions.push({
        removeCardId: replaceTarget.id,
        addCardId: candidate.id,
        reason: `Gives your deck a primary Win Condition (${candidate.name}) to pressure towers.`,
      });
    }
  }

  if (airDefenders.length < 2 && suggestions.length < 2) {
    const groundOnly = cards.find((c) => !c.hitsAir && !c.isWinCondition && !c.isSpell);
    const candidate = CARDS.find((c) => c.id === 'musketeer' && !deckSet.has(c.id)) ?? CARDS.find((c) => c.id === 'bats' && !deckSet.has(c.id));
    if (groundOnly && candidate) {
      suggestions.push({
        removeCardId: groundOnly.id,
        addCardId: candidate.id,
        reason: `Boosts air defense with ${candidate.name} so Balloon and Lava Hound don't overwhelm you.`,
      });
    }
  }

  return {
    averageElixir,
    fourCardCycleCost,
    offenseScore,
    defenseScore,
    airDefenseScore,
    spellCoverageScore,
    synergyScore,
    overallScore,
    archetype,
    strengths,
    weaknesses,
    suggestions,
  };
}
