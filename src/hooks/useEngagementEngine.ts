import { useEffect, useRef, useState } from 'react';
import type {
  EngagementSnapshot,
  SessionDNA,
  EmotionMetrics,
} from '../types/engagement';
import {
  generateDNASignature,
  emotionToConfusion,
  emotionAttentionBoost,
  emotionEnergyBoost,
  blendConfusion,
} from '../utils/engagementMetrics';
import type { FaceMetrics } from './useFaceAnalysis';
import type { AudioMetrics } from './useAudioAnalysis';
import { EMPTY_BEHAVIOR } from '../types/behavior';

const MAX_HISTORY = 600;
const TICK_MS = 250;

export function useEngagementEngine(
  faceMetrics: FaceMetrics,
  audioMetrics: AudioMetrics,
  emotionMetrics: EmotionMetrics,
  active: boolean
) {
  const [history, setHistory] = useState<EngagementSnapshot[]>([]);
  const [sessionDNA, setSessionDNA] = useState<SessionDNA | null>(null);
  const tickRef = useRef(0);
  const historyRef = useRef<EngagementSnapshot[]>([]);

  // Keep latest metrics in refs so the tick interval is NOT torn down
  // every time face/audio/emotion state updates (those update ~60fps).
  const faceRef = useRef(faceMetrics);
  const audioRef = useRef(audioMetrics);
  const emotionRef = useRef(emotionMetrics);
  faceRef.current = faceMetrics;
  audioRef.current = audioMetrics;
  emotionRef.current = emotionMetrics;

  useEffect(() => {
    if (!active) return;

    const interval = window.setInterval(() => {
      tickRef.current += 1;
      const face = faceRef.current;
      const audio = audioRef.current;
      const emotion = emotionRef.current;
      const behavior = face.behavior ?? EMPTY_BEHAVIOR;

      const cnnAvailable = emotion.source === 'cnn' && emotion.faceCount > 0;
      const cnnConfusion = emotionToConfusion(emotion.emotions);
      const confusion = blendConfusion(cnnConfusion, face.confusion, cnnAvailable);

      const presenceBoost = face.faceCount > 0 ? 0.25 : 0.1;
      const baseEnergy = Math.min(
        1,
        presenceBoost +
          face.energy * 0.45 +
          audio.speechEnergy * 0.45 +
          (audio.isSpeaking ? 0.2 : 0)
      );
      const energy = Math.min(
        1,
        baseEnergy + (cnnAvailable ? emotionEnergyBoost(emotion.emotions) : 0)
      );

      const baseAttention =
        face.faceCount > 0 ? face.attention : 0.35 + Math.sin(tickRef.current * 0.05) * 0.05;
      const focusPenalty = behavior.lookAways > 0 ? Math.min(0.2, behavior.lookAways * 0.01) : 0;
      const attention = Math.max(
        0,
        Math.min(
          1,
          baseAttention +
            (cnnAvailable ? emotionAttentionBoost(emotion.emotions) : 0) -
            focusPenalty +
            (behavior.isLookingAtScreen ? 0.05 : -0.08)
        )
      );

      const snapshot: EngagementSnapshot = {
        timestamp: Date.now(),
        attention,
        energy,
        confusion: Math.max(0.05, confusion),
        facesDetected: Math.max(face.faceCount, emotion.faceCount),
        audioLevel: audio.level,
        isSpeaking: audio.isSpeaking,
        emotions: cnnAvailable ? emotion.emotions : null,
        dominantEmotion: cnnAvailable ? emotion.dominantEmotion : null,
        blinks: behavior.blinks,
        yawns: behavior.yawns,
        lookAways: behavior.lookAways,
        focusScore: behavior.focusScore,
      };

      const nextHistory = [...historyRef.current, snapshot].slice(-MAX_HISTORY);
      historyRef.current = nextHistory;
      setHistory(nextHistory);
    }, TICK_MS);

    return () => clearInterval(interval);
  }, [active]);

  const endSession = () => {
    const hist = historyRef.current;
    if (hist.length > 0) {
      setSessionDNA(generateDNASignature(hist));
    }
  };

  const resetSession = () => {
    historyRef.current = [];
    setHistory([]);
    setSessionDNA(null);
    tickRef.current = 0;
  };

  const currentPulse = history.length > 0 ? history[history.length - 1] : null;

  return {
    history,
    sessionDNA,
    currentPulse,
    endSession,
    resetSession,
  };
}
