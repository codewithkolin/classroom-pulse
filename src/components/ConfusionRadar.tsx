import { useEffect, useRef } from 'react';
import type { EngagementSnapshot } from '../types/engagement';

interface ConfusionRadarProps {
  history: EngagementSnapshot[];
  currentConfusion: number;
}

export function ConfusionRadar({ history, currentConfusion }: ConfusionRadarProps) {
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
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.min(w, h) / 2 - 20;

      ctx.clearRect(0, 0, w, h);

      for (let ring = 1; ring <= 4; ring++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (maxR / 4) * ring, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.stroke();
      }

      const recent = history.slice(-60);
      if (recent.length > 1) {
        ctx.beginPath();
        recent.forEach((snap, i) => {
          const angle = (i / Math.max(recent.length - 1, 1)) * Math.PI * 2 - Math.PI / 2;
          const r = Math.max(8, snap.confusion * maxR);
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(239, 68, 68, 0.18)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      const sweepAngle = (Date.now() / 40) % 360;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, (sweepAngle * Math.PI) / 180, ((sweepAngle + 40) * Math.PI) / 180);
      ctx.closePath();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
      ctx.fill();

      const alertR = Math.max(6, currentConfusion * maxR);
      ctx.beginPath();
      ctx.arc(cx, cy, alertR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.35 + currentConfusion * 0.5})`;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CONFUSION', cx, cy - 4);
      ctx.fillStyle = currentConfusion > 0.5 ? '#ef4444' : '#94a3b8';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`${Math.round(currentConfusion * 100)}%`, cx, cy + 16);

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [history, currentConfusion]);

  return (
    <div className="panel radar-panel">
      <div className="panel-header">
        <span className="panel-icon">📡</span>
        <div>
          <h3>Confusion Radar</h3>
          <p>Detects collective puzzlement in real-time</p>
        </div>
      </div>
      <canvas ref={canvasRef} width={280} height={280} className="radar-canvas" />
    </div>
  );
}
