export type EmotionLabel =
  | 'neutral'
  | 'happy'
  | 'sad'
  | 'angry'
  | 'fearful'
  | 'disgusted'
  | 'surprised';

export interface EmotionDistribution {
  neutral: number;
  happy: number;
  sad: number;
  angry: number;
  fearful: number;
  disgusted: number;
  surprised: number;
}

export const EMOTION_LABELS: EmotionLabel[] = [
  'neutral',
  'happy',
  'sad',
  'angry',
  'fearful',
  'disgusted',
  'surprised',
];

export interface EngagementSnapshot {
  timestamp: number;
  attention: number;
  energy: number;
  confusion: number;
  facesDetected: number;
  audioLevel: number;
  isSpeaking: boolean;
  emotions: EmotionDistribution | null;
  dominantEmotion: EmotionLabel | null;
  blinks: number;
  yawns: number;
  lookAways: number;
  focusScore: number;
}

export type WeatherType = 'sunny' | 'partly-cloudy' | 'fog' | 'storm' | 'drizzle' | 'aurora';

export interface WeatherState {
  type: WeatherType;
  label: string;
  description: string;
  intensity: number;
}

export interface ConstellationNode {
  id: number;
  x: number;
  y: number;
  brightness: number;
  pulse: number;
  label: string;
}

export interface SessionDNA {
  points: { attention: number; energy: number; t: number }[];
  signature: string;
  peakMoment: string;
  avgEngagement: number;
  confusionEvents: number;
  totalBlinks: number;
  totalYawns: number;
  totalLookAways: number;
  avgFocusScore: number;
}

export interface ContagionLink {
  from: number;
  to: number;
  strength: number;
}

export interface EmotionMetrics {
  emotions: EmotionDistribution;
  dominantEmotion: EmotionLabel;
  faceCount: number;
  ready: boolean;
  source: 'cnn' | 'heuristic' | 'none';
}

export const EMPTY_EMOTIONS: EmotionDistribution = {
  neutral: 1,
  happy: 0,
  sad: 0,
  angry: 0,
  fearful: 0,
  disgusted: 0,
  surprised: 0,
};
