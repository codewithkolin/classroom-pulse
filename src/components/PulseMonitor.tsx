import { useEffect, useRef } from 'react';

interface PulseMonitorProps {
  wave: number[];
  currentValue: number;
  active: boolean;
}

export function PulseMonitor({ wave, currentValue, active }: PulseMonitorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // grid lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const y = (h / 4) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const gradient = ctx.createLinearGradient(0, 0, w, 0);
      gradient.addColorStop(0, 'rgba(56, 189, 248, 0.15)');
      gradient.addColorStop(0.5, 'rgba(168, 85, 247, 0.85)');
      gradient.addColorStop(1, 'rgba(236, 72, 153, 0.35)');

      const points = wave.length > 1 ? wave : [currentValue * 0.8, currentValue];

      ctx.beginPath();
      points.forEach((v, i) => {
        const x = (i / Math.max(points.length - 1, 1)) * w;
        const y = h - Math.max(0.05, v) * h * 0.8 - h * 0.1;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      const fillGrad = ctx.createLinearGradient(0, 0, 0, h);
      fillGrad.addColorStop(0, 'rgba(168, 85, 247, 0.28)');
      fillGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = fillGrad;
      ctx.fill();

      const beatX = w - 24;
      const beatY = h - Math.max(0.05, currentValue) * h * 0.8 - h * 0.1;
      const pulseR = active ? 5 + Math.sin(Date.now() / 180) * 2.5 : 4;
      ctx.beginPath();
      ctx.arc(beatX, beatY, pulseR + 6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(168, 85, 247, 0.2)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(beatX, beatY, pulseR, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#a855f7' : '#475569';
      ctx.fill();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [wave, currentValue, active]);

  return (
    <div className="panel pulse-panel">
      <div className="panel-header">
        <span className="panel-icon">💓</span>
        <div>
          <h3>Class Pulse</h3>
          <p>Live engagement waveform</p>
        </div>
        <div className="pulse-value">{Math.round(currentValue * 100)}<span>BPM</span></div>
      </div>
      <canvas ref={canvasRef} width={600} height={120} className="pulse-canvas" />
    </div>
  );
}
