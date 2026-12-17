import { useEffect, useRef } from 'react';

export type StageMode = 'saddle' | 'wave' | 'vector';

interface HeroStageCanvasProps {
  mode: StageMode;
  paused: boolean;
}

export function HeroStageCanvas({ mode, paused }: HeroStageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!paused && !prefersReducedMotion && document.visibilityState !== 'hidden') {
        timeRef.current += dt;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Soft ambient backdrop radial glow
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.6);
      bgGrad.addColorStop(0, 'rgba(124, 58, 237, 0.14)');
      bgGrad.addColorStop(1, 'rgba(7, 11, 22, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const t = timeRef.current;
      const az = 0.65 + t * 0.22;
      const el = 0.52;
      const cosA = Math.cos(az);
      const sinA = Math.sin(az);
      const cosE = Math.cos(el);
      const sinE = Math.sin(el);
      const scale = Math.min(w, h) * 0.17;
      const cx = w * 0.5;
      const cy = h * 0.54;

      const project = (x: number, y: number, z: number) => {
        const rx = x * cosA - y * sinA;
        const ry = x * sinA + y * cosA;
        const rz = z;
        const py = ry * sinE + rz * cosE;
        const pz = -ry * cosE + rz * sinE;
        const persp = 4.6 / (4.6 - pz * 0.25);
        return {
          x: cx + rx * scale * persp,
          y: cy - py * scale * persp * 0.9,
          depth: pz,
        };
      };

      if (mode === 'vector') {
        // 3D rotated vector field over subtle base grid
        const n = 9;
        const range = 1.8;
        ctx.lineWidth = 1;
        for (let i = 0; i < n; i += 1) {
          for (let j = 0; j < n; j += 1) {
            const x = -range + (2 * range * i) / (n - 1);
            const y = -range + (2 * range * j) / (n - 1);
            const z = 0.25 * Math.sin(x + t) * Math.cos(y - t * 0.7);
            const vx = -y * 0.28 * Math.cos(t * 0.4) + 0.15 * Math.sin(x + t);
            const vy = x * 0.28 * Math.cos(t * 0.4) + 0.15 * Math.cos(y + t);
            const vz = 0.25 * Math.cos(x * x + y * y - t * 1.4);
            const p0 = project(x, y, z);
            const p1 = project(x + vx, y + vy, z + vz);
            const mag = Math.min(1, Math.hypot(vx, vy, vz) * 1.8);
            ctx.strokeStyle = `rgba(${Math.round(139 + mag * 40)}, ${Math.round(92 + mag * 110)}, 246, ${0.45 + mag * 0.45})`;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            ctx.fillStyle = 'rgba(196, 181, 253, 0.9)';
            ctx.beginPath();
            ctx.arc(p1.x, p1.y, 1.9, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        const n = 19;
        const range = 1.85;
        const pts: Array<Array<{ x: number; y: number; zVal: number }>> = [];
        for (let i = 0; i < n; i += 1) {
          const row: Array<{ x: number; y: number; zVal: number }> = [];
          const x = -range + (2 * range * i) / (n - 1);
          for (let j = 0; j < n; j += 1) {
            const y = -range + (2 * range * j) / (n - 1);
            let z = 0;
            if (mode === 'saddle') {
              z = 0.42 * (x * x - y * y) * Math.cos(0.45 * t);
            } else {
              const r = Math.hypot(x, y);
              z = 1.15 * Math.sin(r * 2.2 - t * 1.4) / (1 + 0.35 * r * r);
            }
            const p = project(x, y, z);
            row.push({ x: p.x, y: p.y, zVal: z });
          }
          pts.push(row);
        }

        ctx.lineWidth = 1.05;
        for (let i = 0; i < n; i += 1) {
          for (let j = 0; j < n; j += 1) {
            const p = pts[i][j];
            const norm = Math.max(0, Math.min(1, (p.zVal + 1.2) / 2.4));
            const stroke = `rgba(${Math.round(110 + norm * 75)}, ${Math.round(85 + norm * 115)}, 248, ${0.35 + norm * 0.45})`;
            ctx.strokeStyle = stroke;
            if (i + 1 < n) {
              const p2 = pts[i + 1][j];
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
            if (j + 1 < n) {
              const p3 = pts[i][j + 1];
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p3.x, p3.y);
              ctx.stroke();
            }
          }
        }
      }

      ctx.restore();
      if (!paused && !prefersReducedMotion && document.visibilityState !== 'hidden') {
        rafId = requestAnimationFrame(draw);
      }
    };

    const handleVisibilityChange = () => {
      cancelAnimationFrame(rafId);
      if (!paused && !prefersReducedMotion && document.visibilityState !== 'hidden') {
        lastTs = performance.now();
        rafId = requestAnimationFrame(draw);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    rafId = requestAnimationFrame(draw);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      cancelAnimationFrame(rafId);
    };
  }, [mode, paused]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="hero-stage-canvas"
      className="h-64 w-full rounded-xl bg-[#070B16]/75 sm:h-72"
      aria-label="Live 3D mathematical surface stage"
    />
  );
}
