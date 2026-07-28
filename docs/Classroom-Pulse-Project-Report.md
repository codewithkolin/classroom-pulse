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

**Tagline:** The classroom is alive.  
**Summary:** An AI-powered, browser-only classroom engagement analyzer that fuses facial landmarks, a convolutional emotion model, and speech-band audio into live metaphors — pulse, weather, constellation, and session DNA — without sending media off the device.

---

## 1. Abstract

Classroom Pulse is a single-page web application that reads collective classroom engagement in real time. It captures webcam and microphone input in the browser, runs MediaPipe Face Landmarker and FaceExpressionNet (CNN) locally, analyzes speech-band energy with the Web Audio API, and fuses those signals every 250 milliseconds into attention, energy, and confusion metrics. Instead of presenting raw percentages alone, the UI visualizes the room as a living system: an EKG-style pulse, cognitive weather, an attention constellation, a confusion radar, behavior signals, and a Session DNA fingerprint when the session ends.

The system has no backend, database, or authentication. Model weights for the emotion CNN are self-hosted under `public/models/`. The design prioritizes privacy, demo-ability for college AI presentations, and honest limitations (lighting, glasses, probabilistic emotions, class-level aggregation).

---

## 2. Introduction and Motivation

Traditional engagement tools often reduce teaching to attendance tallies or per-student scores. Teachers need a faster, more intuitive sense of whether the *room* is confused, passive, or in flow — without uploading classroom video to a remote server.

Classroom Pulse reframes engagement as physiology and climate:

- **Pulse** — is the room “alive”?
- **Weather** — what is the cognitive climate right now?
- **Constellation** — how is energy shared across learners?
- **DNA** — what unique signature did this lecture leave?

This report documents objectives, architecture, AI pipelines, feature mapping to code, privacy, limitations, run instructions, and future work.

---

## 3. Objectives

1. Detect faces and head-pose cues in-browser with MediaPipe (up to 8 faces, 468 landmarks).
2. Classify facial emotion with a real CNN (FaceExpressionNet), not heuristics alone.
3. Estimate speech activity from microphone energy in the speech band (300–3400 Hz).
4. Fuse modalities into engagement snapshots at interactive rates (~4 Hz).
5. Present results through novel visualizations that support teaching decisions.
6. Keep all inference on-device for privacy and simple classroom demos.

---

## 4. Novelty

| Concept | Role |
|---------|------|
| Class Pulse | Live waveform of `(attention + energy) / 2` |
| Cognitive Weather | Maps recent averages to Fog, Storm, Aurora, Sunny, Drizzle, Partly Engaged |
| Emotion Engine | Seven-class CNN probabilities with dominant emotion |
| Attention Constellation | Learners as stars; proximity links as energy contagion |
| Confusion Radar | Historical confusion as a sonar-style display |
| Session DNA | Double-helix path + hash signature after End Session |
| Behavior Signals | Blink / yawn / look-away counts and focus score from EAR/MAR |

These metaphors are intentional HCI choices: they communicate *state of the room* rather than grading individuals.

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

Runtime network note: MediaPipe WASM and the Face Landmarker model may load from CDN / Google-hosted model URLs; emotion CNN weights are local.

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
 PulseMonitor  CognitiveWeather  Constellation  ConfusionRadar
 EmotionPanel  BehaviorSignals   CameraFeed     EngagementDNA
```

### 6.2 Module map

| Path | Responsibility |
|------|----------------|
| `src/App.tsx` | Renders `LiveDashboard` only (single view) |
| `src/components/LiveDashboard.tsx` | Session lifecycle, layout, wires hooks → panels |
| `src/components/CameraFeed.tsx` | Webcam capture into `video` element |
| `src/components/PulseMonitor.tsx` | EKG-style canvas waveform |
| `src/components/CognitiveWeather.tsx` | Weather metaphor UI |
| `src/components/EmotionPanel.tsx` | Emotion bars + dominant label |
| `src/components/ConstellationMap.tsx` | Stars and contagion links |
| `src/components/ConfusionRadar.tsx` | Sonar-style confusion history |
| `src/components/EngagementDNA.tsx` | Post-session helix + stats |
| `src/components/BehaviorSignalsPanel.tsx` | Blinks, yawns, look-aways, focus |
| `src/hooks/useFaceAnalysis.ts` | MediaPipe + behavior tracking |
| `src/hooks/useEmotionAnalysis.ts` | CNN load + inference loop |
| `src/hooks/useAudioAnalysis.ts` | Mic → speech energy / VAD |
| `src/hooks/useEngagementEngine.ts` | Fusion, weather, constellation, DNA |
| `src/utils/engagementMetrics.ts` | Gaze, confusion, emotion mapping, weather, DNA |
| `src/utils/behaviorMetrics.ts` | EAR, MAR, blink/yawn/look-away logic |
| `src/types/engagement.ts` | Core domain types |
| `src/types/behavior.ts` | Behavior tracker types |

---

## 7. AI and Signal Pipelines

### 7.1 MediaPipe Face Landmarker

- Produces a 468-point facial mesh per detected face (multi-face, capped for performance).
- **Gaze / attention:** head-pose proxy from nose vs eye midpoint (`estimateGazeEngagement`).
- **Heuristic confusion (fallback):** brow–eye geometry and head tilt (`estimateConfusion`).
- **Energy:** landmark displacement between frames (`estimateEnergy`).
- **Behavior:** Eye Aspect Ratio (EAR) for blinks; Mouth Aspect Ratio (MAR) for yawns; gaze thresholds for look-aways (`behaviorMetrics.ts`).

### 7.2 FaceExpressionNet CNN

- Library: `@vladmandic/face-api` on TensorFlow.js.
- Architecture characteristics: depthwise separable convolutions with densely connected blocks (compact enough for browsers).
- Model size: on the order of ~310 KB for expression weights; TinyFaceDetector used for face boxes.
- Outputs seven softmax-style probabilities: `neutral`, `happy`, `sad`, `angry`, `fearful`, `disgusted`, `surprised`.
- Inference is throttled (~2 fps) so MediaPipe can continue at higher frame rates.

**Emotion → engagement mapping** (`engagementMetrics.ts`):

- Confusion ≈ `0.35·fearful + 0.25·angry + 0.2·disgusted + 0.2·sad`
- Attention boost ≈ capped `happy` / `surprised` contribution
- Energy boost ≈ capped `happy` / `surprised` contribution

When CNN faces are unavailable, `blendConfusion` falls back to the MediaPipe heuristic.

### 7.3 Web Audio analysis

- `AnalyserNode` frequency data restricted to speech-like bands (approximately 300–3400 Hz).
- Speech energy and a speaking flag feed energy fusion and “Discussion Storm” weather.

### 7.4 Fusion engine

`useEngagementEngine` runs on a 250 ms interval while the session is active:

1. Read latest face, emotion, and audio metrics from refs (avoids tearing down the interval on every frame).
2. Compute **confusion** (CNN preferred).
3. Compute **energy** from presence, landmark motion, speech energy, speaking flag, and optional CNN boost.
4. Compute **attention** from gaze, CNN boost, look-away / screen-focus penalties.
5. Append an `EngagementSnapshot` to history (capped at 600 samples).
6. Update weather from recent history; rebuild constellation nodes and contagion links.
7. On **End Session**, `generateDNASignature(history)` produces signature string, peak moment, averages, and behavior totals.

Pulse wave for the UI is the last ~120 samples of `(attention + energy) / 2`.

### 7.5 Cognitive weather rules (summary)

Computed from a short recent window (last ~30 snapshots):

| Condition | Weather |
|-----------|---------|
| High confusion, low energy | Confusion Fog |
| High energy + frequent speaking | Discussion Storm |
| High attention + high energy | Aurora Flow |
| High attention, low confusion | Clear Skies |
| Low attention + low energy | Passive Drizzle |
| Otherwise | Partly Engaged |

---

## 8. Feature Catalog (UI Mapping)

| Feature | Primary component | Driving data |
|---------|-------------------|--------------|
| Class Pulse | `PulseMonitor.tsx` | `pulseWave` from engagement history |
| Cognitive Weather | `CognitiveWeather.tsx` | `weather` from `computeWeather` |
| Emotion Engine | `EmotionPanel.tsx` | `EmotionMetrics` from CNN hook |
| Attention Constellation | `ConstellationMap.tsx` | nodes + contagion links |
| Confusion Radar | `ConfusionRadar.tsx` | confusion series in history |
| Session DNA | `EngagementDNA.tsx` | `sessionDNA` after end |
| Behavior Signals | `BehaviorSignalsPanel.tsx` | blinks, yawns, lookAways, focusScore |
| Live camera | `CameraFeed.tsx` | video stream + live bars |

---

## 9. Domain Model (selected types)

Core snapshot fields (`EngagementSnapshot`):

- `attention`, `energy`, `confusion` ∈ [0, 1]
- `facesDetected`, `audioLevel`, `isSpeaking`
- `emotions`, `dominantEmotion` (nullable if CNN inactive)
- `blinks`, `yawns`, `lookAways`, `focusScore`

Session DNA includes a string signature (e.g. `CP-……`), peak moment, average engagement, confusion-event count, and aggregated behavior stats.

---

## 10. Privacy Model

- Media stays in the browser; there is no application server that receives video or audio.
- Emotion CNN weights are served as static assets from the same origin (`public/models/`).
- No user accounts, no persistence of session history beyond in-memory React state.
- Suitable for demos where institutional video upload would be undesirable.

Honest caveat: third-party WASM/model CDN fetches for MediaPipe may still occur unless fully vendored.

---

## 11. Limitations

1. **Lighting and occlusion** affect both landmark quality and CNN emotions.
2. **Glasses / face coverings** can reduce accuracy.
3. Emotions are **model probabilities**, not ground truth labels.
4. Aggregation is **class-level / few-face**, not a reliable per-student grading system.
5. Constellation “extra” stars may pad visuals when few faces are detected (demo liveliness).
6. Performance depends on device GPU/CPU; Chrome is recommended.
7. No long-term analytics store or export in the current build.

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
2. Smile → happy / sunny climate.
3. Furrow brows / look puzzled → confusion fog and radar spike.
4. Speak energetically with head motion → Discussion Storm and brighter links.
5. End Session → inspect Session DNA helix and signature.

For a room demo, aim the webcam at participants or use an external USB camera.

---

## 13. Future Work

From the project roadmap:

- KPI analytics dashboard with PDF/CSV session export
- K-Means clustering for richer constellation grouping
- LSTM forecasting of engagement drop-offs
- Whisper-based question / speech understanding
- MediaPipe Pose for posture
- Multi-camera support for large halls

---

## 14. Conclusion

Classroom Pulse demonstrates multimodal, on-device AI for education: MediaPipe landmarks, a compact emotion CNN, and speech-band audio fused into a single engagement stream and expressed through metaphors that teachers can act on. The architecture is intentionally small — hooks for sensing, a fusion engine, canvas visualizations — making it suitable as a college AI project that is both technically substantive and demo-friendly, while remaining honest about the limits of facial emotion recognition in the wild.

---

## Appendix A — Project Structure

```
classroom-pulse/
├── public/models/          # CNN weight files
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
