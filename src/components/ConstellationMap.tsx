import { useEffect, useRef } from 'react';
import type { ConstellationNode, ContagionLink } from '../types/engagement';

interface ConstellationMapProps {
  nodes: ConstellationNode[];
  links: ContagionLink[];
}

export function ConstellationMap({ nodes, links }: ConstellationMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    links.forEach((link) => {
      const from = nodes[link.from];
      const to = nodes[link.to];
      if (!from || !to) return;
      ctx.beginPath();
      ctx.moveTo(from.x * w, from.y * h);
      ctx.lineTo(to.x * w, to.y * h);
      ctx.strokeStyle = `rgba(56, 189, 248, ${link.strength * 0.6})`;
      ctx.lineWidth = link.strength * 3;
      ctx.stroke();
    });

    nodes.forEach((node) => {
      const x = node.x * w;
      const y = node.y * h;
      const r = 4 + node.brightness * 8;

      const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
      glow.addColorStop(0, `rgba(250, 204, 21, ${node.brightness})`);
      glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);

      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(253, 224, 71, ${0.5 + node.brightness * 0.5})`;
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(node.label, x, y + r + 12);
    });
  }, [nodes, links]);

  return (
    <div className="panel constellation-panel">
      <div className="panel-header">
        <span className="panel-icon">✨</span>
        <div>
          <h3>Attention Constellation</h3>
          <p>Each star = a learner · lines = energy contagion</p>
        </div>
      </div>
      <canvas ref={canvasRef} width={400} height={280} className="constellation-canvas" />
      {nodes.length === 0 && (
        <div className="constellation-empty">Start a session to light up the constellation</div>
      )}
    </div>
  );
}
