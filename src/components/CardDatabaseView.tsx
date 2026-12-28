import { useMemo, useState } from 'react';
import { BookOpen, Search, ShieldAlert, Sparkles, Swords } from 'lucide-react';
import { CARD_MAP, CARDS } from '../data/cards';
import type { Card, CardRarity, CardType } from '../types/clash';
import { CardBadge } from './CardBadge';

export function CardDatabaseView() {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | CardType>('All');
  const [rarityFilter, setRarityFilter] = useState<'All' | CardRarity>('All');
  const [selectedCard, setSelectedCard] = useState<Card>(CARDS[0]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CARDS.filter((c) => {
      if (typeFilter !== 'All' && c.type !== typeFilter) return false;
      if (rarityFilter !== 'All' && c.rarity !== rarityFilter) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.roles.some((r) => r.toLowerCase().includes(q)) &&
        !c.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [query, typeFilter, rarityFilter]);

  const renderCardChipList = (ids: string[], emptyLabel: string) => {
    const resolved = ids.map((id) => CARD_MAP[id]).filter(Boolean);
    if (resolved.length === 0) return <span className="muted-text">{emptyLabel}</span>;
    return (
      <div className="chip-wrap">
        {resolved.map((c) => (
          <button
            key={c.id}
            type="button"
            className="mini-card-chip"
            onClick={() => setSelectedCard(c)}
          >
            <span className="chip-elixir">{c.elixir}</span>
            <span>{c.name}</span>
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="card-db-layout">
      <section className="panel card-db-list-panel">
        <div className="panel-header">
          <h3>
            <BookOpen size={18} className="text-cyan" /> Card Database ({filtered.length} cards)
          </h3>
        </div>

        <div className="db-filters">
          <div className="search-input-wrap">
            <Search size={16} />
            <input
              type="text"
              className="input-text"
              placeholder="Search by card name, role (Win Condition, Splash, Anti-Air)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="filter-row">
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
            <span className="filter-divider" />
            {(['All', 'Common', 'Rare', 'Epic', 'Legendary'] as const).map((r) => (
              <button
                key={r}
                type="button"
                className={`pill-btn ${rarityFilter === r ? 'active' : ''}`}
                onClick={() => setRarityFilter(r)}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="card-pool-grid">
          {filtered.map((card) => (
            <CardBadge
              key={card.id}
              card={card}
              selected={selectedCard.id === card.id}
              onClick={() => setSelectedCard(card)}
            />
          ))}
        </div>
      </section>

      {/* Card Inspector */}
      <aside className="panel card-inspector">
        <div className="inspector-top">
          <CardBadge card={selectedCard} highlighted />
          <div>
            <h3>{selectedCard.name}</h3>
            <p className="inspector-meta">
              {selectedCard.elixir} Elixir • {selectedCard.rarity} {selectedCard.type} • Targets: {selectedCard.targets}
            </p>
            <div className="role-tags">
              {selectedCard.roles.map((r) => (
                <span key={r} className="role-tag">
                  {r}
                </span>
              ))}
            </div>
          </div>
        </div>

        <p className="inspector-desc">{selectedCard.description}</p>

        <div className="inspector-section">
          <h4 className="text-emerald">
            <Sparkles size={15} /> Strengths
          </h4>
          <ul className="diag-list">
            {selectedCard.strengths.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>

        <div className="inspector-section">
          <h4 className="text-red">
            <ShieldAlert size={15} /> Weaknesses
          </h4>
          <ul className="diag-list">
            {selectedCard.weaknesses.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>

        <div className="inspector-section">
          <h4 className="text-cyan">
            <Swords size={15} /> Strong Against (Counters)
          </h4>
          {renderCardChipList(selectedCard.counters, 'Utility / Spell card')}
        </div>

        <div className="inspector-section">
          <h4 className="text-amber">Effective Counters (Countered By)</h4>
          {renderCardChipList(selectedCard.counteredBy, 'No direct hard counter')}
        </div>

        <div className="inspector-section">
          <h4 className="text-purple">Best Synergies</h4>
          {renderCardChipList(selectedCard.synergies, 'Flexible in most decks')}
        </div>
      </aside>
    </div>
  );
}
