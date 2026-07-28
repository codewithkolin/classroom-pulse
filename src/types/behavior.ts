export type BehaviorEventType = 'blink' | 'yawn' | 'lookaway';

export interface BehaviorEvent {
  type: BehaviorEventType;
  timestamp: number;
}

export interface BehaviorCounts {
  blinks: number;
  yawns: number;
  lookAways: number;
  blinkRate: number;
  focusScore: number;
  isLookingAtScreen: boolean;
  eyeOpenness: number;
  mouthOpenness: number;
  recentEvents: BehaviorEvent[];
  lastEvent: BehaviorEvent | null;
}

export const EMPTY_BEHAVIOR: BehaviorCounts = {
  blinks: 0,
  yawns: 0,
  lookAways: 0,
  blinkRate: 0,
  focusScore: 100,
  isLookingAtScreen: true,
  eyeOpenness: 1,
  mouthOpenness: 0,
  recentEvents: [],
  lastEvent: null,
};

export interface FaceTrackerState {
  eyeClosed: boolean;
  yawnFrames: number;
  wasYawning: boolean;
  wasLooking: boolean;
  lastLookAwayAt: number;
}

export function createFaceTrackerState(): FaceTrackerState {
  return {
    eyeClosed: false,
    yawnFrames: 0,
    wasYawning: false,
    wasLooking: true,
    lastLookAwayAt: 0,
  };
}
