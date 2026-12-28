import { CARD_MAP } from '../data/cards';
import type {
  Card,
  MatchAnalysisResult,
  MatchState,
  MoveRecommendation,
  PlaystylePreference,
  PriorityLevel,
  TacticalAction,
  TowerHealth,
} from '../types/clash';

function getLowestTowerHp(towers: TowerHealth): { lane: 'Left' | 'Right' | 'King'; hp: number } {
  const candidates: { lane: 'Left' | 'Right' | 'King'; hp: number }[] = [];
  if (towers.leftPrincess > 0) candidates.push({ lane: 'Left', hp: towers.leftPrincess });
  if (towers.rightPrincess > 0) candidates.push({ lane: 'Right', hp: towers.rightPrincess });
  if (candidates.length === 0) return { lane: 'King', hp: towers.king };
  return candidates.sort((a, b) => a.hp - b.hp)[0];
}

export function getElixirPhase(
  remainingSeconds: number,
  isOvertime: boolean
): '1x Elixir' | '2x Double Elixir' | '3x Triple Elixir' {
  if (isOvertime && remainingSeconds <= 60) {
    return '3x Triple Elixir';
  }
  if (isOvertime || remainingSeconds <= 60) {
    return '2x Double Elixir';
  }
  return '1x Elixir';
}

function getPlacementAdvice(card: Card, action: TacticalAction, targetLane: 'Left' | 'Right' | 'King', opponentLastCard: Card | null): string {
  if (card.isBuilding) {
    if (opponentLastCard?.isWinCondition) {
      return `Center Anti-Win-Condition (4 tiles in front of King Tower, shifted 1 tile toward the ${targetLane} threat) to pull ${opponentLastCard.name} into both Princess Towers.`;
    }
    return `Center defensive placement (3–4 tiles from river) to cover both lanes without giving ${card.isBuilding ? 'easy spell value' : 'free chip'}.`;
  }

  if (card.isSpell) {
    if (card.id === 'tornado' && opponentLastCard && ['hog-rider', 'goblin-barrel', 'miner'].includes(opponentLastCard.id)) {
      return `Pull ${opponentLastCard.name} directly onto your King Tower to activate it early.`;
    }
    if (action === 'ATTACK' || card.roles.includes('Big Spell')) {
      return `Clip the ${targetLane} Crown Tower and any defending support troops placed behind it.`;
    }
    if (card.id === 'goblin-barrel') {
      return `Center directly on the ${targetLane} Crown Tower (or slightly behind it to dodge predictable Log/Barbarian Barrel timing).`;
    }
    return `Aim directly on ${opponentLastCard ? opponentLastCard.name : 'the incoming push'} near your bridge or tower.`;
  }

  if (card.id === 'miner') {
    return `Outside safe corner of the ${targetLane} Crown Tower (or directly on enemy support like Princess/Dart Goblin).`;
  }

  if (card.isWinCondition) {
    if (card.elixir >= 6) {
      return `Play in the far back behind your King Tower (${targetLane} lane) to build elixir for support troops.`;
    }
    return `At the ${targetLane} bridge (pair with a mini-tank or spell ready if opponent has swarms/buildings).`;
  }

  if (action === 'DEFEND' || action === 'COUNTER-PUSH') {
    if (card.roles.includes('Anti-Air') || card.targets === 'Both') {
      return `Safe back-center or beside the ${targetLane} Princess Tower (out of immediate spell clip range) so it survives to counter-push.`;
    }
    if (card.id === 'ice-golem' || card.roles.includes('Mini Tank')) {
      return `Center kiting tile (2 tiles across the river) to pull enemy melee threats across both lanes.`;
    }
    return `Drop slightly in front/side of the ${targetLane} Princess Tower to intercept ${opponentLastCard ? opponentLastCard.name : 'the push'} and transition into a counter-push.`;
  }

  if (card.roles.includes('Cycle')) {
    return `Split in the back behind King Tower or cycle at the ${targetLane} bridge to chip and rotate.`;
  }

  return `Back corner behind your King Tower on the ${targetLane} side to build a push safely.`;
}

function scoreCardMove(
  card: Card,
  state: MatchState,
  opponentLastCard: Card | null,
  knownOpponentCards: Card[],
  playstyle: PlaystylePreference
): MoveRecommendation {
  const canAfford = state.playerElixir >= card.elixir;
  const elixirAdvantage = state.playerElixir - state.opponentElixir;
  const playerLowest = getLowestTowerHp(state.playerTowers);
  const opponentLowest = getLowestTowerHp(state.opponentTowers);
  const phase = getElixirPhase(state.remainingSeconds, state.isOvertime);

  let elixirEfficiency = 50;
  let defensiveValue = 30;
  let towerDamagePotential = 25;
  let synergyAndCycle = 45;

  let action: TacticalAction = 'CYCLE';
  const reasons: string[] = [];

  // 1. Direct Counter Check against opponent's last played card
  const isDirectCounter = opponentLastCard ? card.counters.includes(opponentLastCard.id) : false;
  const isSoftCounter =
    opponentLastCard &&
    !isDirectCounter &&
    ((opponentLastCard.isAirUnit && card.hitsAir) ||
      (opponentLastCard.roles.includes('Swarm') && card.isSplash) ||
      (opponentLastCard.roles.includes('Tank') && card.roles.includes('Tank Killer')) ||
      (opponentLastCard.isWinCondition && card.isBuilding));

  if (opponentLastCard) {
    if (isDirectCounter) {
      defensiveValue += 55;
      const trade = opponentLastCard.elixir - card.elixir;
      elixirEfficiency += Math.max(-10, trade * 12 + 15);
      action = card.isSpell || card.isBuilding ? 'DEFEND' : 'COUNTER-PUSH';
      reasons.push(
        `${card.name} directly counters ${opponentLastCard.name} (${trade >= 0 ? `+${trade}` : trade} elixir trade).`
      );
    } else if (isSoftCounter) {
      defensiveValue += 38;
      elixirEfficiency += (opponentLastCard.elixir - card.elixir) * 8 + 8;
      action = card.isSpell || card.isBuilding ? 'DEFEND' : 'COUNTER-PUSH';
      reasons.push(
        `${card.name} provides solid defensive coverage against ${opponentLastCard.name}.`
      );
    } else if (opponentLastCard.isWinCondition && !card.isWinCondition) {
      defensiveValue += 15;
    }
  }

  // 2. Offense / Tower Finish / Punish opportunities
  if (card.isWinCondition) {
    towerDamagePotential += 48;
    if (!opponentLastCard || elixirAdvantage >= 2) {
      action = 'ATTACK';
      towerDamagePotential += 15;
      if (elixirAdvantage >= 2) {
        elixirEfficiency += 15;
        reasons.push(`You hold a +${elixirAdvantage.toFixed(1)} elixir lead—ideal window to pressure with ${card.name}.`);
      } else {
        reasons.push(`${card.name} applies direct tower pressure on the ${opponentLowest.lane} lane.`);
      }
    }
    // Check if opponent's known counters are present
    const opponentHasHardCounter = knownOpponentCards.some((opp) => card.counteredBy.includes(opp.id));
    if (opponentHasHardCounter) {
      towerDamagePotential -= 15;
      reasons.push(`Watch out: opponent has a known counter in rotation, so avoid overcommitting.`);
    }
  }

  // 3. Spell finish on low-HP enemy tower
  if (card.roles.includes('Big Spell') && opponentLowest.hp <= 450 && opponentLowest.hp > 0) {
    const isGuaranteedFinish = opponentLowest.hp <= 260;
    towerDamagePotential += isGuaranteedFinish ? 70 : 50;
    elixirEfficiency += isGuaranteedFinish ? 30 : 15;
    action = 'ATTACK';
    reasons.push(
      `Enemy ${opponentLowest.lane} Tower is low (${opponentLowest.hp} HP)—${card.name} can finish or threaten spell-cycle range.`
    );
  }

  // 4. Cycle logic when at high elixir with no immediate threat
  if (card.roles.includes('Cycle') && !opponentLastCard && state.playerElixir >= 8.5) {
    synergyAndCycle += 30;
    elixirEfficiency += 20;
    action = 'CYCLE';
    reasons.push(`At ${state.playerElixir.toFixed(1)} elixir, cycling ${card.name} prevents leaking elixir and rotates to key cards.`);
  }

  // 5. Synergy with other deck cards
  const deckSynergyCount = state.playerDeck.filter((id) => card.synergies.includes(id)).length;
  synergyAndCycle += Math.min(30, deckSynergyCount * 10);

  // 6. Phase & Playstyle modifiers
  if (phase !== '1x Elixir' && card.elixir >= 5) {
    elixirEfficiency += 10;
    towerDamagePotential += 8;
  }
  if (playstyle === 'Aggressive' && (card.isWinCondition || action === 'ATTACK')) {
    towerDamagePotential += 12;
  } else if (playstyle === 'Defensive' && (card.isBuilding || action === 'DEFEND' || action === 'COUNTER-PUSH')) {
    defensiveValue += 12;
  }

  // 7. Affordability penalty (if player doesn't have enough elixir right now)
  if (!canAfford) {
    const deficit = card.elixir - state.playerElixir;
    elixirEfficiency -= deficit * 22;
    reasons.push(`Wait ~${(deficit * (phase === '3x Triple Elixir' ? 0.9 : phase === '2x Double Elixir' ? 1.4 : 2.8)).toFixed(1)}s for ${deficit.toFixed(1)} more elixir.`);
  }

  // Clamp factor scores
  const clamp = (n: number) => Math.max(5, Math.min(100, Math.round(n)));
  const factors = {
    elixirEfficiency: clamp(elixirEfficiency),
    defensiveValue: clamp(defensiveValue),
    towerDamagePotential: clamp(towerDamagePotential),
    synergyAndCycle: clamp(synergyAndCycle),
  };

  // Weighted confidence score
  let rawScore =
    factors.elixirEfficiency * 0.3 +
    factors.defensiveValue * (opponentLastCard ? 0.35 : 0.15) +
    factors.towerDamagePotential * (opponentLastCard ? 0.15 : 0.35) +
    factors.synergyAndCycle * 0.2;

  if (!canAfford) rawScore -= 18;
  if (playerLowest.hp < 900 && opponentLastCard && !isDirectCounter && !isSoftCounter && card.isWinCondition) {
    rawScore -= 25; // Don't blindly attack when your tower is critically low and you're being pushed
  }

  const confidence = clamp(rawScore);

  let priority: PriorityLevel = 'LOW';
  if (confidence >= 80) priority = 'CRITICAL';
  else if (confidence >= 65) priority = 'HIGH';
  else if (confidence >= 48) priority = 'MEDIUM';

  const tradeDiff = opponentLastCard ? opponentLastCard.elixir - card.elixir : 0;
  const elixirTradeNote = opponentLastCard
    ? tradeDiff > 0
      ? `+${tradeDiff} Elixir Trade vs ${opponentLastCard.name}`
      : tradeDiff === 0
      ? `Even Elixir Trade vs ${opponentLastCard.name}`
      : `${tradeDiff} Elixir Trade vs ${opponentLastCard.name}`
    : `${card.elixir} Elixir Commitment`;

  const targetLane = action === 'ATTACK' ? opponentLowest.lane : playerLowest.lane;
  const placement = getPlacementAdvice(card, action, targetLane, opponentLastCard);

  if (reasons.length === 0) {
    reasons.push(`${card.name} (${card.elixir} elixir) keeps your hand flexible in ${phase}.`);
  }

  return {
    rank: 0,
    cardId: card.id,
    cardName: card.name,
    elixirCost: card.elixir,
    action,
    priority,
    confidence,
    placement,
    elixirTradeNote,
    explanation: reasons.join(' '),
    factors,
  };
}

function buildSaveElixirRecommendation(state: MatchState, opponentLastCard: Card | null): MoveRecommendation {
  const elixirAdvantage = state.playerElixir - state.opponentElixir;
  const shouldSave =
    state.playerElixir < 4 && !opponentLastCard?.isWinCondition
      ? 72
      : state.playerElixir < 7 && !opponentLastCard && elixirAdvantage < 1
      ? 62
      : 35;

  const priority: PriorityLevel = shouldSave >= 70 ? 'HIGH' : shouldSave >= 55 ? 'MEDIUM' : 'LOW';

  return {
    rank: 0,
    cardId: null,
    cardName: 'Hold & Build Elixir',
    elixirCost: 0,
    action: 'SAVE ELIXIR',
    priority,
    confidence: shouldSave,
    placement: 'Hold position — do not leak past 10 elixir.',
    elixirTradeNote: `Current: ${state.playerElixir.toFixed(1)} vs Opp ~${state.opponentElixir.toFixed(1)}`,
    explanation:
      state.playerElixir < 4
        ? 'Your elixir is low. Wait to regenerate before committing so you are not caught defenseless.'
        : 'No immediate threat on the board. Let your elixir build toward 8–9 before starting a push or reacting.',
    factors: {
      elixirEfficiency: shouldSave,
      defensiveValue: 50,
      towerDamagePotential: 20,
      synergyAndCycle: 60,
    },
  };
}

export function analyzeMatch(
  state: MatchState,
  playstyle: PlaystylePreference = 'Balanced',
  maxAlternatives = 3
): MatchAnalysisResult {
  const deckCards = state.playerDeck
    .map((id) => CARD_MAP[id])
    .filter((c): c is Card => Boolean(c));

  const opponentLastCard = state.opponentLastCardId ? CARD_MAP[state.opponentLastCardId] ?? null : null;
  const knownOpponentCards = state.opponentKnownCards
    .map((id) => CARD_MAP[id])
    .filter((c): c is Card => Boolean(c));

  const elixirAdvantage = Number((state.playerElixir - state.opponentElixir).toFixed(1));
  const elixirPhase = getElixirPhase(state.remainingSeconds, state.isOvertime);

  const scoredMoves: MoveRecommendation[] = deckCards.map((card) =>
    scoreCardMove(card, state, opponentLastCard, knownOpponentCards, playstyle)
  );

  const saveMove = buildSaveElixirRecommendation(state, opponentLastCard);
  const allCandidates = [...scoredMoves, saveMove].sort((a, b) => b.confidence - a.confidence);

  const ranked = allCandidates.map((rec, idx) => ({ ...rec, rank: idx + 1 }));
  const primaryRecommendation = ranked[0];
  const alternatives = ranked.slice(1, 1 + maxAlternatives);

  // Best counter specifically to opponent's last move (excluding SAVE ELIXIR)
  let counterToLastMove: MoveRecommendation | null = null;
  if (opponentLastCard) {
    const counterCandidates = scoredMoves
      .filter((m) => m.action === 'DEFEND' || m.action === 'COUNTER-PUSH')
      .sort((a, b) => b.factors.defensiveValue - a.factors.defensiveValue || b.confidence - a.confidence);
    counterToLastMove = counterCandidates[0] ?? ranked.find((r) => r.cardId !== null) ?? null;
  }

  let threatLevel: PriorityLevel = 'LOW';
  if (opponentLastCard?.isWinCondition || (opponentLastCard && opponentLastCard.elixir >= 6)) {
    threatLevel = 'CRITICAL';
  } else if (opponentLastCard) {
    threatLevel = 'HIGH';
  } else if (elixirAdvantage <= -3) {
    threatLevel = 'MEDIUM';
  }

  const summary = opponentLastCard
    ? `Opponent played ${opponentLastCard.name} (${opponentLastCard.elixir} elixir). ${
        elixirAdvantage >= 0
          ? `You have a +${elixirAdvantage} elixir edge in ${elixirPhase}.`
          : `You are down ${Math.abs(elixirAdvantage)} elixir in ${elixirPhase}—prioritize efficient defense.`
      }`
    : `${elixirPhase} • ${
        elixirAdvantage >= 1.5
          ? `Strong +${elixirAdvantage} elixir lead—look to apply pressure.`
          : elixirAdvantage <= -1.5
          ? `Behind by ${Math.abs(elixirAdvantage)} elixir—play conservatively and defend.`
          : 'Elixir is even—maintain cycle and react cleanly.'
      }`;

  return {
    summary,
    elixirAdvantage,
    elixirPhase,
    threatLevel,
    primaryRecommendation,
    alternatives,
    counterToLastMove,
  };
}
