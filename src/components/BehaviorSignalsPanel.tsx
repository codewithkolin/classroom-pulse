import { motion, AnimatePresence } from 'framer-motion';
import type { BehaviorCounts, BehaviorEventType } from '../types/behavior';

const EVENT_META: Record<
  BehaviorEventType,
  { emoji: string; label: string; color: string; desc: string }
> = {
  blink: {
    emoji: '👁️',
    label: 'Blink',
    color: '#38bdf8',
    desc: 'Natural eye refresh — EAR drop detected',
  },
  yawn: {
    emoji: '🥱',
    label: 'Yawn',
    color: '#f59e0b',
    desc: 'Fatigue signal — mouth wide open (MAR spike)',
  },
  lookaway: {
    emoji: '👀',
    label: 'Look-away',
    color: '#ef4444',
    desc: 'Gaze left the screen — attention drift',
  },
};

interface BehaviorSignalsPanelProps {
  behavior: BehaviorCounts;
  active: boolean;
}

function FocusRing({ score }: { score: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 70 ? '#22c55e' : score >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div className="focus-ring-wrap">
      <svg width="130" height="130" viewBox="0 0 130 130">
        <circle
          cx="65"
          cy="65"
          r={radius}
          fill="none"
          stroke="rgba(148,163,184,0.12)"
          strokeWidth="8"
        />
        <motion.circle
          cx="65"
          cy="65"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          animate={{ strokeDashoffset: offset }}
          transform="rotate(-90 65 65)"
          transition={{ duration: 0.6 }}
        />
      </svg>
      <div className="focus-ring-label">
        <span className="focus-score">{score}</span>
        <span className="focus-caption">Focus</span>
      </div>
    </div>
  );
}

function CounterOrb({
  type,
  count,
  rate,
  pulse,
}: {
  type: BehaviorEventType;
  count: number;
  rate?: number;
  pulse: boolean;
}) {
  const meta = EVENT_META[type];

  return (
    <motion.div
      className="behavior-orb"
      animate={pulse ? { scale: [1, 1.08, 1], boxShadow: [`0 0 0 ${meta.color}00`, `0 0 24px ${meta.color}66`, `0 0 0 ${meta.color}00`] } : {}}
      transition={{ duration: 0.5 }}
      style={{ borderColor: `${meta.color}44` }}
    >
      <div className="orb-emoji">{meta.emoji}</div>
      <motion.div
        className="orb-count"
        key={count}
        initial={{ scale: 1.3, color: meta.color }}
        animate={{ scale: 1, color: '#e2e8f0' }}
        transition={{ duration: 0.35 }}
      >
        {count}
      </motion.div>
      <div className="orb-label">{meta.label}s</div>
      {rate !== undefined && (
        <div className="orb-rate">{rate}/min</div>
      )}
    </motion.div>
  );
}

export function BehaviorSignalsPanel({ behavior, active }: BehaviorSignalsPanelProps) {
  const lastType = behavior.lastEvent?.type ?? null;
  const isRecent = behavior.lastEvent && Date.now() - behavior.lastEvent.timestamp < 800;

  return (
    <div className="panel behavior-panel">
      <div className="panel-header">
        <span className="panel-icon">🛰️</span>
        <div>
          <h3>Behavior Signals</h3>
          <p>EAR blinks · MAR yawns · gaze look-aways</p>
        </div>
        <span className={`gaze-badge ${behavior.isLookingAtScreen ? 'on-screen' : 'off-screen'}`}>
          {behavior.isLookingAtScreen ? '● On Screen' : '○ Drifting'}
        </span>
      </div>

      <div className="behavior-grid">
        <FocusRing score={behavior.focusScore} />

        <div className="behavior-counters">
          <CounterOrb
            type="blink"
            count={behavior.blinks}
            rate={behavior.blinkRate}
            pulse={Boolean(isRecent && lastType === 'blink')}
          />
          <CounterOrb
            type="yawn"
            count={behavior.yawns}
            pulse={Boolean(isRecent && lastType === 'yawn')}
          />
          <CounterOrb
            type="lookaway"
            count={behavior.lookAways}
            pulse={Boolean(isRecent && lastType === 'lookaway')}
          />
        </div>
      </div>

      <div className="bio-gauges">
        <div className="bio-gauge">
          <label>Eye Openness (EAR)</label>
          <div className="bio-track">
            <motion.div
              className="bio-fill eye"
              animate={{ width: `${behavior.eyeOpenness * 100}%` }}
              transition={{ duration: 0.15 }}
            />
          </div>
        </div>
        <div className="bio-gauge">
          <label>Mouth Openness (MAR)</label>
          <div className="bio-track">
            <motion.div
              className="bio-fill mouth"
              animate={{ width: `${behavior.mouthOpenness * 100}%` }}
              transition={{ duration: 0.15 }}
            />
          </div>
        </div>
      </div>

      <div className="event-ticker">
        <span className="ticker-title">Live Event Stream</span>
        <div className="ticker-items">
          <AnimatePresence mode="popLayout">
            {!active || behavior.recentEvents.length === 0 ? (
              <motion.span
                key="idle"
                className="ticker-empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                Waiting for behavioral signals...
              </motion.span>
            ) : (
              behavior.recentEvents.map((evt) => {
                const meta = EVENT_META[evt.type];
                return (
                  <motion.div
                    key={evt.timestamp}
                    className="ticker-chip"
                    layout
                    initial={{ opacity: 0, x: -20, scale: 0.9 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    style={{ borderColor: `${meta.color}55`, background: `${meta.color}15` }}
                  >
                    <span>{meta.emoji}</span>
                    <span>{meta.label}</span>
                    <span className="ticker-desc">{meta.desc}</span>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
