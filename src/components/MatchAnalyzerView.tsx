import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  Clock,
  Crosshair,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { ARENAS, CARD_MAP, CARDS, PRESET_DECKS } from '../data/cards';
import { analyzeMatch } from '../engine/strategyEngine';
import type { MatchAnalysisResult, MatchState, PriorityLevel, UserSettings } from '../types/clash';
import { CardBadge } from './CardBadge';

interface MatchAnalyzerViewProps {
  matchState: MatchState;
  settings: UserSettings;
  onChangeState: (next: MatchState) => void;
  onSaveMatch: (label: string, analysis: MatchAnalysisResult) => void;
  onNavigateTab: (tab: 'deck' | 'cards' | 'history') => void;
}

const PRIORITY_CLASS: Record<PriorityLevel, string> = {
  CRITICAL: 'badge-critical',
  HIGH: 'badge-high',
  MEDIUM: 'badge-medium',
  LOW: 'badge-low',
};

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function MatchAnalyzerView({
  matchState,
  settings,
  onChangeState,
  onSaveMatch,
  onNavigateTab,
}: MatchAnalyzerViewProps) {
  const [liveTimerRunning, setLiveTimerRunning] = useState(false);
  const [opponentSearch, setOpponentSearch] = useState('');
  const [saveToast, setSaveToast] = useState<string | null>(null);

  const analysis = useMemo(
    () => analyzeMatch(matchState, settings.playstyle, settings.maxAlternatives),
    [matchState, settings.playstyle, settings.maxAlternatives]
  );

  // Optional live match clock + elixir regen simulation
  useEffect(() => {
    if (!liveTimerRunning) return;
    const interval = window.setInterval(() => {
      onChangeState({
        ...matchState,
        remainingSeconds: Math.max(0, matchState.remainingSeconds - 1),
        playerElixir: Math.min(
          10,
          Number(
            (
              matchState.playerElixir +
              (analysis.elixirPhase === '3x Triple Elixir'
                ? 1.07
                : analysis.elixirPhase === '2x Double Elixir'
                ? 0.71
                : 0.357)
            ).toFixed(1)
          )
        ),
        opponentElixir: Math.min(
          10,
          Number(
            (
              matchState.opponentElixir +
              (analysis.elixirPhase === '3x Triple Elixir'
                ? 1.07
                : analysis.elixirPhase === '2x Double Elixir'
                ? 0.71
                : 0.357)
            ).toFixed(1)
          )
        ),
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [liveTimerRunning, matchState, analysis.elixirPhase, onChangeState]);

  const playerCards = matchState.playerDeck.map((id) => CARD_MAP[id]).filter(Boolean);
  const opponentKnown = matchState.opponentKnownCards.map((id) => CARD_MAP[id]).filter(Boolean);

  const filteredOpponentPool = useMemo(() => {
    const q = opponentSearch.trim().toLowerCase();
    return CARDS.filter((c) => !q || c.name.toLowerCase().includes(q)).slice(0, 18);
  }, [opponentSearch]);

  const toggleOpponentCard = (cardId: string) => {
    const exists = matchState.opponentKnownCards.includes(cardId);
    if (exists) {
      onChangeState({
        ...matchState,
        opponentKnownCards: matchState.opponentKnownCards.filter((id) => id !== cardId),
        opponentLastCardId: matchState.opponentLastCardId === cardId ? null : matchState.opponentLastCardId,
      });
    } else if (matchState.opponentKnownCards.length < 8) {
      const card = CARD_MAP[cardId];
      onChangeState({
        ...matchState,
        opponentKnownCards: [...matchState.opponentKnownCards, cardId],
        opponentLastCardId: cardId,
        opponentElixir: card ? Math.max(0, Number((matchState.opponentElixir - card.elixir).toFixed(1))) : matchState.opponentElixir,
      });
    }
  };

  const setOpponentLastCard = (cardId: string | null) => {
    onChangeState({ ...matchState, opponentLastCardId: cardId });
  };

  const handleSaveSnapshot = () => {
    const oppLast = matchState.opponentLastCardId ? CARD_MAP[matchState.opponentLastCardId]?.name : 'Neutral';
    const label = `${matchState.arena.split(' - ')[0]} • vs ${oppLast} (${formatTime(matchState.remainingSeconds)})`;
    onSaveMatch(label, analysis);
    setSaveToast('Match snapshot saved to History');
    window.setTimeout(() => setSaveToast(null), 2600);
  };

  const updateTower = (
    side: 'playerTowers' | 'opponentTowers',
    key: 'leftPrincess' | 'king' | 'rightPrincess',
    value: number
  ) => {
    const max = key === 'king' ? 4824 : 3052;
    const clamped = Math.max(0, Math.min(max, Number.isNaN(value) ? 0 : value));
    onChangeState({
      ...matchState,
      [side]: { ...matchState[side], [key]: clamped },
    });
  };

  const primary = analysis.primaryRecommendation;

  return (
    <div className="match-layout">
      {/* Top Status Strip */}
      <section className="panel status-strip">
        <div className="status-item">
          <span className="status-label">Arena</span>
          <select
            className="input-select"
            value={matchState.arena}
            onChange={(e) => onChangeState({ ...matchState, arena: e.target.value })}
          >
            {ARENAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <div className="status-item">
          <span className="status-label">Match Timer</span>
          <div className="timer-controls">
            <Clock size={16} className="text-cyan" />
            <span className="timer-readout">{formatTime(matchState.remainingSeconds)}</span>
            <button
              type="button"
              className={`btn btn-sm ${liveTimerRunning ? 'btn-amber' : 'btn-ghost'}`}
              onClick={() => setLiveTimerRunning((v) => !v)}
              title="Toggle live timer & elixir tick"
            >
              {liveTimerRunning ? <Pause size={14} /> : <Play size={14} />}
              {liveTimerRunning ? 'Pause' : 'Live'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${matchState.isOvertime ? 'btn-purple' : 'btn-ghost'}`}
              onClick={() => onChangeState({ ...matchState, isOvertime: !matchState.isOvertime })}
            >
              {matchState.isOvertime ? 'OT Active' : 'Regular'}
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={180}
            value={matchState.remainingSeconds}
            onChange={(e) => onChangeState({ ...matchState, remainingSeconds: Number(e.target.value) })}
            className="range-slider"
          />
        </div>

        <div className="status-item">
          <span className="status-label">Elixir Phase</span>
          <div className="phase-pill">
            <Zap size={14} />
            {analysis.elixirPhase}
          </div>
          <span className={`elixir-diff ${analysis.elixirAdvantage >= 0 ? 'text-emerald' : 'text-red'}`}>
            {analysis.elixirAdvantage >= 0 ? `+${analysis.elixirAdvantage}` : analysis.elixirAdvantage} Elixir Edge
          </span>
        </div>

        <div className="status-actions">
          <button type="button" className="btn btn-primary" onClick={handleSaveSnapshot}>
            <BookmarkPlus size={16} />
            Save Match
          </button>
          {saveToast && (
            <span className="save-toast">
              <CheckCircle2 size={14} /> {saveToast}
            </span>
          )}
        </div>
      </section>

      <div className="dashboard-grid">
        {/* LEFT COLUMN: Elixir, Towers, Deck, Opponent */}
        <div className="left-column">
          {/* Elixir Tracker */}
          <section className="panel">
            <div className="panel-header">
              <h3>
                <Sparkles size={17} className="text-purple" /> Elixir Tracker
              </h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onChangeState({ ...matchState, playerElixir: 5, opponentElixir: 5, opponentLastCardId: null })}
              >
                <RotateCcw size={13} /> Reset
              </button>
            </div>

            <div className="elixir-bars">
              <div className="elixir-row">
                <div className="elixir-row-top">
                  <span>Your Elixir</span>
                  <strong className="text-purple">{matchState.playerElixir.toFixed(1)} / 10</strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={matchState.playerElixir}
                  onChange={(e) => onChangeState({ ...matchState, playerElixir: Number(e.target.value) })}
                  className="range-slider elixir-slider"
                />
                <div className="quick-pills">
                  {[2, 4, 6, 8, 10].map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={`pill-btn ${matchState.playerElixir === v ? 'active' : ''}`}
                      onClick={() => onChangeState({ ...matchState, playerElixir: v })}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="elixir-row">
                <div className="elixir-row-top">
                  <span>Opponent Estimated Elixir</span>
                  <strong className="text-amber">{matchState.opponentElixir.toFixed(1)} / 10</strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={matchState.opponentElixir}
                  onChange={(e) => onChangeState({ ...matchState, opponentElixir: Number(e.target.value) })}
                  className="range-slider opp-slider"
                />
                <div className="quick-pills">
                  {[2, 4, 6, 8, 10].map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={`pill-btn ${matchState.opponentElixir === v ? 'active' : ''}`}
                      onClick={() => onChangeState({ ...matchState, opponentElixir: v })}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Tower Health */}
          <section className="panel">
            <div className="panel-header">
              <h3>
                <Shield size={17} className="text-cyan" /> Tower Health
              </h3>
            </div>
            <div className="towers-grid">
              <div className="tower-group">
                <span className="tower-group-title text-cyan">Your Towers</span>
                {(['leftPrincess', 'king', 'rightPrincess'] as const).map((key) => {
                  const max = key === 'king' ? 4008 : 2534;
                  const val = matchState.playerTowers[key];
                  const pct = Math.min(100, Math.round((val / max) * 100));
                  return (
                    <label key={key} className="tower-input-row">
                      <span>{key === 'leftPrincess' ? 'Left' : key === 'rightPrincess' ? 'Right' : 'King'}</span>
                      <div className="hp-bar-wrap">
                        <div className="hp-bar fill-cyan" style={{ width: `${pct}%` }} />
                      </div>
                      <input
                        type="number"
                        className="input-num"
                        value={val}
                        min={0}
                        max={4824}
                        onChange={(e) => updateTower('playerTowers', key, Number(e.target.value))}
                      />
                    </label>
                  );
                })}
              </div>

              <div className="tower-group">
                <span className="tower-group-title text-red">Opponent Towers</span>
                {(['leftPrincess', 'king', 'rightPrincess'] as const).map((key) => {
                  const max = key === 'king' ? 4008 : 2534;
                  const val = matchState.opponentTowers[key];
                  const pct = Math.min(100, Math.round((val / max) * 100));
                  return (
                    <label key={key} className="tower-input-row">
                      <span>{key === 'leftPrincess' ? 'Left' : key === 'rightPrincess' ? 'Right' : 'King'}</span>
                      <div className="hp-bar-wrap">
                        <div className="hp-bar fill-red" style={{ width: `${pct}%` }} />
                      </div>
                      <input
                        type="number"
                        className="input-num"
                        value={val}
                        min={0}
                        max={4824}
                        onChange={(e) => updateTower('opponentTowers', key, Number(e.target.value))}
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Your 8-Card Deck */}
          <section className="panel">
            <div className="panel-header">
              <h3>
                <Swords size={17} className="text-emerald" /> Your Active Deck ({playerCards.length}/8)
              </h3>
              <div className="header-actions">
                <select
                  className="input-select input-select-sm"
                  value=""
                  onChange={(e) => {
                    const preset = PRESET_DECKS.find((p) => p.id === e.target.value);
                    if (preset) onChangeState({ ...matchState, playerDeck: [...preset.cards] });
                  }}
                >
                  <option value="" disabled>
                    Load Preset...
                  </option>
                  {PRESET_DECKS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigateTab('deck')}>
                  Edit Deck
                </button>
              </div>
            </div>

            {playerCards.length < 8 && (
              <div className="warning-banner">
                <AlertCircle size={15} /> Your deck has {playerCards.length}/8 cards. Open Deck Analyzer to complete it.
              </div>
            )}

            <div className="deck-grid-4">
              {playerCards.map((card) => (
                <CardBadge
                  key={card.id}
                  card={card}
                  compact={settings.compactCards}
                  highlighted={primary?.cardId === card.id}
                  dimmed={card.elixir > matchState.playerElixir}
                  onClick={() => {
                    // Simulate playing this card
                    if (matchState.playerElixir >= card.elixir) {
                      onChangeState({
                        ...matchState,
                        playerElixir: Number((matchState.playerElixir - card.elixir).toFixed(1)),
                      });
                    }
                  }}
                />
              ))}
            </div>
            <p className="hint-text">Tip: Click a card in your deck to subtract its elixir after playing it.</p>
          </section>

          {/* Opponent Card Tracker */}
          <section className="panel">
            <div className="panel-header">
              <h3>
                <Crosshair size={17} className="text-amber" /> Opponent Card Tracker ({opponentKnown.length}/8)
              </h3>
              {matchState.opponentLastCardId && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setOpponentLastCard(null)}
                >
                  Clear Last Move
                </button>
              )}
            </div>

            {opponentKnown.length > 0 && (
              <div className="tracked-row">
                {opponentKnown.map((card) => (
                  <CardBadge
                    key={card.id}
                    card={card}
                    compact
                    selected={matchState.opponentLastCardId === card.id}
                    onClick={() =>
                      setOpponentLastCard(matchState.opponentLastCardId === card.id ? null : card.id)
                    }
                    onRemove={() => toggleOpponentCard(card.id)}
                  />
                ))}
              </div>
            )}

            <input
              type="text"
              className="input-text"
              placeholder="Search opponent cards to track / mark as last played..."
              value={opponentSearch}
              onChange={(e) => setOpponentSearch(e.target.value)}
            />
            <div className="opp-picker-grid">
              {filteredOpponentPool.map((card) => {
                const isTracked = matchState.opponentKnownCards.includes(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    className={`mini-card-chip ${isTracked ? 'tracked' : ''}`}
                    onClick={() => toggleOpponentCard(card.id)}
                  >
                    <span className="chip-elixir">{card.elixir}</span>
                    <span>{card.name}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: AI Recommendation Engine */}
        <div className="right-column">
          <section className="panel recommendation-panel">
            <div className="panel-header">
              <h3>
                <Activity size={18} className="text-cyan" /> AI Strategy Recommendations
              </h3>
              <span className={`priority-badge ${PRIORITY_CLASS[analysis.threatLevel]}`}>
                THREAT: {analysis.threatLevel}
              </span>
            </div>

            <div className="situation-summary">{analysis.summary}</div>

            {/* Primary Recommendation */}
            {primary && (
              <div className="primary-rec-card">
                <div className="rec-top-row">
                  <div className="rec-title-group">
                    <span className={`priority-badge ${PRIORITY_CLASS[primary.priority]}`}>
                      #1 {primary.priority}
                    </span>
                    <span className="action-tag">{primary.action}</span>
                  </div>
                  <div className="confidence-pill">{primary.confidence}% Confidence</div>
                </div>

                <div className="rec-main-body">
                  {primary.cardId && CARD_MAP[primary.cardId] ? (
                    <CardBadge card={CARD_MAP[primary.cardId]} highlighted />
                  ) : (
                    <div className="hold-elixir-box">
                      <Zap size={24} className="text-purple" />
                      <span>HOLD</span>
                    </div>
                  )}

                  <div className="rec-details">
                    <h4>{primary.cardName}</h4>
                    <div className="trade-note">{primary.elixirTradeNote}</div>
                    <p className="rec-explanation">{primary.explanation}</p>
                    <div className="placement-box">
                      <strong>Placement:</strong> {primary.placement}
                    </div>
                  </div>
                </div>

                <div className="factor-bars">
                  {[
                    { label: 'Elixir Efficiency', value: primary.factors.elixirEfficiency },
                    { label: 'Defensive Value', value: primary.factors.defensiveValue },
                    { label: 'Tower Pressure', value: primary.factors.towerDamagePotential },
                    { label: 'Synergy & Cycle', value: primary.factors.synergyAndCycle },
                  ].map((f) => (
                    <div key={f.label} className="factor-item">
                      <div className="factor-label">
                        <span>{f.label}</span>
                        <span>{f.value}%</span>
                      </div>
                      <div className="factor-track">
                        <div className="factor-fill" style={{ width: `${f.value}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Best Counter to Opponent's Last Move */}
            {analysis.counterToLastMove && matchState.opponentLastCardId && (
              <div className="counter-callout">
                <div className="counter-header">
                  <Flame size={16} className="text-amber" />
                  <span>
                    Best Counter to <strong>{CARD_MAP[matchState.opponentLastCardId]?.name}</strong>
                  </span>
                </div>
                <div className="counter-body">
                  <strong>{analysis.counterToLastMove.cardName}</strong> ({analysis.counterToLastMove.elixirTradeNote})
                  — {analysis.counterToLastMove.placement}
                </div>
              </div>
            )}

            {/* Alternative Moves */}
            <div className="alternatives-section">
              <h4>Alternative Moves</h4>
              <div className="alternatives-list">
                {analysis.alternatives.map((alt) => (
                  <div key={`${alt.rank}-${alt.cardName}`} className="alt-card">
                    <div className="alt-header">
                      <span className="alt-rank">#{alt.rank}</span>
                      <strong>{alt.cardName}</strong>
                      <span className="action-tag action-tag-sm">{alt.action}</span>
                      <span className="alt-conf">{alt.confidence}%</span>
                    </div>
                    <p className="alt-exp">{alt.explanation}</p>
                    <div className="alt-place">Placement: {alt.placement}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
