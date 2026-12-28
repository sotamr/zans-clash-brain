import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Camera,
  Clock,
  Eye,
  Flame,
  MonitorSmartphone,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Square,
  Swords,
  Zap,
} from 'lucide-react';
import { CARD_MAP, CARDS } from '../data/cards';
import { analyzeMatch } from '../engine/strategyEngine';
import type { MatchState, PriorityLevel, UserSettings } from '../types/clash';
import { CardBadge } from './CardBadge';

interface LiveScreenWatcherViewProps {
  matchState: MatchState;
  settings: UserSettings;
  onChangeState: (next: MatchState) => void;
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

/**
 * Checks whether an RGB pixel matches Clash Royale's magenta/purple elixir bar hue
 * (tolerant of AirPlay compression and True Tone brightness).
 */
function isElixirMagenta(r: number, g: number, b: number): boolean {
  return r > 110 && b > 115 && r + b > g * 2.15;
}

export function LiveScreenWatcherView({
  matchState,
  settings,
  onChangeState,
}: LiveScreenWatcherViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stateRef = useRef<MatchState>(matchState);
  stateRef.current = matchState;

  const [isCapturing, setIsCapturing] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [autoElixirEnabled, setAutoElixirEnabled] = useState(true);
  const [showMirrorHud, setShowMirrorHud] = useState(true);
  const [liveSyncRunning, setLiveSyncRunning] = useState(false);
  const [detectedElixir, setDetectedElixir] = useState<number | null>(null);

  // Adjustable normalized region for the Elixir Bar at the bottom of the mirrored phone screen
  const [barYPercent, setBarYPercent] = useState(93);
  const [barLeftPercent, setBarLeftPercent] = useState(22);
  const [barRightPercent, setBarRightPercent] = useState(92);
  const [quickFilter, setQuickFilter] = useState('');

  const analysis = useMemo(
    () => analyzeMatch(matchState, settings.playstyle, settings.maxAlternatives),
    [matchState, settings.playstyle, settings.maxAlternatives]
  );

  const stopCapture = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCapturing(false);
    setDetectedElixir(null);
  }, []);

  const startCapture = async () => {
    setCaptureError(null);
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setCaptureError('Screen capture is not supported in this browser. Use Chrome or Edge on desktop.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 15, max: 30 } },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setIsCapturing(true);
      setLiveSyncRunning(true);

      const [videoTrack] = stream.getVideoTracks();
      if (videoTrack) {
        videoTrack.addEventListener('ended', () => {
          stopCapture();
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Screen capture was cancelled or denied.';
      setCaptureError(msg);
      setIsCapturing(false);
    }
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Live match timer + opponent elixir regeneration sync
  useEffect(() => {
    if (!liveSyncRunning) return;
    const interval = window.setInterval(() => {
      const cur = stateRef.current;
      const regenPerSec =
        analysis.elixirPhase === '3x Triple Elixir'
          ? 1.07
          : analysis.elixirPhase === '2x Double Elixir'
          ? 0.71
          : 0.357;

      const nextOpponentElixir = Math.min(10, Number((cur.opponentElixir + regenPerSec).toFixed(1)));
      const nextPlayerElixir =
        isCapturing && autoElixirEnabled
          ? cur.playerElixir
          : Math.min(10, Number((cur.playerElixir + regenPerSec).toFixed(1)));

      onChangeState({
        ...cur,
        remainingSeconds: Math.max(0, cur.remainingSeconds - 1),
        opponentElixir: nextOpponentElixir,
        playerElixir: nextPlayerElixir,
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [liveSyncRunning, isCapturing, autoElixirEnabled, analysis.elixirPhase, onChangeState]);

  // Poll the mirrored video frame every 250ms to read a 5px band of the Elixir Bar
  useEffect(() => {
    if (!isCapturing || !autoElixirEnabled) return;

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || video.videoWidth === 0) return;

      const w = 320;
      const h = Math.round((video.videoHeight / video.videoWidth) * w) || 560;
      canvas.width = w;
      canvas.height = h;

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, w, h);

      const yCenter = Math.min(h - 3, Math.max(2, Math.round((barYPercent / 100) * h)));
      const xStart = Math.round((barLeftPercent / 100) * w);
      const xEnd = Math.max(xStart + 10, Math.round((barRightPercent / 100) * w));
      const span = xEnd - xStart;

      const bandHeight = 5;
      const band = ctx.getImageData(xStart, yCenter - 2, span, bandHeight).data;
      let filledColumns = 0;
      for (let x = 0; x < span; x++) {
        let colMatched = false;
        for (let row = 0; row < bandHeight; row++) {
          const idx = (row * span + x) * 4;
          if (isElixirMagenta(band[idx], band[idx + 1], band[idx + 2])) {
            colMatched = true;
            break;
          }
        }
        if (colMatched) filledColumns += 1;
      }

      const ratio = filledColumns / span;
      const estimated = Math.max(0, Math.min(10, Math.round(ratio * 20) / 2));
      setDetectedElixir(estimated);

      if (Math.abs(estimated - stateRef.current.playerElixir) >= 0.5) {
        onChangeState({
          ...stateRef.current,
          playerElixir: estimated,
        });
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [isCapturing, autoElixirEnabled, barYPercent, barLeftPercent, barRightPercent, onChangeState]);

  const quickCards = useMemo(() => {
    const q = quickFilter.trim().toLowerCase();
    return CARDS.filter((c) => !q || c.name.toLowerCase().includes(q)).slice(0, 16);
  }, [quickFilter]);

  const playerDeckCards = useMemo(
    () => matchState.playerDeck.map((id) => CARD_MAP[id]).filter(Boolean),
    [matchState.playerDeck]
  );

  const logOpponentPlay = (cardId: string) => {
    const card = CARD_MAP[cardId];
    const known = matchState.opponentKnownCards.includes(cardId)
      ? matchState.opponentKnownCards
      : [...matchState.opponentKnownCards, cardId].slice(0, 8);
    onChangeState({
      ...matchState,
      opponentKnownCards: known,
      opponentLastCardId: cardId,
      opponentElixir: card
        ? Math.max(0, Number((matchState.opponentElixir - card.elixir).toFixed(1)))
        : matchState.opponentElixir,
    });
  };

  const handleNewMatch = () => {
    onChangeState({
      ...matchState,
      playerElixir: 5.0,
      opponentElixir: 5.0,
      opponentKnownCards: [],
      opponentLastCardId: null,
      remainingSeconds: 180,
      isOvertime: false,
      playerTowers: { leftPrincess: 2534, king: 4008, rightPrincess: 2534 },
      opponentTowers: { leftPrincess: 2534, king: 4008, rightPrincess: 2534 },
    });
  };

  const primary = analysis.primaryRecommendation;

  return (
    <div className="watcher-layout">
      {/* Top Banner & Controls */}
      <section className="panel watcher-header-panel">
        <div className="panel-header">
          <h3>
            <MonitorSmartphone size={18} className="text-cyan" /> Live Phone Watcher (iPhone &amp; Android → PC)
          </h3>
          <div className="header-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleNewMatch}>
              <RotateCcw size={13} /> New Match
            </button>
            <div className="timer-controls">
              <Clock size={15} className="text-cyan" />
              <span className="timer-readout">{formatTime(matchState.remainingSeconds)}</span>
              <button
                type="button"
                className={`btn btn-sm ${liveSyncRunning ? 'btn-amber' : 'btn-ghost'}`}
                onClick={() => setLiveSyncRunning((v) => !v)}
              >
                {liveSyncRunning ? <Pause size={13} /> : <Play size={13} />}
                {liveSyncRunning ? 'Pause Sync' : 'Start Sync'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${matchState.isOvertime ? 'btn-purple' : 'btn-ghost'}`}
                onClick={() => onChangeState({ ...matchState, isOvertime: !matchState.isOvertime })}
              >
                {matchState.isOvertime ? 'OT' : '1x/2x'}
              </button>
            </div>
            {!isCapturing ? (
              <button type="button" className="btn btn-primary" onClick={startCapture}>
                <Camera size={16} /> Select Phone Window
              </button>
            ) : (
              <button type="button" className="btn btn-danger" onClick={stopCapture}>
                <Square size={15} /> Stop Watching
              </button>
            )}
          </div>
        </div>

        <p className="muted-text">
          Play on your <strong>iPhone</strong> (mirror via AirPlay to Windows with <strong>LetsView</strong>,{' '}
          <strong>5KPlayer</strong>, or <strong>LonelyScreen</strong>) or <strong>Android</strong> (via{' '}
          <strong>scrcpy</strong> or Windows <strong>Phone Link</strong>). Click{' '}
          <strong>Select Phone Window</strong> to feed the live video here—no game modification or memory reading required.
        </p>

        {captureError && <div className="warning-banner" style={{ marginTop: 10 }}>{captureError}</div>}
      </section>

      <div className="watcher-grid">
        {/* Left: Live Mirrored Feed + Calibration + Your Deck */}
        <div className="left-column">
          <section className="panel">
            <div className="panel-header">
              <h3>
                <Eye size={17} className="text-emerald" /> Live Screen Feed
              </h3>
              <div className="header-actions">
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    checked={showMirrorHud}
                    onChange={(e) => setShowMirrorHud(e.target.checked)}
                  />
                  <span>HUD Overlay</span>
                </label>
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    checked={autoElixirEnabled}
                    onChange={(e) => setAutoElixirEnabled(e.target.checked)}
                  />
                  <span>Auto-Read Elixir</span>
                </label>
              </div>
            </div>

            <div className="video-stage">
              <video
                ref={videoRef}
                className={`live-video ${isCapturing ? 'visible' : 'hidden'}`}
                muted
                playsInline
              />
              <canvas ref={canvasRef} className="hidden-canvas" />

              {showMirrorHud && primary && (
                <div className="mirror-hud-overlay">
                  <div className="mirror-hud-top">
                    <span className={`priority-badge ${PRIORITY_CLASS[primary.priority]}`}>
                      #1 {primary.priority}
                    </span>
                    <span className="action-tag action-tag-sm">{primary.action}</span>
                    <span className="mirror-hud-conf">{primary.confidence}%</span>
                  </div>
                  <div className="mirror-hud-main">
                    {primary.cardId && CARD_MAP[primary.cardId] ? (
                      <span className="mirror-hud-elixir">{primary.elixirCost}</span>
                    ) : (
                      <Zap size={15} className="text-purple" />
                    )}
                    <strong className="mirror-hud-card">{primary.cardName}</strong>
                    <span className="mirror-hud-trade">{primary.elixirTradeNote}</span>
                  </div>
                  <div className="mirror-hud-place">
                    <strong>Place:</strong> {primary.placement}
                  </div>
                </div>
              )}

              {isCapturing && autoElixirEnabled && (
                <div
                  className="elixir-scan-guide"
                  style={{
                    top: `${barYPercent}%`,
                    left: `${barLeftPercent}%`,
                    width: `${Math.max(5, barRightPercent - barLeftPercent)}%`,
                  }}
                  title="Elixir Bar Scan Line"
                />
              )}

              {!isCapturing && (
                <div className="video-placeholder">
                  <MonitorSmartphone size={42} className="muted-icon" />
                  <h4>No Phone Window Connected</h4>
                  <p className="muted-text">
                    1. Mirror your iPhone (AirPlay via LetsView / 5KPlayer / LonelyScreen) or Android (scrcpy / Phone Link) to Windows.<br />
                    2. Click <strong>Select Phone Window</strong> above and pick that mirrored window.
                  </p>
                </div>
              )}
            </div>

            <div className="calibration-box">
              <div className="panel-header" style={{ marginBottom: 8 }}>
                <h4 style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem' }}>
                  <Sliders size={14} className="text-purple" /> Elixir Bar Calibration
                </h4>
                <span className="text-purple" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                  {detectedElixir !== null ? `Detected: ${detectedElixir.toFixed(1)} Elixir` : `Manual: ${matchState.playerElixir.toFixed(1)}`}
                </span>
              </div>
              <div className="calibration-sliders">
                <label>
                  <span>Vertical Position ({barYPercent}%)</span>
                  <input
                    type="range"
                    min={75}
                    max={98}
                    value={barYPercent}
                    onChange={(e) => setBarYPercent(Number(e.target.value))}
                    className="range-slider"
                  />
                </label>
                <label>
                  <span>Left Edge ({barLeftPercent}%)</span>
                  <input
                    type="range"
                    min={5}
                    max={45}
                    value={barLeftPercent}
                    onChange={(e) => setBarLeftPercent(Number(e.target.value))}
                    className="range-slider"
                  />
                </label>
                <label>
                  <span>Right Edge ({barRightPercent}%)</span>
                  <input
                    type="range"
                    min={55}
                    max={98}
                    value={barRightPercent}
                    onChange={(e) => setBarRightPercent(Number(e.target.value))}
                    className="range-slider"
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Active Deck Quick-View */}
          <section className="panel">
            <div className="panel-header">
              <h3>
                <Swords size={17} className="text-emerald" /> Your Deck (Highlighted = #1 Next Best Move)
              </h3>
              <span className="muted-text">
                You {matchState.playerElixir.toFixed(1)} vs Opp ~{matchState.opponentElixir.toFixed(1)}
              </span>
            </div>
            <div className="deck-grid-4">
              {playerDeckCards.map((card) => (
                <CardBadge
                  key={card.id}
                  card={card}
                  compact
                  highlighted={primary?.cardId === card.id}
                  dimmed={card.elixir > matchState.playerElixir}
                  onClick={() => {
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
          </section>
        </div>

        {/* Right: Full Next Best Move + Counter + Alternatives + 1-Tap Opponent Logger */}
        <div className="right-column">
          <section className="panel">
            <div className="panel-header">
              <h3>
                <Activity size={18} className="text-cyan" /> Next Best Move &amp; Strategy
              </h3>
              <div className="header-actions">
                <span className="phase-pill">
                  <Zap size={14} /> {analysis.elixirPhase}
                </span>
                <span className={`priority-badge ${PRIORITY_CLASS[analysis.threatLevel]}`}>
                  THREAT: {analysis.threatLevel}
                </span>
              </div>
            </div>

            <div className="situation-summary">{analysis.summary}</div>

            {primary && (
              <div className="primary-rec-card">
                <div className="rec-top-row">
                  <div className="rec-title-group">
                    <span className={`priority-badge ${PRIORITY_CLASS[primary.priority]}`}>
                      #1 {primary.priority}
                    </span>
                    <span className="action-tag">{primary.action}</span>
                  </div>
                  <span className="confidence-pill">{primary.confidence}% Confidence</span>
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

          <section className="panel">
            <div className="panel-header">
              <h3>Quick-Log Opponent Card</h3>
              {matchState.opponentLastCardId && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onChangeState({ ...matchState, opponentLastCardId: null })}
                >
                  Clear Threat
                </button>
              )}
            </div>

            <input
              type="text"
              className="input-text"
              placeholder="Type card name as soon as opponent drops it..."
              value={quickFilter}
              onChange={(e) => setQuickFilter(e.target.value)}
            />

            <div className="opp-picker-grid">
              {quickCards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  className={`mini-card-chip ${matchState.opponentLastCardId === card.id ? 'tracked' : ''}`}
                  onClick={() => logOpponentPlay(card.id)}
                >
                  <span className="chip-elixir">{card.elixir}</span>
                  <span>{card.name}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
