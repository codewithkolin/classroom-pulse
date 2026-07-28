import { motion } from 'framer-motion';
import type { EmotionDistribution, EmotionLabel } from '../types/engagement';
import { EMOTION_LABELS } from '../types/engagement';

const EMOTION_EMOJI: Record<EmotionLabel, string> = {
  neutral: '😐',
  happy: '😊',
  sad: '😢',
  angry: '😠',
  fearful: '😨',
  disgusted: '🤢',
  surprised: '😲',
};

const EMOTION_COLORS: Record<EmotionLabel, string> = {
  neutral: '#94a3b8',
  happy: '#22c55e',
  sad: '#3b82f6',
  angry: '#ef4444',
  fearful: '#a855f7',
  disgusted: '#84cc16',
  surprised: '#f59e0b',
};

interface EmotionPanelProps {
  emotions: EmotionDistribution;
  dominantEmotion: EmotionLabel;
  ready: boolean;
  source: 'cnn' | 'heuristic' | 'none';
  faceCount: number;
}

export function EmotionPanel({
  emotions,
  dominantEmotion,
  ready,
  source,
  faceCount,
}: EmotionPanelProps) {
  return (
    <div className="panel emotion-panel">
      <div className="panel-header">
        <span className="panel-icon">{EMOTION_EMOJI[dominantEmotion]}</span>
        <div>
          <h3>Emotion Engine</h3>
          <p>CNN-powered facial expression recognition</p>
        </div>
        <span className="cnn-badge">{ready ? 'Powered by CNN' : 'Loading CNN...'}</span>
      </div>

      <motion.div
        className="dominant-emotion"
        key={dominantEmotion}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <span className="dominant-emoji">{EMOTION_EMOJI[dominantEmotion]}</span>
        <div>
          <div className="dominant-label">{dominantEmotion}</div>
          <div className="dominant-meta">
            {source === 'cnn'
              ? `${faceCount} face${faceCount !== 1 ? 's' : ''} · FaceExpressionNet`
              : source === 'heuristic'
                ? 'Heuristic fallback (no CNN face)'
                : 'Waiting for faces...'}
          </div>
        </div>
      </motion.div>

      <div className="emotion-bars">
        {EMOTION_LABELS.map((label) => (
          <div key={label} className="emotion-row">
            <span className="emotion-name">
              {EMOTION_EMOJI[label]} {label}
            </span>
            <div className="emotion-bar-track">
              <motion.div
                className="emotion-bar-fill"
                style={{ backgroundColor: EMOTION_COLORS[label] }}
                animate={{ width: `${emotions[label] * 100}%` }}
                transition={{ duration: 0.4 }}
              />
            </div>
            <span className="emotion-pct">{Math.round(emotions[label] * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
