# Classroom Pulse

**The classroom is alive.** An AI-powered engagement analyzer that treats your classroom as a living organism — not a spreadsheet of attendance scores.

Built for college AI projects. Runs entirely in the browser. No server. No data leaves the device.

---

## What Makes This Different

Most "engagement analyzers" show boring percentage bars. **Classroom Pulse** introduces six novel concepts:

| Feature | What It Does | Why It's Unique |
|---------|-------------|-----------------|
| **Class Pulse** | EKG-style live waveform of classroom energy | Feels like monitoring a heartbeat, not a grade |
| **Cognitive Weather** | Maps engagement to weather metaphors (Fog = confusion, Aurora = flow state) | Teachers instantly *feel* the room's climate |
| **Emotion Engine** | CNN classifies 7 facial emotions in real-time | Real trained model, not hand-tuned rules |
| **Attention Constellation** | Each learner is a star; lines show energy contagion | Visualizes social engagement dynamics |
| **Confusion Radar** | Sonar-style detector for collective puzzlement | Alerts when the *whole class* is lost |
| **Session DNA** | Unique double-helix fingerprint per lecture | Every class session has a genetic signature |

---

## Tech Stack

- **React + TypeScript + Vite** — fast modern frontend
- **MediaPipe Face Landmarker** — 468-point facial mesh, multi-face (up to 8), GPU in-browser
- **@vladmandic/face-api (FaceExpressionNet)** — CNN emotion classifier (~310 KB), TensorFlow.js
- **Web Audio API** — speech band energy analysis for voice activity
- **Canvas + Framer Motion** — real-time visualizations
- **Privacy-first** — all ML inference happens locally via WebAssembly

---

## Quick Start

```bash
cd classroom-pulse
npm install
npm run dev
```

Open `http://localhost:5173` in Chrome (recommended). Grant camera and microphone permissions when prompted.

CNN model weights are served from `public/models/` (tinyFaceDetector + faceExpressionNet).

### Demo Tips for Your Presentation

1. **Start solo** — sit in front of the camera, smile → Emotion Engine shows `happy`, weather turns "Sunny"
2. **Simulate confusion** — furrow brows, look puzzled → CNN detects `fearful`/`sad`, Confusion Radar spikes, weather turns "Fog"
3. **Simulate discussion** — talk energetically, move your head → "Discussion Storm" weather, constellation links light up
4. **End session** — click "End Session" to reveal the Session DNA helix with your unique signature

For a classroom demo, point a laptop webcam at the audience or use a USB camera facing the class.

---

## How the AI Works

### CNN Emotion Recognition (FaceExpressionNet)

The **Emotion Engine** uses a real Convolutional Neural Network:

- **Library**: `@vladmandic/face-api` (TensorFlow.js)
- **Architecture**: Depthwise separable convolutions + densely connected blocks
- **Model size**: ~310 KB (face_expression_model.bin)
- **Output**: 7 emotion probabilities — `neutral`, `happy`, `sad`, `angry`, `fearful`, `disgusted`, `surprised`
- **Inference**: Throttled to ~2 fps alongside MediaPipe to stay performant

**Emotion → Engagement mapping:**
- **Confusion** = weighted sum of `fearful + angry + disgusted + sad`
- **Attention boost** = `happy + surprised`
- **Energy boost** = `happy + surprised`

When CNN faces are unavailable, the system falls back to MediaPipe heuristic confusion (brow position + head tilt).

### Face Analysis (MediaPipe)

- **Gaze estimation** — head pose from 468 landmarks
- **Heuristic confusion** — fallback when CNN has no face detections
- **Energy tracking** — landmark movement between frames

### Audio Analysis (Web Audio API)

- **Speech band energy** (300–3400 Hz) → distinguishes talking from noise
- **Voice activity detection** → powers "Discussion Storm" weather

### Fusion Engine

Every second, CNN emotions + MediaPipe gaze + audio merge into an `EngagementSnapshot`:

- **Attention** (0–1): gaze + CNN emotion boost
- **Energy** (0–1): movement + speech + CNN emotion boost
- **Confusion** (0–1): CNN primary, heuristic fallback

---

## Viva Talking Points

1. **Why CNN over heuristics?** Heuristics (brow tilt) are brittle and don't generalize. A CNN trained on thousands of labeled faces learns robust emotion features from pixel patterns.

2. **Why depthwise separable convolutions?** They reduce parameters vs standard convolutions, making the model small enough (~310 KB) to run in-browser on a laptop.

3. **Multi-model fusion**: We run MediaPipe (landmarks) + FaceExpressionNet (CNN) in parallel — landmarks for gaze/energy, CNN for emotions. Each model does what it's best at.

4. **Limitations to mention honestly**: Glasses reduce accuracy; lighting matters; emotions are probabilities not ground truth; we aggregate class-average not per-student grading.

5. **Before vs After**: Show the heuristic `estimateConfusion()` in `engagementMetrics.ts` vs CNN `emotionToConfusion()` — clear upgrade path for your report.

---

## Project Structure

```
src/
├── components/
│   ├── LiveDashboard.tsx    # Main orchestrator
│   ├── EmotionPanel.tsx     # CNN emotion bars + dominant emotion
│   ├── PulseMonitor.tsx     # EKG waveform
│   ├── CognitiveWeather.tsx # Weather metaphor
│   ├── ConstellationMap.tsx # Star map + contagion
│   ├── ConfusionRadar.tsx   # Sonar radar
│   ├── EngagementDNA.tsx    # Session fingerprint
│   └── CameraFeed.tsx       # Webcam capture
├── hooks/
│   ├── useEmotionAnalysis.ts  # FaceExpressionNet CNN integration
│   ├── useFaceAnalysis.ts     # MediaPipe integration
│   ├── useAudioAnalysis.ts    # Web Audio integration
│   └── useEngagementEngine.ts # Signal fusion + history
├── utils/
│   └── engagementMetrics.ts   # Gaze, CNN emotion mapping, weather logic
└── types/
    └── engagement.ts          # TypeScript interfaces

public/models/                 # CNN weight files (self-hosted)
```

---

## Future Enhancements

- [ ] KPI analytics dashboard + PDF/CSV session export
- [ ] K-Means clustering for real student grouping in constellation
- [ ] LSTM for engagement forecasting ("attention will drop in 2 min")
- [ ] Whisper integration for question detection
- [ ] Posture estimation via MediaPipe Pose
- [ ] Multi-camera support for large lecture halls

---

## License

MIT — use freely for your college project.
