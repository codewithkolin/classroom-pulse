---
pdf_options:
  format: A4
  margin: 28mm 22mm
  printBackground: true
stylesheet: ./presentation.css
body_class: presentation
---

<div class="slide title-slide">

# Classroom Pulse

### The classroom is alive.

An AI-powered engagement analyzer that treats the room as a living system — not a spreadsheet of scores.

**Browser-only · No server · No data leaves the device**

React · TypeScript · Vite · MediaPipe · FaceExpressionNet CNN · Web Audio

</div>

<div class="page-break"></div>

<div class="slide">

# The Problem

Most “engagement analyzers” reduce a classroom to **percentage bars and attendance scores**.

That framing:

- Grades individuals instead of reading the *room*
- Feels clinical, not pedagogical
- Rarely helps a teacher decide *what to do next*
- Often requires uploading video to a cloud server

**Question for the class:** If the room feels confused, should the tool show a number — or a signal you can act on?

</div>

<div class="page-break"></div>

<div class="slide">

# The Solution

**Classroom Pulse** models the classroom as a living organism:

| Metaphor | Meaning |
|----------|---------|
| **Pulse** | Live heartbeat of attention + energy |
| **Weather** | Instant climate of the room |
| **Constellation** | Learners as stars; energy as links |
| **DNA** | Unique fingerprint of each session |

**Privacy by design**

- All ML runs in the browser (WebAssembly / TensorFlow.js)
- Webcam and mic stay on the device
- No backend, database, or account system

</div>

<div class="page-break"></div>

<div class="slide">

# Features at a Glance

| Feature | What you see | Why it matters |
|---------|--------------|----------------|
| **Class Pulse** | EKG-style waveform | Heartbeat of the room, not a grade |
| **Cognitive Weather** | Fog / Storm / Aurora / Sunny… | Teachers *feel* climate instantly |
| **Emotion Engine** | 7-emotion bars (CNN) | Real trained model, not only rules |
| **Attention Constellation** | Stars + contagion lines | Social energy dynamics |
| **Confusion Radar** | Sonar-style history | When the *whole class* is lost |
| **Session DNA** | Double-helix + signature | Every lecture has a genetic ID |
| **Behavior Signals** | Blinks, yawns, look-aways | Focus cues from landmarks |

</div>

<div class="page-break"></div>

<div class="slide">

# System Architecture

```
  Camera (getUserMedia)          Microphone
           │                          │
           ▼                          ▼
   ┌───────────────┐          ┌───────────────┐
   │ MediaPipe     │          │ Web Audio API │
   │ Face          │          │ AnalyserNode  │
   │ Landmarker    │          │ Speech band   │
   │ 468 points    │          │ 300–3400 Hz   │
   └───────┬───────┘          └───────┬───────┘
           │                          │
           │    ┌───────────────┐     │
           │    │ FaceExpression│     │
           │    │ Net (CNN)     │     │
           │    │ 7 emotions    │     │
           │    └───────┬───────┘     │
           │            │             │
           └─────┬──────┴──────┬──────┘
                 ▼             ▼
        useEngagementEngine (every 250 ms)
                 │
                 ▼
   Attention · Energy · Confusion · Weather · DNA
                 │
                 ▼
            Live Dashboard
```

**Orchestrator:** `LiveDashboard.tsx`  
**Fusion:** `useEngagementEngine.ts`

</div>

<div class="page-break"></div>

<div class="slide">

# How the AI Works

### 1. FaceExpressionNet (CNN)
- Depthwise separable convolutions + dense blocks
- ~310 KB weights in `public/models/`
- Outputs: neutral, happy, sad, angry, fearful, disgusted, surprised
- Runs ~2 fps so the UI stays smooth

### 2. MediaPipe Face Landmarker
- 468-point mesh, up to 8 faces
- Gaze, movement energy, blink/yawn (EAR / MAR)

### 3. Web Audio
- Speech-band energy → voice activity → “Discussion Storm”

### 4. Fusion (every 250 ms)
- **Attention** = gaze + CNN happy/surprised − look-away penalty  
- **Energy** = movement + speech + CNN boost  
- **Confusion** = CNN emotions preferred; brow/tilt heuristic fallback  

</div>

<div class="page-break"></div>

<div class="slide">

# Live Demo Script

1. **Begin Session** — grant camera + mic; wait for Vision Ready / CNN Ready  
2. **Smile** → Emotion Engine → `happy` · weather → Clear Skies / Sunny  
3. **Look puzzled** → `fearful` / `sad` · Confusion Radar spikes · Fog  
4. **Talk and move** → Discussion Storm · constellation links light up  
5. **End Session** → Session DNA helix + signature (`CP-……`)

**Classroom tip:** Point the webcam at the audience, or use a USB camera facing the class.

Chrome recommended · `npm run dev` → `http://localhost:5173`

</div>

<div class="page-break"></div>

<div class="slide">

# Viva Talking Points

1. **Why CNN over heuristics?** Brow-tilt rules are brittle. A CNN learns emotion features from labeled faces.

2. **Why depthwise separable convolutions?** Fewer parameters → ~310 KB model that runs on a laptop in-browser.

3. **Multi-model fusion:** MediaPipe for gaze/energy/behavior; FaceExpressionNet for emotions — each model does what it does best.

4. **Honest limits:** Lighting and glasses matter; emotions are probabilities; we show class signals, not per-student grades.

5. **Before vs after:** Heuristic `estimateConfusion()` vs CNN `emotionToConfusion()` in `engagementMetrics.ts`.

</div>

<div class="page-break"></div>

<div class="slide">

# Stack & How to Run

**Stack**
- React 19 + TypeScript + Vite
- `@mediapipe/tasks-vision` · `@vladmandic/face-api`
- Canvas 2D + Framer Motion
- No backend · No database · No auth

```bash
cd classroom-pulse
npm install
npm run dev
```

**Key files**
- `src/components/LiveDashboard.tsx` — session UI
- `src/hooks/useEngagementEngine.ts` — fusion
- `src/hooks/useEmotionAnalysis.ts` — CNN
- `src/utils/engagementMetrics.ts` — weather, DNA, emotion mapping

*Thank you — questions welcome.*

</div>
