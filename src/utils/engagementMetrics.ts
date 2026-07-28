import type {
  EmotionDistribution,
  EngagementSnapshot,
  WeatherState,
  WeatherType,
  SessionDNA,
} from '../types/engagement';

export function computeWeather(history: EngagementSnapshot[]): WeatherState {
  if (history.length < 3) {
    return { type: 'partly-cloudy', label: 'Calibrating...', description: 'Gathering classroom signals', intensity: 0.3 };
  }

  const recent = history.slice(-30);
  const avgAttention = recent.reduce((s, h) => s + h.attention, 0) / recent.length;
  const avgEnergy = recent.reduce((s, h) => s + h.energy, 0) / recent.length;
  const avgConfusion = recent.reduce((s, h) => s + h.confusion, 0) / recent.length;
  const speakingRatio = recent.filter((h) => h.isSpeaking).length / recent.length;

  let type: WeatherType;
  let label: string;
  let description: string;
  let intensity: number;

  if (avgConfusion > 0.65 && avgEnergy < 0.4) {
    type = 'fog';
    label = 'Confusion Fog';
    description = 'Collective puzzlement detected — consider re-explaining';
    intensity = avgConfusion;
  } else if (avgEnergy > 0.7 && speakingRatio > 0.5) {
    type = 'storm';
    label = 'Discussion Storm';
    description = 'High-energy debate — ideas are colliding!';
    intensity = avgEnergy;
  } else if (avgAttention > 0.75 && avgEnergy > 0.6) {
    type = 'aurora';
    label = 'Aurora Flow';
    description = 'Peak flow state — class is fully absorbed';
    intensity = (avgAttention + avgEnergy) / 2;
  } else if (avgAttention > 0.6 && avgConfusion < 0.3) {
    type = 'sunny';
    label = 'Clear Skies';
    description = 'Strong focus with low confusion';
    intensity = avgAttention;
  } else if (avgAttention < 0.4 && avgEnergy < 0.3) {
    type = 'drizzle';
    label = 'Passive Drizzle';
    description = 'Low activity — students may be drifting';
    intensity = 1 - avgAttention;
  } else {
    type = 'partly-cloudy';
    label = 'Partly Engaged';
    description = 'Mixed signals — some tuning in, some tuning out';
    intensity = 0.5;
  }

  return { type, label, description, intensity };
}

export function generateDNASignature(history: EngagementSnapshot[]): SessionDNA {
  const points = history.map((h, i) => ({
    attention: h.attention,
    energy: h.energy,
    t: i / Math.max(history.length - 1, 1),
  }));

  const avgEngagement =
    history.length > 0
      ? history.reduce((s, h) => s + (h.attention + h.energy) / 2, 0) / history.length
      : 0;

  const confusionEvents = history.filter((h) => h.confusion > 0.6).length;

  let peakIdx = 0;
  let peakVal = 0;
  history.forEach((h, i) => {
    const v = (h.attention + h.energy) / 2;
    if (v > peakVal) {
      peakVal = v;
      peakIdx = i;
    }
  });

  const peakMin = Math.floor(peakIdx / 60);
  const peakSec = peakIdx % 60;
  const peakMoment = `${peakMin}:${peakSec.toString().padStart(2, '0')}`;

  const hash = history
    .filter((_, i) => i % 5 === 0)
    .map((h) => Math.round(h.attention * 9))
    .join('');
  const signature = `CP-${hash.slice(0, 8).padEnd(8, '0')}-${Math.round(avgEngagement * 100)}`;

  const last = history[history.length - 1];
  const totalBlinks = last?.blinks ?? 0;
  const totalYawns = last?.yawns ?? 0;
  const totalLookAways = last?.lookAways ?? 0;
  const avgFocusScore =
    history.length > 0
      ? Math.round(history.reduce((s, h) => s + h.focusScore, 0) / history.length)
      : 100;

  return {
    points,
    signature,
    peakMoment,
    avgEngagement,
    confusionEvents,
    totalBlinks,
    totalYawns,
    totalLookAways,
    avgFocusScore,
  };
}

export function estimateGazeEngagement(landmarks: { x: number; y: number; z?: number }[]): number {
  if (landmarks.length < 468) return 0.5;

  const nose = landmarks[1];
  const leftEye = landmarks[33];
  const rightEye = landmarks[263];
  const chin = landmarks[152];
  const forehead = landmarks[10];

  const eyeMidX = (leftEye.x + rightEye.x) / 2;
  const eyeMidY = (leftEye.y + rightEye.y) / 2;
  const faceHeight = Math.abs(chin.y - forehead.y) || 0.01;
  const yaw = Math.abs(nose.x - eyeMidX) / faceHeight;
  const pitch = Math.abs(nose.y - eyeMidY) / faceHeight;

  const gazeScore = Math.max(0, 1 - (yaw * 3 + pitch * 2));
  return Math.min(1, gazeScore);
}

export function estimateConfusion(landmarks: { x: number; y: number }[]): number {
  if (landmarks.length < 468) return 0;

  const leftBrow = landmarks[70];
  const rightBrow = landmarks[300];
  const leftEyeTop = landmarks[159];
  const rightEyeTop = landmarks[386];

  const browRaise =
    ((leftEyeTop.y - leftBrow.y) + (rightEyeTop.y - rightBrow.y)) / 2;
  const headTilt = Math.abs(landmarks[234].y - landmarks[454].y);

  const confusion = Math.max(0, Math.min(1, (0.15 - browRaise) * 4 + headTilt * 2));
  return confusion;
}

/**
 * Map CNN emotion probabilities to a confusion score.
 * Negative emotions weighted higher than neutral/happy.
 */
export function emotionToConfusion(emotions: EmotionDistribution): number {
  return Math.min(
    1,
    emotions.fearful * 0.35 +
      emotions.angry * 0.25 +
      emotions.disgusted * 0.2 +
      emotions.sad * 0.2
  );
}

/** Positive emotions boost attention slightly. */
export function emotionAttentionBoost(emotions: EmotionDistribution): number {
  return Math.min(0.15, emotions.happy * 0.1 + emotions.surprised * 0.05);
}

/** Happy/surprised emotions add energy. */
export function emotionEnergyBoost(emotions: EmotionDistribution): number {
  return Math.min(0.2, emotions.happy * 0.12 + emotions.surprised * 0.08);
}

export function blendConfusion(
  cnnConfusion: number,
  heuristicConfusion: number,
  cnnAvailable: boolean
): number {
  if (cnnAvailable) return cnnConfusion;
  return heuristicConfusion;
}

export function estimateEnergy(
  prevLandmarks: { x: number; y: number }[] | null,
  currLandmarks: { x: number; y: number }[]
): number {
  if (!prevLandmarks || prevLandmarks.length < 468) return 0.3;

  let movement = 0;
  const sampleIndices = [1, 33, 61, 152, 263, 291];
  for (const i of sampleIndices) {
    const dx = currLandmarks[i].x - prevLandmarks[i].x;
    const dy = currLandmarks[i].y - prevLandmarks[i].y;
    movement += Math.sqrt(dx * dx + dy * dy);
  }
  return Math.min(1, movement * 15);
}
