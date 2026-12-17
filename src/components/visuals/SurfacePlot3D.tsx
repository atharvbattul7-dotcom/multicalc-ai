import React, { useEffect, useRef, useState } from 'react';
import { Home, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { compileExpression } from '../../math/expression';
import type { ExtremumType, StationaryPoint } from '../../math/calculus';

export interface PlotMarker3D {
  x: number;
  y: number;
  z: number;
  label: string;
  color: string;
}

interface SurfacePlot3DProps {
  expr: string;
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
  resolution?: number;
  azimuth?: number;
  elevation?: number;
  zoom?: number;
  onCameraChange?: (cam: { azimuth: number; elevation: number; zoom: number }) => void;
  stationaryPoints?: StationaryPoint[];
  customMarkers?: PlotMarker3D[];
  constraintSegments3D?: Array<Array<{ x: number; y: number; z: number }>>;
  heightClass?: string;
}

function zColor(t: number): [number, number, number] {
  // Smooth deep indigo -> violet -> cobalt -> cyan ramp matching reference screenshot
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < 0.35) {
    const k = clamped / 0.35;
    return [Math.round(52 + k * 72), Math.round(35 + k * 25), Math.round(130 + k * 95)];
  }
  if (clamped < 0.7) {
    const k = (clamped - 0.35) / 0.35;
    return [Math.round(124 - k * 64), Math.round(60 + k * 85), Math.round(225 + k * 20)];
  }
  const k = (clamped - 0.7) / 0.3;
  return [Math.round(60 - k * 30), Math.round(145 + k * 75), Math.round(245 + k * 10)];
}

function markerColor(kind: ExtremumType): string {
  switch (kind) {
    case 'Local Minimum':
      return '#10B981';
    case 'Local Maximum':
      return '#38BDF8';
    case 'Saddle Point':
      return '#F59E0B';
    default:
      return '#94A3B8';
  }
}

const EMPTY_STATIONARY: StationaryPoint[] = [];
const EMPTY_MARKERS: PlotMarker3D[] = [];
const EMPTY_SEGMENTS: Array<Array<{ x: number; y: number; z: number }>> = [];

export function SurfacePlot3D({
  expr,
  xMin = -3,
  xMax = 3,
  yMin = -3,
  yMax = 3,
  resolution = 28,
  azimuth: propAz,
  elevation: propEl,
  zoom: propZoom,
  onCameraChange,
  stationaryPoints = EMPTY_STATIONARY,
  customMarkers = EMPTY_MARKERS,
  constraintSegments3D = EMPTY_SEGMENTS,
  heightClass = 'h-[400px]',
}: SurfacePlot3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [az, setAz] = useState(propAz ?? 0.68);
  const [el, setEl] = useState(propEl ?? 0.54);
  const [zoom, setZoom] = useState(propZoom ?? 46);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zRange, setZRange] = useState<[number, number]>([0, 1]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [canvasSizeTick, setCanvasSizeTick] = useState(0);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const dragRef = useRef<{
    active: boolean;
    shift: boolean;
    startX: number;
    startY: number;
    startAz: number;
    startEl: number;
    startPanX: number;
    startPanY: number;
  }>({
    active: false,
    shift: false,
    startX: 0,
    startY: 0,
    startAz: 0,
    startEl: 0,
    startPanX: 0,
    startPanY: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setCanvasSizeTick((t) => t + 1));
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (propAz !== undefined) setAz(propAz);
  }, [propAz]);

  useEffect(() => {
    if (propEl !== undefined) setEl(propEl);
  }, [propEl]);

  useEffect(() => {
    if (propZoom !== undefined) setZoom(propZoom);
  }, [propZoom]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let evalAt: (x: number, y: number) => number;
    try {
      evalAt = compileExpression(expr).evalAt;
      setParseError((prev) => (prev === null ? prev : null));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid expression';
      setParseError((prev) => (prev === msg ? prev : msg));
      return;
    }

    const n = Math.max(10, Math.min(44, Math.round(resolution)));
    const gridZ: number[][] = [];
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (let i = 0; i < n; i += 1) {
      const x = xMin + ((xMax - xMin) * i) / (n - 1);
      const row: number[] = [];
      for (let j = 0; j < n; j += 1) {
        const y = yMin + ((yMax - yMin) * j) / (n - 1);
        let z = evalAt(x, y);
        if (!Number.isFinite(z)) z = 0;
        // Clamp extreme spikes (like tan/rational poles) so mesh remains readable
        z = Math.max(-50, Math.min(50, z));
        row.push(z);
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      gridZ.push(row);
    }

    if (!Number.isFinite(minZ) || !Number.isFinite(maxZ)) {
      minZ = -1;
      maxZ = 1;
    }
    if (Math.abs(maxZ - minZ) < 1e-6) {
      minZ -= 1;
      maxZ += 1;
    }
    setZRange((prev) =>
      Math.abs(prev[0] - minZ) < 1e-6 && Math.abs(prev[1] - maxZ) < 1e-6 ? prev : [minZ, maxZ]
    );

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

    const cx = w * 0.47 + pan.x;
    const cy = h * 0.56 + pan.y;
    const cosA = Math.cos(az);
    const sinA = Math.sin(az);
    const cosE = Math.cos(el);
    const sinE = Math.sin(el);

    const xSpan = Math.max(0.5, xMax - xMin);
    const ySpan = Math.max(0.5, yMax - yMin);
    const zSpan = Math.max(0.5, maxZ - minZ);
    const xMid = (xMin + xMax) / 2;
    const yMid = (yMin + yMax) / 2;
    const zMid = (minZ + maxZ) / 2;
    const worldScale = (zoom / 46) * (Math.min(w, h) * 0.145);

    const project = (wx: number, wy: number, wz: number) => {
      const nx = ((wx - xMid) / xSpan) * 3.2;
      const ny = ((wy - yMid) / ySpan) * 3.2;
      const nz = ((wz - zMid) / zSpan) * 2.2;

      const rx = nx * cosA - ny * sinA;
      const ry = nx * sinA + ny * cosA;
      const py = ry * sinE + nz * cosE;
      const pz = -ry * cosE + nz * sinE;
      const persp = 5.4 / (5.4 - pz * 0.25);

      return {
        x: cx + rx * worldScale * persp,
        y: cy - py * worldScale * persp,
        depth: pz,
      };
    };

    // Draw base coordinate floor grid at z = minZ
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    const floorSteps = 6;
    for (let k = 0; k <= floorSteps; k += 1) {
      const gx = xMin + (xSpan * k) / floorSteps;
      const p1 = project(gx, yMin, minZ);
      const p2 = project(gx, yMax, minZ);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      const gy = yMin + (ySpan * k) / floorSteps;
      const q1 = project(xMin, gy, minZ);
      const q2 = project(xMax, gy, minZ);
      ctx.beginPath();
      ctx.moveTo(q1.x, q1.y);
      ctx.lineTo(q2.x, q2.y);
      ctx.stroke();
    }

    // Draw subtle vertical z-axis pole
    const axisBottom = project(xMin, yMin, minZ);
    const axisTop = project(xMin, yMin, maxZ);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.beginPath();
    ctx.moveTo(axisBottom.x, axisBottom.y);
    ctx.lineTo(axisTop.x, axisTop.y);
    ctx.stroke();

    // Axis labels
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
    const xLabelPos = project(xMax + xSpan * 0.1, yMin, minZ);
    const yLabelPos = project(xMin, yMax + ySpan * 0.1, minZ);
    const zLabelPos = project(xMin, yMin, maxZ + zSpan * 0.12);
    ctx.fillText('x', xLabelPos.x, xLabelPos.y);
    ctx.fillText('y', yLabelPos.x, yLabelPos.y);
    ctx.fillText('z = f(x, y)', zLabelPos.x - 18, zLabelPos.y);

    // Painter's algorithm surface quads
    interface Quad {
      pts: Array<{ x: number; y: number }>;
      depth: number;
      t: number;
    }
    const quads: Quad[] = [];
    for (let i = 0; i < n - 1; i += 1) {
      const x0 = xMin + (xSpan * i) / (n - 1);
      const x1 = xMin + (xSpan * (i + 1)) / (n - 1);
      for (let j = 0; j < n - 1; j += 1) {
        const y0 = yMin + (ySpan * j) / (n - 1);
        const y1 = yMin + (ySpan * (j + 1)) / (n - 1);
        const z00 = gridZ[i][j];
        const z10 = gridZ[i + 1][j];
        const z11 = gridZ[i + 1][j + 1];
        const z01 = gridZ[i][j + 1];

        const p00 = project(x0, y0, z00);
        const p10 = project(x1, y0, z10);
        const p11 = project(x1, y1, z11);
        const p01 = project(x0, y1, z01);

        const avgZ = (z00 + z10 + z11 + z01) / 4;
        const avgDepth = (p00.depth + p10.depth + p11.depth + p01.depth) / 4;
        const t = (avgZ - minZ) / (maxZ - minZ);
        quads.push({ pts: [p00, p10, p11, p01], depth: avgDepth, t });
      }
    }

    quads.sort((a, b) => a.depth - b.depth);

    for (const q of quads) {
      const [r, g, b] = zColor(q.t);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.82)`;
      ctx.strokeStyle = `rgba(${Math.min(255, r + 40)}, ${Math.min(255, g + 40)}, ${Math.min(255, b + 30)}, 0.35)`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      ctx.lineTo(q.pts[1].x, q.pts[1].y);
      ctx.lineTo(q.pts[2].x, q.pts[2].y);
      ctx.lineTo(q.pts[3].x, q.pts[3].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Draw 3D lifted constraint curve segments if provided
    if (constraintSegments3D.length > 0) {
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2.6;
      for (const seg of constraintSegments3D) {
        if (seg.length < 2) continue;
        const p0 = project(seg[0].x, seg[0].y, Math.max(minZ, Math.min(maxZ, seg[0].z)));
        const p1 = project(seg[1].x, seg[1].y, Math.max(minZ, Math.min(maxZ, seg[1].z)));
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }

    // Plot stationary points in 3D space
    for (const pt of stationaryPoints) {
      const p = project(pt.x, pt.y, pt.z);
      const color = markerColor(pt.classification);
      ctx.fillStyle = color;
      ctx.strokeStyle = '#070B16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(`(${pt.x}, ${pt.y})`, p.x + 8, p.y - 6);
    }

    // Plot custom 3D markers (e.g. Lagrange candidate and boundary points)
    for (const m of customMarkers) {
      const p = project(m.x, m.y, Math.max(minZ, Math.min(maxZ, m.z)));
      ctx.fillStyle = m.color;
      ctx.strokeStyle = '#070B16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(m.label, p.x + 8, p.y - 7);
    }

    // Colorbar legend on right
    const barX = w - 58;
    const barY = 72;
    const barH = h - 116;
    if (barH > 60) {
      const grad = ctx.createLinearGradient(0, barY + barH, 0, barY);
      grad.addColorStop(0, 'rgb(52, 35, 130)');
      grad.addColorStop(0.45, 'rgb(124, 60, 225)');
      grad.addColorStop(0.75, 'rgb(60, 145, 245)');
      grad.addColorStop(1, 'rgb(30, 220, 255)');
      ctx.fillStyle = grad;
      ctx.fillRect(barX, barY, 10, barH);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.strokeRect(barX, barY, 10, barH);

      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
      ctx.fillText('z', barX + 2, barY - 10);
      ctx.fillText(maxZ.toFixed(1), barX + 14, barY + 8);
      ctx.fillText(((maxZ + minZ) / 2).toFixed(1), barX + 14, barY + barH / 2 + 3);
      ctx.fillText(minZ.toFixed(1), barX + 14, barY + barH);
    }

    ctx.restore();
  }, [
    expr,
    xMin,
    xMax,
    yMin,
    yMax,
    resolution,
    az,
    el,
    zoom,
    pan,
    stationaryPoints,
    customMarkers,
    constraintSegments3D,
    canvasSizeTick,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartRef.current = { dist: Math.max(10, dist), zoom };
      dragRef.current.active = false;
      return;
    }

    pinchStartRef.current = null;
    dragRef.current = {
      active: true,
      shift: e.shiftKey,
      startX: e.clientX,
      startY: e.clientY,
      startAz: az,
      startEl: el,
      startPanX: pan.x,
      startPanY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const scaleRatio = dist / pinchStartRef.current.dist;
      const nextZoom = Math.max(20, Math.min(95, Math.round(pinchStartRef.current.zoom * scaleRatio)));
      setZoom(nextZoom);
      onCameraChange?.({ azimuth: az, elevation: el, zoom: nextZoom });
      return;
    }

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (dragRef.current.shift) {
      setPan({ x: dragRef.current.startPanX + dx, y: dragRef.current.startPanY + dy });
    } else {
      const nextAz = dragRef.current.startAz + dx * 0.01;
      const nextEl = Math.max(-1.35, Math.min(1.45, dragRef.current.startEl + dy * 0.01));
      setAz(nextAz);
      setEl(nextEl);
      onCameraChange?.({ azimuth: nextAz, elevation: nextEl, zoom });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const nextZoom = Math.max(20, Math.min(95, zoom - Math.sign(e.deltaY) * 4));
    setZoom(nextZoom);
    onCameraChange?.({ azimuth: az, elevation: el, zoom: nextZoom });
  };

  const resetCamera = () => {
    const defAz = 0.68;
    const defEl = 0.54;
    const defZoom = 46;
    setAz(defAz);
    setEl(defEl);
    setZoom(defZoom);
    setPan({ x: 0, y: 0 });
    onCameraChange?.({ azimuth: defAz, elevation: defEl, zoom: defZoom });
  };

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-xl border border-slate-800/80 bg-[#050811]">
        {/* Overlay camera controls */}
        <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1 rounded-lg border border-slate-800/90 bg-[#0B1120]/90 p-1 sm:right-3 sm:top-3">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(95, z + 6))}
            aria-label="Zoom in 3D plot"
            className="flex h-9 w-9 items-center justify-center rounded text-slate-300 transition-colors hover:bg-slate-800 hover:text-white sm:h-8 sm:w-8"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(20, z - 6))}
            aria-label="Zoom out 3D plot"
            className="flex h-9 w-9 items-center justify-center rounded text-slate-300 transition-colors hover:bg-slate-800 hover:text-white sm:h-8 sm:w-8"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setEl(1.35)}
            aria-label="Top-down view"
            title="Top-down view"
            className="flex h-9 w-9 items-center justify-center rounded text-slate-300 transition-colors hover:bg-slate-800 hover:text-white sm:h-8 sm:w-8"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetCamera}
            aria-label="Reset 3D camera"
            title="Reset view"
            className="flex h-9 w-9 items-center justify-center rounded text-slate-300 transition-colors hover:bg-slate-800 hover:text-white sm:h-8 sm:w-8"
          >
            <Home className="h-3.5 w-3.5" />
          </button>
        </div>

        {parseError ? (
          <div className={`flex ${heightClass} items-center justify-center px-6 text-center text-sm text-rose-400`}>
            Unable to plot expression: {parseError}
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            data-testid="surface-plot-3d"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            className={`w-full ${heightClass} cursor-grab active:cursor-grabbing touch-none`}
            aria-label={`Interactive 3D surface plot of ${expr}`}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span className="font-mono">
          z range on grid: [{zRange[0].toFixed(4)}, {zRange[1].toFixed(2)}]
        </span>
        {stationaryPoints.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-emerald-400">Min</span>
            <span aria-hidden="true">·</span>
            <span className="text-sky-400">Max</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-400">Saddle</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-400">Inconclusive</span>
          </div>
        )}
      </div>
    </div>
  );
}
