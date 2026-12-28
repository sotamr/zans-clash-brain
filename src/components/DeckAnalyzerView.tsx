import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Layers,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { CARD_MAP, CARDS, PRESET_DECKS } from '../data/cards';
import { analyzeDeck } from '../engine/deckAnalyzer';
import { CardBadge } from './CardBadge';

interface DeckAnalyzerViewProps {
  deck: string[];
  onChangeDeck: (nextDeck: string[]) => void;
}

export function DeckAnalyzerView({ deck, onChangeDeck }: DeckAnalyzerViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Troop' | 'Spell' | 'Building'>('All');

  const report = useMemo(() => analyzeDeck(deck), [deck]);
  const deckCards = deck.map((id) => CARD_MAP[id]).filter(Boolean);

  const availableCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CARDS.filter((c) => {
      if (typeFilter !== 'All' && c.type !== typeFilter) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [search, typeFilter]);

  const toggleCardInDeck = (cardId: string) => {
    if (deck.includes(cardId)) {
      onChangeDeck(deck.filter((id) => id !== cardId));
    } else if (deck.length < 8) {
      onChangeDeck([...deck, cardId]);
    }
  };

  const applySwap = (removeId: string, addId: string) => {
    if (deck.includes(addId)) return;
    onChangeDeck(deck.map((id) => (id === removeId ? addId : id)));
  };

  return (
    <div className="deck-analyzer-layout">
      {/* Top Deck Builder & Score Overview */}
      <div className="deck-top-grid">
        <section className="panel">
          <div className="panel-header">
            <h3>
              <Layers size={18} className="text-cyan" /> Deck Builder ({deckCards.length}/8)
            </h3>
            <div className="header-actions">
              <select
                className="input-select input-select-sm"
                value=""
                onChange={(e) => {
                  const preset = PRESET_DECKS.find((p) => p.id === e.target.value);
                  if (preset) onChangeDeck([...preset.cards]);
                }}
              >
                <option value="" disabled>
                  Load Meta Preset...
                </option>
                {PRESET_DECKS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.archetype})
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChangeDeck([])}>
                <Trash2 size={14} /> Clear
              </button>
            </div>
          </div>

          <div className="deck-grid-4">
            {deckCards.map((card) => (
              <CardBadge
                key={card.id}
                card={card}
                onRemove={() => toggleCardInDeck(card.id)}
              />
            ))}
            {Array.from({ length: Math.max(0, 8 - deckCards.length) }).map((_, idx) => (
              <div key={`empty-${idx}`} className="empty-slot">
                Empty Slot
              </div>
            ))}
          </div>

          <div className="deck-quick-stats">
            <div className="stat-box">
              <span className="stat-label">Avg Elixir</span>
              <strong className="text-purple">{report.averageElixir}</strong>
            </div>
            <div className="stat-box">
              <span className="stat-label">4-Card Cycle</span>
              <strong className="text-cyan">{report.fourCardCycleCost}</strong>
            </div>
            <div className="stat-box">
              <span className="stat-label">Archetype</span>
              <strong>{report.archetype}</strong>
            </div>
            <div className="stat-box">
              <span className="stat-label">Overall Rating</span>
              <strong className={report.overallScore >= 75 ? 'text-emerald' : 'text-amber'}>
                {report.overallScore}/100
              </strong>
            </div>
          </div>
        </section>

        {/* Deck Breakdown & Suggestions */}
        <section className="panel">
          <div className="panel-header">
            <h3>
              <Sparkles size={18} className="text-emerald" /> Deck Diagnostics
            </h3>
          </div>

          <div className="score-bars-list">
            {[
              { label: 'Offense', value: report.offenseScore, cls: 'fill-red' },
              { label: 'Defense', value: report.defenseScore, cls: 'fill-cyan' },
              { label: 'Air Defense', value: report.airDefenseScore, cls: 'fill-purple' },
              { label: 'Spell Coverage', value: report.spellCoverageScore, cls: 'fill-amber' },
              { label: 'Synergy', value: report.synergyScore, cls: 'fill-emerald' },
            ].map((item) => (
              <div key={item.label} className="score-bar-row">
                <div className="score-bar-top">
                  <span>{item.label}</span>
                  <strong>{item.value}%</strong>
                </div>
                <div className="factor-track">
                  <div className={`factor-fill ${item.cls}`} style={{ width: `${item.value}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="diag-columns">
            <div>
              <h4 className="diag-heading text-emerald">
                <CheckCircle2 size={15} /> Strengths
              </h4>
              {report.strengths.length === 0 ? (
                <p className="muted-text">Add more cards to evaluate strengths.</p>
              ) : (
                <ul className="diag-list">
                  {report.strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h4 className="diag-heading text-amber">
                <AlertTriangle size={15} /> Weaknesses
              </h4>
              {report.weaknesses.length === 0 ? (
                <p className="muted-text">No major structural weaknesses detected.</p>
              ) : (
                <ul className="diag-list">
                  {report.weaknesses.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {report.suggestions.length > 0 && (
            <div className="suggestions-box">
              <h4 className="diag-heading text-cyan">
                <Wand2 size={15} /> Suggested Improvements
              </h4>
              {report.suggestions.map((sug) => {
                const rem = CARD_MAP[sug.removeCardId];
                const add = CARD_MAP[sug.addCardId];
                if (!rem || !add) return null;
                return (
                  <div key={`${sug.removeCardId}-${sug.addCardId}`} className="suggestion-row">
                    <div>
                      <div className="swap-pair">
                        <span className="text-red">{rem.name}</span>
                        <ArrowRight size={14} />
                        <span className="text-emerald">{add.name}</span>
                      </div>
                      <p className="muted-text">{sug.reason}</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => applySwap(sug.removeCardId, sug.addCardId)}
                    >
                      Apply Swap
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Card Pool Selector */}
      <section className="panel">
        <div className="panel-header">
          <h3>Card Pool — Click to Add or Remove</h3>
          <div className="filter-bar">
            <input
              type="text"
              className="input-text input-search"
              placeholder="Search cards..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {(['All', 'Troop', 'Spell', 'Building'] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`pill-btn ${typeFilter === t ? 'active' : ''}`}
                onClick={() => setTypeFilter(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="card-pool-grid">
          {availableCards.map((card) => {
            const inDeck = deck.includes(card.id);
            return (
              <CardBadge
                key={card.id}
                card={card}
                selected={inDeck}
                dimmed={!inDeck && deck.length >= 8}
                onClick={() => toggleCardInDeck(card.id)}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}
