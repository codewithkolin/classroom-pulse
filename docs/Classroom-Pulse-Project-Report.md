---
pdf_options:
  format: A4
  margin: 22mm 20mm
  printBackground: true
stylesheet: ./report.css
body_class: report
---

# Classroom Pulse

## Project Report

**Tagline:** On-device AI that reads the room.  
**Summary:** A browser-only classroom engagement analyzer that fuses MediaPipe facial landmarks, a CNN emotion model, and speech-band audio into confusion radar, behavior signals, emotion panels, and a Session DNA fingerprint — without sending media off the device.

---

## 1. Abstract

Classroom Pulse is a single-page web application that estimates collective classroom engagement in real time. It captures webcam and microphone input in the browser, runs MediaPipe Face Landmarker and FaceExpressionNet (CNN) locally, analyzes speech-band energy with the Web Audio API, and fuses those signals every 250 milliseconds into attention, energy, and confusion metrics.

The UI focuses on actionable panels: an Emotion Engine (7-class CNN), Behavior Signals (blinks, yawns, look-aways), a Confusion Radar, a live camera feed with engagement bars, and Session DNA when the lecture ends.

There is no backend, database, or authentication. Emotion CNN weights are self-hosted under `public/models/`. Design priorities: privacy, college-demo readiness, and honest limitations (lighting, glasses, probabilistic emotions, class-level aggregation).

---

## 2. Introduction and Motivation

Teachers need a fast sense of whether the room is confused, fatigued, or focused — without uploading classroom video to a remote server.

Classroom Pulse reframes engagement as multimodal on-device sensing:

- **Emotion** — what affective state dominates?
- **Behavior** — blinks, yawns, and gaze drift as focus cues
- **Confusion** — when collective puzzlement rises
- **DNA** — a unique fingerprint of each session

This report documents objectives, architecture, AI pipelines, feature mapping, privacy, limitations, run instructions, and future work.

---

## 3. Objectives

1. Detect faces and head-pose cues in-browser with MediaPipe (up to 8 faces, 468 landmarks).
2. Classify facial emotion with a real CNN (FaceExpressionNet), not heuristics alone.
3. Track blinks (EAR), yawns (MAR), and look-aways from landmarks.
4. Estimate speech activity from microphone energy in the speech band (300–3400 Hz).
5. Fuse modalities into engagement snapshots at interactive rates (~4 Hz).
6. Keep all inference on-device for privacy and simple classroom demos.

---

## 4. Novelty

| Concept | Role |
|---------|------|
| Emotion Engine | Seven-class CNN probabilities with dominant emotion |
| Behavior Signals | Blink / yawn / look-away counts and focus score from EAR/MAR |
| Confusion Radar | Historical confusion as a sonar-style display |
| Session DNA | Double-helix path + hash signature after End Session |

These surfaces communicate *state of the room* rather than grading individuals.

---

## 5. Technology Stack

| Layer | Choice |
|-------|--------|
| UI | React 19, TypeScript, Vite 8 |
| Motion / canvas | Framer Motion; Canvas 2D panels |
| Face mesh | `@mediapipe/tasks-vision` Face Landmarker |
| Emotion CNN | `@vladmandic/face-api` TinyFaceDetector + FaceExpressionNet (TensorFlow.js) |
| Audio | Web Audio API `AnalyserNode` |
| Backend / DB / Auth | None |
| Weights | `public/models/` (self-hosted CNN) |

Runtime note: MediaPipe WASM and the Face Landmarker model may load from CDN / Google-hosted model URLs; emotion CNN weights are local.

---

## 6. System Architecture

### 6.1 High-level data flow

```
┌────────────────────────────────────────────────────────────┐
│                  LiveDashboard (orchestrator)              │
│             session active flag + videoRef                 │
└──────────┬──────────────────┬──────────────────┬───────────┘
           │                  │                  │
           ▼                  ▼                  ▼
    CameraFeed         useFaceAnalysis    useEmotionAnalysis
    getUserMedia       MediaPipe mesh     FaceExpressionNet
                       + behavior EAR/MAR   ~2 fps, 7 emotions
           │                  │                  │
           │                  │           useAudioAnalysis
           │                  │           speech band + VAD
           │                  │                  │
           └────────┬─────────┴──────────┬───────┘
                    ▼                    ▼
              useEngagementEngine (TICK_MS = 250)
                    │
                    ▼
         EngagementSnapshot history (max 600)
                    │
     ┌──────────────┼──────────────┬──────────────┐
     ▼              ▼              ▼              ▼
 EmotionPanel  BehaviorSignals  ConfusionRadar  EngagementDNA
                                      + CameraFeed
```

### 6.2 Module map

| Path | Responsibility |
|------|----------------|
| `src/App.tsx` | Renders `LiveDashboard` |
| `src/components/LiveDashboard.tsx` | Session lifecycle, layout, hooks → panels |
| `src/components/CameraFeed.tsx` | Webcam capture |
| `src/components/EmotionPanel.tsx` | Emotion bars + dominant label |
| `src/components/BehaviorSignalsPanel.tsx` | Blinks, yawns, look-aways, focus |
| `src/components/ConfusionRadar.tsx` | Sonar-style confusion history |
| `src/components/EngagementDNA.tsx` | Post-session helix + stats |
| `src/hooks/useFaceAnalysis.ts` | MediaPipe + behavior tracking |
| `src/hooks/useEmotionAnalysis.ts` | CNN load + inference loop |
| `src/hooks/useAudioAnalysis.ts` | Mic → speech energy / VAD |
| `src/hooks/useEngagementEngine.ts` | Fusion + history + DNA |
| `src/utils/engagementMetrics.ts` | Gaze, confusion, emotion mapping, DNA |
| `src/utils/behaviorMetrics.ts` | EAR, MAR, blink/yawn/look-away logic |
| `src/types/engagement.ts` | Core domain types |
| `src/types/behavior.ts` | Behavior tracker types |

---

## 7. AI and Signal Pipelines

### 7.1 MediaPipe Face Landmarker

- 468-point facial mesh per detected face (multi-face, capped for performance).
- **Gaze / attention:** head-pose proxy (`estimateGazeEngagement`).
- **Heuristic confusion (fallback):** brow–eye geometry and head tilt (`estimateConfusion`).
- **Energy:** landmark displacement between frames (`estimateEnergy`).
- **Behavior:** EAR for blinks; MAR for yawns; gaze thresholds for look-aways (`behaviorMetrics.ts`).

### 7.2 FaceExpressionNet CNN

- Library: `@vladmandic/face-api` on TensorFlow.js.
- Architecture: depthwise separable convolutions with densely connected blocks.
- Model size: ~310 KB expression weights; TinyFaceDetector for face boxes.
- Seven outputs: `neutral`, `happy`, `sad`, `angry`, `fearful`, `disgusted`, `surprised`.
- Inference throttled (~2 fps) alongside MediaPipe.

**Emotion → engagement mapping:**

- Confusion ≈ `0.35·fearful + 0.25·angry + 0.2·disgusted + 0.2·sad`
- Attention / energy boosts from capped `happy` / `surprised`
- When CNN faces are unavailable, `blendConfusion` falls back to the MediaPipe heuristic

### 7.3 Web Audio analysis

- Speech-like bands (~300–3400 Hz) for speech energy and voice activity detection.
- Feeds energy fusion in the engagement engine.

### 7.4 Fusion engine

`useEngagementEngine` runs on a 250 ms interval while the session is active:

1. Read latest face, emotion, and audio metrics from refs.
2. Compute confusion (CNN preferred), energy, and attention.
3. Append an `EngagementSnapshot` to history (capped at 600).
4. On **End Session**, `generateDNASignature(history)` produces signature, peak moment, averages, and behavior totals.

---

## 8. Feature Catalog (UI Mapping)

| Feature | Primary component | Driving data |
|---------|-------------------|--------------|
| Emotion Engine | `EmotionPanel.tsx` | CNN `EmotionMetrics` |
| Behavior Signals | `BehaviorSignalsPanel.tsx` | blinks, yawns, lookAways, focusScore |
| Confusion Radar | `ConfusionRadar.tsx` | confusion series in history |
| Session DNA | `EngagementDNA.tsx` | `sessionDNA` after end |
| Live camera | `CameraFeed.tsx` | video stream + live bars |

---

## 9. Domain Model (selected types)

`EngagementSnapshot` includes:

- `attention`, `energy`, `confusion` ∈ [0, 1]
- `facesDetected`, `audioLevel`, `isSpeaking`
- `emotions`, `dominantEmotion` (nullable if CNN inactive)
- `blinks`, `yawns`, `lookAways`, `focusScore`

Session DNA includes a string signature (e.g. `CP-……`), peak moment, average engagement, confusion-event count, and aggregated behavior stats.

---

## 10. Privacy Model

- Media stays in the browser; no application server receives video or audio.
- Emotion CNN weights are static assets from the same origin (`public/models/`).
- No user accounts; session history is in-memory React state only.
- Caveat: third-party WASM/model CDN fetches for MediaPipe may still occur unless fully vendored.

---

## 11. Limitations

1. Lighting and occlusion affect landmark quality and CNN emotions.
2. Glasses / face coverings can reduce accuracy.
3. Emotions are model probabilities, not ground truth.
4. Aggregation is class-level / few-face, not per-student grading.
5. Performance depends on device GPU/CPU; Chrome is recommended.
6. No long-term analytics store or export in the current build.

---

## 12. How to Run and Demonstrate

```bash
cd classroom-pulse
npm install
npm run dev
```

Open the printed local URL (typically `http://localhost:5173`) in Chrome. Grant camera and microphone permissions.

**Suggested demo script**

1. Begin Session; confirm Vision Ready / CNN Ready.
2. Smile → Emotion Engine shows `happy`.
3. Furrow brows / look puzzled → Confusion Radar spikes.
4. Blink / yawn / look away → Behavior Signals counters update.
5. End Session → inspect Session DNA helix and signature.

---

## 13. Future Work

- KPI analytics dashboard with PDF/CSV session export
- K-Means clustering for student grouping
- LSTM forecasting of engagement drop-offs
- Whisper-based question / speech understanding
- MediaPipe Pose for posture
- Multi-camera support for large halls

---

## 14. Conclusion

Classroom Pulse demonstrates multimodal, on-device AI for education: MediaPipe landmarks, a compact emotion CNN, and speech-band audio fused into engagement snapshots and surfaced through Emotion, Behavior, Confusion Radar, and Session DNA panels. The architecture stays small — hooks for sensing, a fusion engine, canvas visualizations — suitable as a college AI project that is technically substantive, demo-friendly, and honest about facial emotion recognition limits.

---

## Appendix A — Project Structure

```
classroom-pulse/
├── public/models/          # CNN weight files
├── docs/                   # Report + presentation
├── src/
│   ├── components/         # Dashboard panels
│   ├── hooks/              # Vision, emotion, audio, fusion
│   ├── utils/              # Metrics math
│   ├── types/              # TypeScript interfaces
│   ├── App.tsx
│   └── main.tsx
├── package.json
└── README.md
```

## Appendix B — Key Scripts

| Script | Command |
|--------|---------|
| Develop | `npm run dev` |
| Production build | `npm run build` |
| Preview build | `npm run preview` |

---

*Document generated from the Classroom Pulse codebase for class and teacher review.*
