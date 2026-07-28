import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CameraFeed } from './CameraFeed';
import { PulseMonitor } from './PulseMonitor';
import { CognitiveWeather } from './CognitiveWeather';
import { ConstellationMap } from './ConstellationMap';
import { ConfusionRadar } from './ConfusionRadar';
import { EngagementDNA } from './EngagementDNA';
import { BehaviorSignalsPanel } from './BehaviorSignalsPanel';
import { EmotionPanel } from './EmotionPanel';
import { useFaceAnalysis } from '../hooks/useFaceAnalysis';
import { useAudioAnalysis } from '../hooks/useAudioAnalysis';
import { useEmotionAnalysis } from '../hooks/useEmotionAnalysis';
import { useEngagementEngine } from '../hooks/useEngagementEngine';

export function LiveDashboard() {
  const [active, setActive] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  const { metrics: faceMetrics, ready: faceReady, error: faceError } = useFaceAnalysis(
    videoRef,
    active
  );
  const { metrics: audioMetrics, error: audioError } = useAudioAnalysis(active);
  const { metrics: emotionMetrics, error: emotionError } = useEmotionAnalysis(videoRef, active);
  const {
    history,
    weather,
    constellation,
    contagionLinks,
    sessionDNA,
    currentPulse,
    pulseWave,
    endSession,
    resetSession,
  } = useEngagementEngine(faceMetrics, audioMetrics, emotionMetrics, active);

  const pulseValue = currentPulse
    ? (currentPulse.attention + currentPulse.energy) / 2
    : 0;

  const emotionSource =
    emotionMetrics.source === 'cnn'
      ? 'cnn'
      : faceMetrics.faceCount > 0
        ? 'heuristic'
        : 'none';

  const handleStart = () => {
    setShowIntro(false);
    setActive(true);
    resetSession();
  };

  const handleEnd = () => {
    setActive(false);
    endSession();
  };

  return (
    <div className="dashboard">
      <AnimatePresence>
        {showIntro && (
          <motion.div
            className="intro-overlay"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="intro-content">
              <div className="intro-badge">AI · Computer Vision · Audio Intelligence</div>
              <h1>Classroom Pulse</h1>
              <p className="intro-tagline">
                The classroom is alive. We don&apos;t score students — we read the room&apos;s
                <em> cognitive weather</em>, track its <em>heartbeat</em>, and fingerprint each
                session&apos;s unique <em>DNA</em>.
              </p>
              <div className="intro-features">
                <div>💓 Class Pulse — live engagement waveform</div>
                <div>🌤️ Cognitive Weather — metaphorical climate map</div>
                <div>✨ Attention Constellation — learner energy graph</div>
                <div>📡 Confusion Radar — collective puzzlement detector</div>
                <div>🧬 Session DNA — unique class fingerprint</div>
                <div>🧠 Emotion Engine — CNN facial expression recognition</div>
                <div>🛰️ Behavior Signals — blinks, yawns, and look-away tracking</div>
              </div>
              <button className="btn-primary" onClick={handleStart}>
                Begin Session
              </button>
              <p className="intro-privacy">
                All processing runs locally in your browser. No data leaves your device.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="header">
        <div className="logo">
          <span className="logo-pulse" />
          Classroom Pulse
        </div>
        <div className="header-stats">
          {active && (
            <>
              <span className="stat">
                <span className="stat-dot live" /> Live
              </span>
              <span className="stat">👥 {faceMetrics.faceCount} detected</span>
              <span className="stat">🎯 {faceMetrics.behavior.focusScore}% focus</span>
              <span className="stat">{faceReady ? '👁️ Vision Ready' : '⏳ Loading Vision...'}</span>
              <span className="stat">{emotionMetrics.ready ? '🧠 CNN Ready' : '⏳ Loading CNN...'}</span>
            </>
          )}
        </div>
        <div className="header-actions">
          {!active ? (
            <button className="btn-primary" onClick={handleStart}>
              Start Session
            </button>
          ) : (
            <button className="btn-danger" onClick={handleEnd}>
              End Session
            </button>
          )}
        </div>
      </header>

      {(faceError || audioError || emotionError) && (
        <div className="error-banner">
          {faceError || audioError || emotionError} — grant camera/mic permissions to continue
        </div>
      )}

      <main className="grid">
        <div className="grid-row-top">
          <PulseMonitor
            wave={pulseWave}
            currentValue={pulseValue}
            active={active}
          />
          <CognitiveWeather weather={weather} />
        </div>

        <div className="grid-row-behavior">
          <BehaviorSignalsPanel behavior={faceMetrics.behavior} active={active} />
        </div>

        <div className="grid-row-emotion">
          <EmotionPanel
            emotions={emotionMetrics.emotions}
            dominantEmotion={emotionMetrics.dominantEmotion}
            ready={emotionMetrics.ready}
            source={emotionSource}
            faceCount={emotionMetrics.faceCount}
          />
        </div>

        <div className="grid-row-mid">
          <ConstellationMap nodes={constellation} links={contagionLinks} />
          <ConfusionRadar
            history={history}
            currentConfusion={currentPulse?.confusion ?? 0}
          />
          <div className="panel camera-panel">
            <div className="panel-header">
              <span className="panel-icon">📷</span>
              <div>
                <h3>Live Feed</h3>
                <p>Multi-face engagement tracking</p>
              </div>
            </div>
            <CameraFeed ref={videoRef} active={active} />
            <div className="feed-metrics">
              <div>
                <label>Attention</label>
                <div className="metric-bar">
                  <div className="metric-fill attention" style={{ width: `${faceMetrics.attention * 100}%` }} />
                </div>
              </div>
              <div>
                <label>Energy</label>
                <div className="metric-bar">
                  <div className="metric-fill energy" style={{ width: `${(faceMetrics.energy * 0.5 + audioMetrics.speechEnergy * 0.5) * 100}%` }} />
                </div>
              </div>
              <div>
                <label>Audio</label>
                <div className="metric-bar">
                  <div className="metric-fill audio" style={{ width: `${audioMetrics.level * 100}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <EngagementDNA dna={sessionDNA} />
      </main>
    </div>
  );
}
