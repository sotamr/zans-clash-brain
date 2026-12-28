import { History, RotateCcw, Trash2 } from 'lucide-react';
import { CARD_MAP } from '../data/cards';
import type { MatchState, SavedMatchEntry } from '../types/clash';

interface MatchHistoryViewProps {
  history: SavedMatchEntry[];
  onLoadSnapshot: (state: MatchState) => void;
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
}

export function MatchHistoryView({
  history,
  onLoadSnapshot,
  onDeleteEntry,
  onClearHistory,
}: MatchHistoryViewProps) {
  return (
    <section className="panel history-panel">
      <div className="panel-header">
        <h3>
          <History size={18} className="text-cyan" /> Saved Match History ({history.length})
        </h3>
        {history.length > 0 && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClearHistory}>
            <Trash2 size={14} /> Clear All
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="empty-state">
          <History size={36} className="muted-icon" />
          <h4>No saved match situations yet</h4>
          <p className="muted-text">
            Use <strong>Save Match</strong> in the Match Analyzer to store a board state and review its AI recommendations later.
          </p>
        </div>
      ) : (
        <div className="history-list">
          {history.map((entry) => {
            const rec = entry.analysis.primaryRecommendation;
            const oppLast = entry.matchState.opponentLastCardId
              ? CARD_MAP[entry.matchState.opponentLastCardId]?.name
              : 'None';
            return (
              <article key={entry.id} className="history-card">
                <div className="history-card-top">
                  <div>
                    <h4>{entry.label}</h4>
                    <span className="muted-text">
                      Saved {new Date(entry.savedAt).toLocaleString()} • {entry.analysis.elixirPhase}
                    </span>
                  </div>
                  <div className="history-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onLoadSnapshot(entry.matchState)}
                    >
                      <RotateCcw size={14} /> Load into Analyzer
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label="Delete saved match"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="history-meta-grid">
                  <div>
                    <span className="stat-label">Recommended Play</span>
                    <strong>
                      {rec.cardName} ({rec.action} • {rec.confidence}%)
                    </strong>
                  </div>
                  <div>
                    <span className="stat-label">Elixir State</span>
                    <strong>
                      You {entry.matchState.playerElixir.toFixed(1)} vs Opp ~{entry.matchState.opponentElixir.toFixed(1)}
                    </strong>
                  </div>
                  <div>
                    <span className="stat-label">Opponent Last Move</span>
                    <strong>{oppLast}</strong>
                  </div>
                </div>

                <p className="history-exp">{rec.explanation}</p>
                <div className="placement-box">
                  <strong>Placement:</strong> {rec.placement}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
