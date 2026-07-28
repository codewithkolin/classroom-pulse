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

### On-device AI that reads the room.

Emotion CNN · Behavior Signals · Confusion Radar · Session DNA

**Browser-only · No server · No data leaves the device**

React · TypeScript · Vite · MediaPipe · FaceExpressionNet · Web Audio

</div>

<div class="page-break"></div>

<div class="slide">

# The Problem

Most engagement tools reduce a classroom to **percentage bars and attendance scores**.

That framing:

- Grades individuals instead of reading the *room*
- Rarely helps a teacher decide *what to do next*
- Often requires uploading video to a cloud server

**Question:** If the room feels confused, should the tool show a number — or a signal you can act on?

</div>

<div class="page-break"></div>

<div class="slide">

# The Solution

**Classroom Pulse** fuses multimodal, on-device AI into four clear surfaces:

| Feature | Meaning |
|---------|---------|
| **Emotion Engine** | 7-class CNN facial emotions |
| **Behavior Signals** | Blinks, yawns, look-aways, focus |
| **Confusion Radar** | When collective puzzlement rises |
| **Session DNA** | Unique fingerprint of each lecture |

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
| **Emotion Engine** | 7-emotion bars (CNN) | Real trained model, not only rules |
| **Behavior Signals** | Blinks, yawns, look-aways | Focus and fatigue cues |
| **Confusion Radar** | Sonar-style history | When the *whole class* is lost |
| **Session DNA** | Double-helix + signature | Every lecture has a genetic ID |
| **Live Feed** | Camera + attention/energy/audio | Ground-truth view of sensing |

</div>

<div class="page-break"></div>

<div class="slide">

# How the AI Works

1. **MediaPipe Face Landmarker** — 468 landmarks → gaze, energy, EAR blinks, MAR yawns, look-aways
2. **FaceExpressionNet (CNN)** — 7 emotion probabilities (~2 fps, ~310 KB model)
3. **Web Audio** — speech-band energy (300–3400 Hz) for voice activity
4. **Fusion engine** — every 250 ms → `EngagementSnapshot` history
5. **End Session** → Session DNA signature from the full timeline

Confusion prefers CNN (`fearful/angry/disgusted/sad`); falls back to landmark heuristics if needed.

</div>

<div class="page-break"></div>

<div class="slide">

# Demo Script (2–3 minutes)

1. Click **Begin Session** → allow camera + mic
2. Wait for **Vision Ready** and **CNN Ready**
3. **Smile** → Emotion Engine shows `happy`
4. **Look puzzled** → Confusion Radar spikes
5. **Blink / yawn / look away** → Behavior counters update
6. **End Session** → Session DNA helix + signature

Tip: good lighting, face the camera, use Chrome.

</div>

<div class="page-break"></div>

<div class="slide">

# Viva Talking Points

1. **Why CNN over heuristics?** Trained features generalize better than brow-tilt formulas alone.
2. **Why depthwise separable convs?** Small model (~310 KB) fits in-browser demos.
3. **Multi-model fusion:** MediaPipe for geometry/behavior; CNN for emotion; audio for speech energy.
4. **Honest limits:** lighting, glasses, probabilistic emotions, class-level (not per-student grades).
5. **Privacy:** no video upload; inference stays on device.

</div>

<div class="page-break"></div>

<div class="slide">

# Run It

```bash
cd classroom-pulse
npm install
npm run dev
```

Open `http://localhost:5173` (or the port Vite prints).

**Docs:** `docs/Classroom-Pulse-Project-Report.md` · this presentation

**License:** MIT — free for college project use.

</div>
