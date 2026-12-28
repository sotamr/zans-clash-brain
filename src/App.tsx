import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Crown, History, Layers, MonitorSmartphone, Settings, Swords } from 'lucide-react';
import { CardDatabaseView } from './components/CardDatabaseView';
import { DeckAnalyzerView } from './components/DeckAnalyzerView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiveScreenWatcherView } from './components/LiveScreenWatcherView';
import { MatchAnalyzerView } from './components/MatchAnalyzerView';
import { MatchHistoryView } from './components/MatchHistoryView';
import { SettingsView } from './components/SettingsView';
import type { MatchAnalysisResult, MatchState, SavedMatchEntry, UserSettings } from './types/clash';
import {
  clearAllHelperData,
  DEFAULT_MATCH_STATE,
  DEFAULT_SETTINGS,
  loadMatchHistory,
  loadMatchState,
  loadSettings,
  saveMatchHistory,
  saveMatchState,
  saveSettings,
} from './utils/storage';

type AppTab = 'match' | 'watcher' | 'deck' | 'cards' | 'history' | 'settings';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('match');
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [matchState, setMatchState] = useState<MatchState>(() => loadMatchState());
  const [history, setHistory] = useState<SavedMatchEntry[]>(() => loadMatchHistory());

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveMatchState(matchState);
  }, [matchState]);

  useEffect(() => {
    saveMatchHistory(history);
  }, [history]);

  const handleSaveMatch = useCallback(
    (label: string, analysis: MatchAnalysisResult) => {
      const entry: SavedMatchEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        savedAt: new Date().toISOString(),
        label,
        matchState: {
          ...matchState,
          playerDeck: [...matchState.playerDeck],
          opponentKnownCards: [...matchState.opponentKnownCards],
          playerTowers: { ...matchState.playerTowers },
          opponentTowers: { ...matchState.opponentTowers },
        },
        analysis,
      };
      setHistory((prev) => [entry, ...prev]);
    },
    [matchState]
  );

  const handleLoadSnapshot = useCallback((snapshot: MatchState) => {
    setMatchState(snapshot);
    setActiveTab('match');
  }, []);

  const handleResetAll = useCallback(() => {
    clearAllHelperData();
    setSettings(DEFAULT_SETTINGS);
    setMatchState(DEFAULT_MATCH_STATE);
    setHistory([]);
  }, []);

  const navItems: { id: AppTab; label: string; icon: typeof Swords; badge?: number }[] = [
    { id: 'match', label: 'Match Analyzer', icon: Swords },
    { id: 'watcher', label: 'Live Phone Watcher', icon: MonitorSmartphone },
    { id: 'deck', label: 'Deck Analyzer', icon: Layers },
    { id: 'cards', label: 'Card Database', icon: BookOpen },
    { id: 'history', label: 'Match History', icon: History, badge: history.length },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <ErrorBoundary>
      <div className="app-shell">
        <header className="top-nav">
          <div className="brand">
            <div className="brand-icon">
              <Crown size={20} />
            </div>
            <div>
              <h1>Clash Royale Helper</h1>
              <span>AI Tactical Strategy Assistant</span>
            </div>
          </div>

          <nav className="nav-tabs" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-tab ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="nav-badge">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="playstyle-pill">
            Mode: <strong>{settings.playstyle}</strong>
          </div>
        </header>

        <main className="main-content">
          {activeTab === 'match' && (
            <MatchAnalyzerView
              matchState={matchState}
              settings={settings}
              onChangeState={setMatchState}
              onSaveMatch={handleSaveMatch}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'watcher' && (
            <LiveScreenWatcherView
              matchState={matchState}
              settings={settings}
              onChangeState={setMatchState}
            />
          )}

          {activeTab === 'deck' && (
            <DeckAnalyzerView
              deck={matchState.playerDeck}
              onChangeDeck={(nextDeck) => setMatchState({ ...matchState, playerDeck: nextDeck })}
            />
          )}

          {activeTab === 'cards' && <CardDatabaseView />}

          {activeTab === 'history' && (
            <MatchHistoryView
              history={history}
              onLoadSnapshot={handleLoadSnapshot}
              onDeleteEntry={(id) => setHistory((prev) => prev.filter((e) => e.id !== id))}
              onClearHistory={() => setHistory([])}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={setSettings}
              onResetAllData={handleResetAll}
            />
          )}
        </main>
      </div>
    </ErrorBoundary>
  );
}

export default App;
