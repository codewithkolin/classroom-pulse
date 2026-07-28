# Classroom Pulse

**On-device AI that reads the room.** A browser-only classroom engagement analyzer — CNN emotions, blink/yawn/look-away behavior, confusion radar, and Session DNA. No server. No data leaves the device.

Built for college AI projects.

---

## Features

| Feature | What It Does |
|---------|----------------|
| **Emotion Engine** | CNN classifies 7 facial emotions in real time |
| **Behavior Signals** | Blinks (EAR), yawns (MAR), look-aways, focus score |
| **Confusion Radar** | Sonar-style detector for collective puzzlement |
| **Session DNA** | Unique double-helix fingerprint per lecture |
| **Live Feed** | Webcam with attention / energy / audio bars |

---

## Tech Stack

- **React + TypeScript + Vite**
- **MediaPipe Face Landmarker** — 468-point mesh, multi-face
- **@vladmandic/face-api (FaceExpressionNet)** — CNN emotion classifier (~310 KB)
- **Web Audio API** — speech-band voice activity
- **Canvas + Framer Motion**

---

## Quick Start

```bash
cd classroom-pulse
npm install
npm run dev
```

Open `http://localhost:5173` in Chrome. Grant camera and microphone permissions.

CNN weights live in `public/models/` (tinyFaceDetector + faceExpressionNet).

### Demo Tips

1. **Smile** → Emotion Engine shows `happy`
2. **Look puzzled** → Confusion Radar spikes
3. **Blink / yawn / look away** → Behavior Signals update
4. **End Session** → Session DNA helix + signature

---

## How the AI Works

### CNN Emotion (FaceExpressionNet)

Seven classes: `neutral`, `happy`, `sad`, `angry`, `fearful`, `disgusted`, `surprised`.

- **Confusion** ≈ weighted `fearful + angry + disgusted + sad`
- Falls back to MediaPipe brow/tilt heuristic if CNN has no faces

### MediaPipe + Behavior

- Gaze / attention from head pose
- EAR blinks, MAR yawns, gaze look-aways

### Audio

Speech-band energy (300–3400 Hz) feeds the energy signal.

### Fusion

Every 250 ms, face + emotion + audio merge into an `EngagementSnapshot` for radar history and Session DNA.

---

## Docs

- [Project Report](docs/Classroom-Pulse-Project-Report.md)
- [Presentation / viva slides](docs/Classroom-Pulse-Presentation.md)

---

## Project Structure

```
src/
├── components/
│   ├── LiveDashboard.tsx
│   ├── EmotionPanel.tsx
│   ├── BehaviorSignalsPanel.tsx
│   ├── ConfusionRadar.tsx
│   ├── EngagementDNA.tsx
│   └── CameraFeed.tsx
├── hooks/
│   ├── useEmotionAnalysis.ts
│   ├── useFaceAnalysis.ts
│   ├── useAudioAnalysis.ts
│   └── useEngagementEngine.ts
├── utils/
│   ├── engagementMetrics.ts
│   └── behaviorMetrics.ts
└── types/
    ├── engagement.ts
    └── behavior.ts

public/models/   # CNN weights
docs/            # Report + presentation
```

---

## Future Enhancements

- [ ] KPI dashboard + PDF/CSV export
- [ ] K-Means student clustering
- [ ] LSTM engagement forecasting
- [ ] Whisper question detection
- [ ] MediaPipe Pose
- [ ] Multi-camera support

---

## License

MIT — use freely for your college project.
