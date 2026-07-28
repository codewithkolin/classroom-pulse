import { useCallback, useEffect, useRef, useState } from 'react';
import * as faceapi from '@vladmandic/face-api';
import type { EmotionDistribution, EmotionLabel, EmotionMetrics } from '../types/engagement';
import { EMPTY_EMOTIONS } from '../types/engagement';

const MODEL_URL = '/models';
const ANALYSIS_INTERVAL_MS = 500; // ~2 fps

function averageExpressions(
  detections: faceapi.WithFaceExpressions<faceapi.WithFaceDetection<{}>>[]
): EmotionDistribution {
  if (detections.length === 0) return EMPTY_EMOTIONS;

  const sum: EmotionDistribution = {
    neutral: 0,
    happy: 0,
    sad: 0,
    angry: 0,
    fearful: 0,
    disgusted: 0,
    surprised: 0,
  };

  for (const det of detections) {
    const e = det.expressions;
    sum.neutral += e.neutral;
    sum.happy += e.happy;
    sum.sad += e.sad;
    sum.angry += e.angry;
    sum.fearful += e.fearful;
    sum.disgusted += e.disgusted;
    sum.surprised += e.surprised;
  }

  const n = detections.length;
  return {
    neutral: sum.neutral / n,
    happy: sum.happy / n,
    sad: sum.sad / n,
    angry: sum.angry / n,
    fearful: sum.fearful / n,
    disgusted: sum.disgusted / n,
    surprised: sum.surprised / n,
  };
}

function getDominantEmotion(emotions: EmotionDistribution): EmotionLabel {
  let best: EmotionLabel = 'neutral';
  let bestVal = -1;
  (Object.entries(emotions) as [EmotionLabel, number][]).forEach(([label, val]) => {
    if (val > bestVal) {
      bestVal = val;
      best = label;
    }
  });
  return best;
}

export function useEmotionAnalysis(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  active: boolean
) {
  const [metrics, setMetrics] = useState<EmotionMetrics>({
    emotions: EMPTY_EMOTIONS,
    dominantEmotion: 'neutral',
    faceCount: 0,
    ready: false,
    source: 'none',
  });
  const [error, setError] = useState<string | null>(null);
  const readyRef = useRef(false);
  const intervalRef = useRef<number>(0);

  useEffect(() => {
    let cancelled = false;

    async function loadModels() {
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
        ]);
        if (!cancelled) {
          readyRef.current = true;
          setMetrics((prev) => ({ ...prev, ready: true }));
        }
      } catch {
        if (!cancelled) setError('Could not load CNN emotion models');
      }
    }

    loadModels();
    return () => {
      cancelled = true;
    };
  }, []);

  const analyze = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !readyRef.current || video.readyState < 2) return;

    try {
      const detections = await faceapi
        .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.4 }))
        .withFaceExpressions();

      const emotions = averageExpressions(detections);
      const dominantEmotion = getDominantEmotion(emotions);

      setMetrics({
        emotions,
        dominantEmotion,
        faceCount: detections.length,
        ready: true,
        source: detections.length > 0 ? 'cnn' : 'none',
      });
    } catch {
      /* skip frame on inference error */
    }
  }, [videoRef]);

  useEffect(() => {
    if (!active || !metrics.ready) return;

    intervalRef.current = window.setInterval(() => {
      void analyze();
    }, ANALYSIS_INTERVAL_MS);

    return () => clearInterval(intervalRef.current);
  }, [active, metrics.ready, analyze]);

  return { metrics, error };
}
