import { RotateCcw, Settings, ShieldCheck } from 'lucide-react';
import { ARENAS } from '../data/cards';
import type { PlaystylePreference, UserSettings } from '../types/clash';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  onResetAllData: () => void;
}

export function SettingsView({ settings, onUpdateSettings, onResetAllData }: SettingsViewProps) {
  return (
    <div className="settings-layout">
      <section className="panel">
        <div className="panel-header">
          <h3>
            <Settings size={18} className="text-cyan" /> Strategy & Interface Settings
          </h3>
        </div>

        <div className="settings-form">
          <div className="setting-row">
            <div>
              <strong>AI Playstyle Preference</strong>
              <p className="muted-text">
                Adjusts how aggressively the Strategy Engine weights tower pressure vs. defensive value.
              </p>
            </div>
            <div className="pill-group">
              {(['Balanced', 'Aggressive', 'Defensive'] as PlaystylePreference[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`pill-btn ${settings.playstyle === mode ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ ...settings, playstyle: mode })}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <div>
              <strong>Default Arena</strong>
              <p className="muted-text">Pre-selected arena when resetting a match.</p>
            </div>
            <select
              className="input-select"
              value={settings.defaultArena}
              onChange={(e) => onUpdateSettings({ ...settings, defaultArena: e.target.value })}
            >
              {ARENAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="setting-row">
            <div>
              <strong>Alternative Recommendations Count</strong>
              <p className="muted-text">Number of backup moves displayed below the #1 recommendation.</p>
            </div>
            <select
              className="input-select"
              value={settings.maxAlternatives}
              onChange={(e) => onUpdateSettings({ ...settings, maxAlternatives: Number(e.target.value) })}
            >
              {[2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} alternatives
                </option>
              ))}
            </select>
          </div>

          <div className="setting-row">
            <div>
              <strong>Compact Card Tiles</strong>
              <p className="muted-text">Use smaller card tiles in your active match hand.</p>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.compactCards}
                onChange={(e) => onUpdateSettings({ ...settings, compactCards: e.target.checked })}
              />
              <span>{settings.compactCards ? 'Enabled' : 'Disabled'}</span>
            </label>
          </div>

          <div className="setting-row danger-row">
            <div>
              <strong>Reset Saved Data</strong>
              <p className="muted-text">Clears local settings, active deck, and match history.</p>
            </div>
            <button type="button" className="btn btn-danger" onClick={onResetAllData}>
              <RotateCcw size={15} /> Reset All Data
            </button>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>
            <ShieldCheck size={18} className="text-emerald" /> Fair Play & Architecture Notice
          </h3>
        </div>
        <p className="muted-text">
          Clash Royale Helper is a manual tactical assistant. It does not modify game files, read memory, use unauthorized APIs, or automate gameplay. All strategy evaluations run locally in your browser using verified card roles, elixir costs, and interaction rules.
        </p>
      </section>
    </div>
  );
}
