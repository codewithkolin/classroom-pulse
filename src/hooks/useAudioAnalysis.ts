import { useEffect, useRef, useState } from 'react';

export interface AudioMetrics {
  level: number;
  isSpeaking: boolean;
  speechEnergy: number;
}

export function useAudioAnalysis(active: boolean) {
  const [metrics, setMetrics] = useState<AudioMetrics>({
    level: 0,
    isSpeaking: false,
    speechEnergy: 0,
  });
  const [error, setError] = useState<string | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!active) return;

    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        ctx = new AudioContext();
        if (ctx.state === 'suspended') await ctx.resume();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.8;
        source.connect(analyser);
        analyserRef.current = analyser;

        const data = new Uint8Array(analyser.frequencyBinCount);

        const loop = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteFrequencyData(data);

          let sum = 0;
          let speechSum = 0;
          const speechStart = Math.floor(300 / (ctx!.sampleRate / analyser.fftSize));
          const speechEnd = Math.floor(3400 / (ctx!.sampleRate / analyser.fftSize));

          for (let i = 0; i < data.length; i++) {
            sum += data[i];
            if (i >= speechStart && i <= speechEnd) speechSum += data[i];
          }

          const level = sum / (data.length * 255);
          const speechEnergy = speechSum / ((speechEnd - speechStart) * 255);
          const isSpeaking = speechEnergy > 0.08 && level > 0.03;

          setMetrics({ level, isSpeaking, speechEnergy });
          rafRef.current = requestAnimationFrame(loop);
        };
        rafRef.current = requestAnimationFrame(loop);
      } catch {
        setError('Microphone access denied');
      }
    }

    start();

    return () => {
      cancelAnimationFrame(rafRef.current);
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close();
      analyserRef.current = null;
    };
  }, [active]);

  return { metrics, error };
}
