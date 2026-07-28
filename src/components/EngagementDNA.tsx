import { useEffect, useRef } from 'react';
import type { SessionDNA } from '../types/engagement';

interface EngagementDNAProps {
  dna: SessionDNA | null;
}

export function EngagementDNA({ dna }: EngagementDNAProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !dna) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const midY = h / 2;
    const amp = h * 0.35;

    const drawStrand = (
      points: SessionDNA['points'],
      key: 'attention' | 'energy',
      color: string,
      phase: number
    ) => {
      ctx.beginPath();
      points.forEach((p, i) => {
        const x = p.t * w;
        const y = midY + Math.sin(p.t * Math.PI * 8 + phase) * amp * p[key];
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    drawStrand(dna.points, 'attention', 'rgba(56, 189, 248, 0.8)', 0);
    drawStrand(dna.points, 'energy', 'rgba(168, 85, 247, 0.8)', Math.PI);

    for (let i = 0; i < dna.points.length; i += 8) {
      const p = dna.points[i];
      const x1 = p.t * w;
      const y1 = midY + Math.sin(p.t * Math.PI * 8) * amp * p.attention;
      const y2 = midY + Math.sin(p.t * Math.PI * 8 + Math.PI) * amp * p.energy;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1, y2);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }, [dna]);

  if (!dna) {
    return (
      <div className="panel dna-panel dna-empty">
        <div className="panel-header">
          <span className="panel-icon">🧬</span>
          <div>
            <h3>Session DNA</h3>
            <p>Unique fingerprint of this class</p>
          </div>
        </div>
        <div className="dna-placeholder">
          <span>End session to generate your classroom&apos;s DNA helix</span>
        </div>
      </div>
    );
  }

  return (
    <div className="panel dna-panel">
      <div className="panel-header">
        <span className="panel-icon">🧬</span>
        <div>
          <h3>Session DNA</h3>
          <p>Unique fingerprint of this class</p>
        </div>
      </div>
      <canvas ref={canvasRef} width={500} height={160} className="dna-canvas" />
      <div className="dna-stats">
        <div><span>Signature</span><strong>{dna.signature}</strong></div>
        <div><span>Peak Flow</span><strong>{dna.peakMoment}</strong></div>
        <div><span>Avg Engagement</span><strong>{Math.round(dna.avgEngagement * 100)}%</strong></div>
        <div><span>Confusion Events</span><strong>{dna.confusionEvents}</strong></div>
        <div><span>Total Blinks</span><strong>{dna.totalBlinks}</strong></div>
        <div><span>Total Yawns</span><strong>{dna.totalYawns}</strong></div>
        <div><span>Look-aways</span><strong>{dna.totalLookAways}</strong></div>
        <div><span>Avg Focus</span><strong>{dna.avgFocusScore}%</strong></div>
      </div>
    </div>
  );
}
