import { useEffect, useRef, useState } from 'react';

interface JacobianWarpCanvasProps {
  ux: number;
  uy: number;
  vx: number;
  vy: number;
  det: number;
}

export function JacobianWarpCanvas({ ux, uy, vx, vy, det }: JacobianWarpCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sizeTick, setSizeTick] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setSizeTick((t) => t + 1));
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(220, Math.floor(rect.width));
    const h = Math.max(160, Math.floor(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.56;

    // Axes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(16, cy);
    ctx.lineTo(w - 16, cy);
    ctx.moveTo(cx, 14);
    ctx.lineTo(cx, h - 14);
    ctx.stroke();

    if (![ux, uy, vx, vy, det].every(Number.isFinite)) {
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(248, 113, 113, 0.9)';
      ctx.fillText('Jacobian undefined at selected (x, y)', 14, 24);
      ctx.restore();
      return;
    }

    const coords = [
      [0, 0],
      [ux, vx],
      [ux + uy, vx + vy],
      [uy, vy],
    ];
    const maxCoord = Math.max(
      1.5,
      ...coords.map(([px, py]) => Math.max(Math.abs(px), Math.abs(py)))
    );
    const scale = Math.min(w * 0.36, h * 0.36) / maxCoord;

    const toPx = (px: number, py: number) => ({
      x: cx + px * scale,
      y: cy - py * scale,
    });

    // Reference unit square
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
    const u0 = toPx(0, 0);
    const u1 = toPx(1, 0);
    const u2 = toPx(1, 1);
    const u3 = toPx(0, 1);
    ctx.beginPath();
    ctx.moveTo(u0.x, u0.y);
    ctx.lineTo(u1.x, u1.y);
    ctx.lineTo(u2.x, u2.y);
    ctx.lineTo(u3.x, u3.y);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    // Transformed parallelogram spanned by columns of J
    const p0 = toPx(0, 0);
    const p1 = toPx(ux, vx);
    const p2 = toPx(ux + uy, vx + vy);
    const p3 = toPx(uy, vy);

    const positive = det >= 0;
    ctx.fillStyle = positive ? 'rgba(139, 92, 246, 0.25)' : 'rgba(245, 158, 11, 0.24)';
    ctx.strokeStyle = positive ? '#A78BFA' : '#FBBF24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
    ctx.fillText(`|det J| = ${Math.abs(det).toFixed(2)}× area`, 12, 18);

    ctx.restore();
  }, [ux, uy, vx, vy, det, sizeTick]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="jacobian-warp-canvas"
      className="h-44 w-full rounded-lg border border-slate-800/80 bg-[#060913]"
      aria-label="Linearized unit square warp under Jacobian transformation"
    />
  );
}
