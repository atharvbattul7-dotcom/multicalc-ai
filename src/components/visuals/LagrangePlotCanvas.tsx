import { useEffect, useRef, useState } from 'react';
import { compileExpression } from '../../math/expression';
import type { LagrangeSolverResult } from '../../math/lagrange';

interface LagrangePlotCanvasProps {
  result: LagrangeSolverResult;
}

function contourSegments(
  evalFn: (x: number, y: number) => number,
  level: number,
  minV: number,
  maxV: number,
  gridN = 48
): Array<[number, number, number, number]> {
  const step = (maxV - minV) / gridN;
  const vals: number[][] = [];
  for (let i = 0; i <= gridN; i += 1) {
    const x = minV + i * step;
    const row: number[] = [];
    for (let j = 0; j <= gridN; j += 1) {
      const y = minV + j * step;
      const v = evalFn(x, y) - level;
      row.push(Number.isFinite(v) ? v : NaN);
    }
    vals.push(row);
  }

  const segs: Array<[number, number, number, number]> = [];
  const interp = (a: number, b: number, va: number, vb: number) => {
    const d = va - vb;
    return Math.abs(d) < 1e-12 ? (a + b) / 2 : a + (va / d) * (b - a);
  };

  for (let i = 0; i < gridN; i += 1) {
    const x0 = minV + i * step;
    const x1 = minV + (i + 1) * step;
    for (let j = 0; j < gridN; j += 1) {
      const y0 = minV + j * step;
      const y1 = minV + (j + 1) * step;
      const v00 = vals[i][j];
      const v10 = vals[i + 1][j];
      const v11 = vals[i + 1][j + 1];
      const v01 = vals[i][j + 1];
      if (![v00, v10, v11, v01].every(Number.isFinite)) continue;
      if (Math.max(Math.abs(v00), Math.abs(v10), Math.abs(v11), Math.abs(v01)) > 500) continue;

      const pts: Array<[number, number]> = [];
      if ((v00 >= 0) !== (v10 >= 0)) pts.push([interp(x0, x1, v00, v10), y0]);
      if ((v10 >= 0) !== (v11 >= 0)) pts.push([x1, interp(y0, y1, v10, v11)]);
      if ((v11 >= 0) !== (v01 >= 0)) pts.push([interp(x1, x0, v11, v01), y1]);
      if ((v01 >= 0) !== (v00 >= 0)) pts.push([x0, interp(y1, y0, v01, v00)]);
      if (pts.length >= 2) segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
      if (pts.length === 4) segs.push([pts[2][0], pts[2][1], pts[3][0], pts[3][1]]);
    }
  }
  return segs;
}

export function LagrangePlotCanvas({ result }: LagrangePlotCanvasProps) {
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

    let evalF: (x: number, y: number) => number;
    try {
      evalF = compileExpression(result.fExpr).evalAt;
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const pad = 38;
    const minV = result.domainMin;
    const maxV = result.domainMax;
    const span = Math.max(1, maxV - minV);

    const toPx = (x: number, y: number) => ({
      px: pad + ((x - minV) / span) * (w - pad * 2),
      py: h - pad - ((y - minV) / span) * (h - pad * 2),
    });

    // Grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;
    for (let k = 0; k <= 6; k += 1) {
      const val = minV + (span * k) / 6;
      const vx = toPx(val, minV);
      const hy = toPx(minV, val);
      ctx.beginPath();
      ctx.moveTo(vx.px, pad);
      ctx.lineTo(vx.px, h - pad);
      ctx.moveTo(pad, hy.py);
      ctx.lineTo(w - pad, hy.py);
      ctx.stroke();
    }

    // Origin axes
    const origin = toPx(0, 0);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.2;
    if (origin.px >= pad && origin.px <= w - pad) {
      ctx.beginPath();
      ctx.moveTo(origin.px, pad);
      ctx.lineTo(origin.px, h - pad);
      ctx.stroke();
    }
    if (origin.py >= pad && origin.py <= h - pad) {
      ctx.beginPath();
      ctx.moveTo(pad, origin.py);
      ctx.lineTo(w - pad, origin.py);
      ctx.stroke();
    }

    // Objective level curves around candidate f values
    const baseLevels = result.candidates.map((c) => c.fValue).filter(Number.isFinite);
    const refLevels = baseLevels.length > 0 ? Array.from(new Set(baseLevels)) : [10];
    const levelFactors = [0.4, 0.7, 1.0, 1.35, 1.75];
    const zeroOffsets = [-4, -2, 0, 2, 4];
    const drawnLevels = new Set<number>();

    for (const base of refLevels) {
      const levelsForBase =
        Math.abs(base) < 1e-4 ? zeroOffsets : levelFactors.map((factor) => base * factor);
      for (const rawLvl of levelsForBase) {
        const lvl = Number(rawLvl.toFixed(4));
        if (drawnLevels.has(lvl)) continue;
        drawnLevels.add(lvl);
        const isOpt = baseLevels.some((bv) => Math.abs(bv - lvl) < 1e-3);
        const segs = contourSegments(evalF, lvl, minV, maxV, 44);
        ctx.strokeStyle = isOpt ? '#A78BFA' : 'rgba(139, 92, 246, 0.32)';
        ctx.lineWidth = isOpt ? 2 : 1;
        ctx.setLineDash(isOpt ? [] : [4, 4]);
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of segs) {
          const p0 = toPx(x0, y0);
          const p1 = toPx(x1, y1);
          ctx.moveTo(p0.px, p0.py);
          ctx.lineTo(p1.px, p1.py);
        }
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);

    // Constraint curve g(x, y) = c
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (const seg of result.constraintSegments) {
      if (seg.length < 2) continue;
      const p0 = toPx(seg[0].x, seg[0].y);
      const p1 = toPx(seg[1].x, seg[1].y);
      ctx.moveTo(p0.px, p0.py);
      ctx.lineTo(p1.px, p1.py);
    }
    ctx.stroke();

    // Boundary points
    for (const bp of result.boundaryPoints) {
      const p = toPx(bp.x, bp.y);
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = '#070B16';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.px, p.py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Stationary candidates + collinear gradient arrow
    for (const cand of result.candidates) {
      const p = toPx(cand.x, cand.y);
      const gLen = Math.hypot(cand.gradF[0], cand.gradF[1]);
      if (gLen > 1e-6) {
        const arrowLen = 30 / gLen;
        const ax = p.px + cand.gradF[0] * arrowLen;
        const ay = p.py - cand.gradF[1] * arrowLen;
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(ax, ay);
        ctx.stroke();

        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(ax, ay, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle =
        cand.classification === 'Local Maximum'
          ? '#38BDF8'
          : cand.classification === 'Local Minimum'
            ? '#10B981'
            : '#F59E0B';
      ctx.strokeStyle = '#070B16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.px, p.py, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(
        `(${cand.x}, ${cand.y})`,
        Math.min(w - 115, p.px + 8),
        Math.max(20, p.py - 8)
      );
    }

    // Bounds labels
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
    ctx.fillText(minV.toFixed(0), pad, h - 14);
    ctx.fillText(maxV.toFixed(0), w - pad - 18, h - 14);
    ctx.fillText(maxV.toFixed(0), 8, pad + 4);

    ctx.restore();
  }, [result, sizeTick]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="lagrange-tangency-canvas"
      className="h-72 w-full rounded-xl border border-slate-800/80 bg-[#060913]"
      aria-label="2D objective contour level curves and constraint tangency plot"
    />
  );
}
