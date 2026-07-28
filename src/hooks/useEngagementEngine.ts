import { useEffect, useRef, useState } from 'react';
import type {
  EngagementSnapshot,
  WeatherState,
  SessionDNA,
  ConstellationNode,
  ContagionLink,
  EmotionMetrics,
} from '../types/engagement';
import {
  computeWeather,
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
const TICK_MS = 250; // 4 updates/sec so pulse/weather feel live

export function useEngagementEngine(
  faceMetrics: FaceMetrics,
  audioMetrics: AudioMetrics,
  emotionMetrics: EmotionMetrics,
  active: boolean
) {
  const [history, setHistory] = useState<EngagementSnapshot[]>([]);
  const [weather, setWeather] = useState<WeatherState>({
    type: 'partly-cloudy',
    label: 'Standby',
    description: 'Start a session to read the room',
    intensity: 0,
  });
  const [constellation, setConstellation] = useState<ConstellationNode[]>([]);
  const [contagionLinks, setContagionLinks] = useState<ContagionLink[]>([]);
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

      // Baseline energy so the pulse moves even when sitting still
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

      const baseAttention = face.faceCount > 0 ? face.attention : 0.35 + Math.sin(tickRef.current * 0.05) * 0.05;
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
      setWeather(computeWeather(nextHistory));

      // Prefer real faces; always show at least 3 constellation stars for visual life
      const realFaces = Math.max(face.faceCount, emotion.faceCount);
      const faceCount = Math.max(realFaces, 3);
      const nodes: ConstellationNode[] = Array.from({ length: Math.min(faceCount, 8) }, (_, i) => {
        const angle = (i / faceCount) * Math.PI * 2 + tickRef.current * 0.04;
        const radius = 0.32 + Math.sin(tickRef.current * 0.08 + i) * 0.1;
        const starAttention = i < realFaces || realFaces === 0 ? attention : attention * 0.55;
        return {
          id: i,
          x: 0.5 + Math.cos(angle) * radius,
          y: 0.5 + Math.sin(angle) * radius,
          brightness: Math.max(0.25, starAttention * (0.7 + Math.sin(tickRef.current * 0.12 + i * 1.5) * 0.3)),
          pulse: energy,
          label: i < realFaces || realFaces === 0 ? `S${i + 1}` : `~${i + 1}`,
        };
      });
      setConstellation(nodes);

      const links: ContagionLink[] = [];
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dist = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
          if (dist < 0.65) {
            links.push({
              from: i,
              to: j,
              strength: Math.max(0.15, energy * (1 - dist) * 0.9),
            });
          }
        }
      }
      setContagionLinks(links);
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
    setConstellation([]);
    setContagionLinks([]);
    tickRef.current = 0;
    setWeather({
      type: 'partly-cloudy',
      label: 'Calibrating...',
      description: 'Gathering classroom signals',
      intensity: 0.3,
    });
  };

  const currentPulse = history.length > 0 ? history[history.length - 1] : null;
  const pulseWave = history.slice(-120).map((h) => (h.attention + h.energy) / 2);

  return {
    history,
    weather,
    constellation,
    contagionLinks,
    sessionDNA,
    currentPulse,
    pulseWave,
    endSession,
    resetSession,
  };
}
