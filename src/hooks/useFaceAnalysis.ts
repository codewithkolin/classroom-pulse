import { useCallback, useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import {
  estimateConfusion,
  estimateEnergy,
  estimateGazeEngagement,
} from '../utils/engagementMetrics';
import {
  analyzeBehaviorFrame,
  computeBlinkRate,
  computeFocusScore,
  pushBehaviorEvent,
} from '../utils/behaviorMetrics';
import type { BehaviorCounts } from '../types/behavior';
import { EMPTY_BEHAVIOR, createFaceTrackerState } from '../types/behavior';

export interface FaceMetrics {
  attention: number;
  confusion: number;
  energy: number;
  faceCount: number;
  behavior: BehaviorCounts;
}

export function useFaceAnalysis(videoRef: React.RefObject<HTMLVideoElement | null>, active: boolean) {
  const [metrics, setMetrics] = useState<FaceMetrics>({
    attention: 0.5,
    confusion: 0,
    energy: 0.3,
    faceCount: 0,
    behavior: EMPTY_BEHAVIOR,
  });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const prevLandmarksRef = useRef<{ x: number; y: number }[][]>([]);
  const trackerRef = useRef(createFaceTrackerState());
  const countsRef = useRef({ blinks: 0, yawns: 0, lookAways: 0 });
  const eventsRef = useRef<BehaviorCounts['recentEvents']>([]);
  const sessionStartRef = useRef<number>(0);
  const lastEventRef = useRef<BehaviorCounts['lastEvent']>(null);
  const rafRef = useRef<number>(0);

  const resetBehavior = useCallback(() => {
    countsRef.current = { blinks: 0, yawns: 0, lookAways: 0 };
    eventsRef.current = [];
    lastEventRef.current = null;
    trackerRef.current = createFaceTrackerState();
    sessionStartRef.current = Date.now();
  }, []);

  useEffect(() => {
    if (active) {
      resetBehavior();
    }
  }, [active, resetBehavior]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
        );
        const modelPath =
          'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

        async function create(delegate: 'GPU' | 'CPU') {
          return FaceLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: modelPath, delegate },
            runningMode: 'VIDEO',
            numFaces: 8,
            outputFaceBlendshapes: false,
          });
        }

        let landmarker: FaceLandmarker;
        try {
          landmarker = await create('GPU');
        } catch {
          landmarker = await create('CPU');
        }

        if (!cancelled) {
          landmarkerRef.current = landmarker;
          setReady(true);
          setError(null);
        }
      } catch {
        if (!cancelled) setError('Could not load face analysis model');
      }
    }

    init();
    return () => {
      cancelled = true;
      landmarkerRef.current?.close();
    };
  }, []);

  const analyze = useCallback(() => {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;
    if (!video || !landmarker || video.readyState < 2 || video.videoWidth === 0) return;

    let faces;
    try {
      const results = landmarker.detectForVideo(video, performance.now());
      faces = results.faceLandmarks;
    } catch {
      return;
    }
    const now = Date.now();
    const sessionSeconds = Math.max(1, (now - sessionStartRef.current) / 1000);

    if (!faces || faces.length === 0) {
      setMetrics((prev) => ({
        ...prev,
        faceCount: 0,
        attention: Math.max(0.2, prev.attention * 0.95),
        behavior: {
          ...prev.behavior,
          isLookingAtScreen: false,
          focusScore: computeFocusScore(countsRef.current.lookAways, sessionSeconds),
        },
      }));
      return;
    }

    let totalAttention = 0;
    let totalConfusion = 0;
    let totalEnergy = 0;
    let totalEAR = 0;
    let totalMAR = 0;
    let anyLooking = false;

    faces.forEach((landmarks, i) => {
      totalAttention += estimateGazeEngagement(landmarks);
      totalConfusion += estimateConfusion(landmarks);
      totalEnergy += estimateEnergy(prevLandmarksRef.current[i] ?? null, landmarks);

      if (i === 0) {
        const behavior = analyzeBehaviorFrame(landmarks, trackerRef.current, now);
        totalEAR = behavior.ear;
        totalMAR = behavior.mar;
        anyLooking = behavior.isLookingAtScreen;

        if (behavior.blinked) {
          countsRef.current.blinks += 1;
          eventsRef.current = pushBehaviorEvent(eventsRef.current, 'blink', now);
          lastEventRef.current = { type: 'blink', timestamp: now };
        }
        if (behavior.yawned) {
          countsRef.current.yawns += 1;
          eventsRef.current = pushBehaviorEvent(eventsRef.current, 'yawn', now);
          lastEventRef.current = { type: 'yawn', timestamp: now };
        }
        if (behavior.lookedAway) {
          countsRef.current.lookAways += 1;
          eventsRef.current = pushBehaviorEvent(eventsRef.current, 'lookaway', now);
          lastEventRef.current = { type: 'lookaway', timestamp: now };
        }
      }
    });

    prevLandmarksRef.current = faces.map((f) => f.map((l) => ({ x: l.x, y: l.y })));

    const { blinks, yawns, lookAways } = countsRef.current;

    setMetrics({
      attention: totalAttention / faces.length,
      confusion: totalConfusion / faces.length,
      energy: totalEnergy / faces.length,
      faceCount: faces.length,
      behavior: {
        blinks,
        yawns,
        lookAways,
        blinkRate: computeBlinkRate(blinks, sessionSeconds),
        focusScore: computeFocusScore(lookAways, sessionSeconds),
        isLookingAtScreen: anyLooking,
        eyeOpenness: Math.min(1, totalEAR / 0.35),
        mouthOpenness: Math.min(1, totalMAR / 0.55),
        recentEvents: [...eventsRef.current],
        lastEvent: lastEventRef.current,
      },
    });
  }, [videoRef]);

  useEffect(() => {
    if (!active || !ready) return;

    const loop = () => {
      analyze();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [active, ready, analyze]);

  return { metrics, ready, error, resetBehavior };
}
