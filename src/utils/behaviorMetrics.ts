import type { BehaviorEvent, FaceTrackerState } from '../types/behavior';
import { estimateGazeEngagement } from './engagementMetrics';

const LEFT_EYE = [33, 160, 158, 133, 153, 144];
const RIGHT_EYE = [362, 385, 387, 263, 373, 380];

const EAR_BLINK_THRESHOLD = 0.21;
const MAR_YAWN_THRESHOLD = 0.42;
const YAWN_MIN_FRAMES = 12;
const GAZE_AWAY_THRESHOLD = 0.38;
const GAZE_ON_THRESHOLD = 0.48;
const LOOKAWAY_COOLDOWN_MS = 1200;

function landmarkDist(
  a: { x: number; y: number },
  b: { x: number; y: number }
): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Eye Aspect Ratio — drops when eyes close (blink). */
export function computeEAR(landmarks: { x: number; y: number }[]): number {
  if (landmarks.length < 468) return 0.3;

  function ear(indices: number[]): number {
    const pts = indices.map((i) => landmarks[i]);
    const vertical1 = landmarkDist(pts[1], pts[5]);
    const vertical2 = landmarkDist(pts[2], pts[4]);
    const horizontal = landmarkDist(pts[0], pts[3]) || 0.001;
    return (vertical1 + vertical2) / (2 * horizontal);
  }

  return (ear(LEFT_EYE) + ear(RIGHT_EYE)) / 2;
}

/** Mouth Aspect Ratio — rises when mouth opens wide (yawn). */
export function computeMAR(landmarks: { x: number; y: number }[]): number {
  if (landmarks.length < 468) return 0;

  const upperLip = landmarks[13];
  const lowerLip = landmarks[14];
  const leftCorner = landmarks[61];
  const rightCorner = landmarks[291];

  const vertical = landmarkDist(upperLip, lowerLip);
  const horizontal = landmarkDist(leftCorner, rightCorner) || 0.001;
  return vertical / horizontal;
}

export interface BehaviorFrameResult {
  blinked: boolean;
  yawned: boolean;
  lookedAway: boolean;
  ear: number;
  mar: number;
  gaze: number;
  isLookingAtScreen: boolean;
}

export function analyzeBehaviorFrame(
  landmarks: { x: number; y: number }[],
  tracker: FaceTrackerState,
  now: number
): BehaviorFrameResult {
  const ear = computeEAR(landmarks);
  const mar = computeMAR(landmarks);
  const gaze = estimateGazeEngagement(landmarks);
  const isLookingAtScreen = gaze >= GAZE_AWAY_THRESHOLD;

  let blinked = false;
  let yawned = false;
  let lookedAway = false;

  const eyesClosed = ear < EAR_BLINK_THRESHOLD;
  if (eyesClosed && !tracker.eyeClosed) {
    tracker.eyeClosed = true;
  } else if (!eyesClosed && tracker.eyeClosed) {
    tracker.eyeClosed = false;
    blinked = true;
  }

  if (mar >= MAR_YAWN_THRESHOLD) {
    tracker.yawnFrames += 1;
    if (tracker.yawnFrames >= YAWN_MIN_FRAMES) {
      tracker.wasYawning = true;
    }
  } else if (tracker.wasYawning) {
    tracker.wasYawning = false;
    tracker.yawnFrames = 0;
    yawned = true;
  } else {
    tracker.yawnFrames = 0;
  }

  if (isLookingAtScreen) {
    tracker.wasLooking = true;
  } else if (tracker.wasLooking && now - tracker.lastLookAwayAt > LOOKAWAY_COOLDOWN_MS) {
    tracker.wasLooking = false;
    tracker.lastLookAwayAt = now;
    lookedAway = true;
  } else if (!isLookingAtScreen && gaze < GAZE_ON_THRESHOLD) {
    tracker.wasLooking = false;
  }

  return { blinked, yawned, lookedAway, ear, mar, gaze, isLookingAtScreen };
}

export function computeFocusScore(lookAways: number, sessionSeconds: number): number {
  const rate = sessionSeconds > 0 ? lookAways / (sessionSeconds / 60) : 0;
  return Math.max(0, Math.round(100 - rate * 12));
}

export function computeBlinkRate(blinks: number, sessionSeconds: number): number {
  if (sessionSeconds <= 0) return 0;
  return Math.round((blinks / sessionSeconds) * 60);
}

export function pushBehaviorEvent(
  events: BehaviorEvent[],
  type: BehaviorEvent['type'],
  timestamp: number
): BehaviorEvent[] {
  const next = [{ type, timestamp }, ...events].slice(0, 8);
  return next;
}
