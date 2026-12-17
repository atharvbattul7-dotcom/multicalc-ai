import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { SurfacePlot3D } from '../visuals/SurfacePlot3D';
import { ModuleHeader } from './ModuleHeader';
import type { StudioRoute } from '../../data/studioData';

interface Visual3DViewProps {
  onNavigate: (route: StudioRoute) => void;
  onAnalyzeExtrema: (expr: string) => void;
}

const PRESETS = [
  { label: 'Sinc Ripple', expr: 'sin(sqrt(x^2 + y^2) * 1.6) / (1 + 0.15 * (x^2 + y^2))' },
  { label: 'Hyperbolic Saddle', expr: 'x^2 - y^2' },
  { label: 'Gaussian Peak', expr: '2 * exp(-0.3 * (x^2 + y^2))' },
  { label: 'Harmonic Egg-Crate', expr: 'sin(x) * cos(y)' },
];

export function Visual3DView({ onNavigate, onAnalyzeExtrema }: Visual3DViewProps) {
  const [expr, setExpr] = useState(PRESETS[0].expr);
  const [draftExpr, setDraftExpr] = useState(PRESETS[0].expr);
  const [azimuth, setAzimuth] = useState(0.62);
  const [elevation, setElevation] = useState(0.55);
  const [zoom, setZoom] = useState(46);
  const [density, setDensity] = useState(22);
  const [plotError, setPlotError] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <ModuleHeader
        number="08"
        category="Visualization & AI"
        title="3D Visualization"
        description="Drag directly on the viewport to orbit the multivariable surface mesh in real time."
        formula="z = f(x, y), (x, y) ∈ ℝ²"
        onNavigate={onNavigate}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-5 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6 lg:col-span-4">
          <div>
            <p className="mb-2.5 text-xs font-medium text-slate-300">Surface Presets</p>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setExpr(p.expr);
                    setDraftExpr(p.expr);
                    setPlotError(null);
                  }}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                    expr === p.expr
                      ? 'border-violet-500 bg-violet-600/25 text-violet-100'
                      : 'border-slate-800 bg-[#070B16] text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draftExpr.trim()) {
                setPlotError('Please enter a function z = f(x, y) to plot.');
                return;
              }
              setPlotError(null);
              setExpr(draftExpr.trim());
            }}
            className="space-y-2 border-t border-slate-800/80 pt-4"
          >
            <label htmlFor="v3d-expr" className="block text-xs font-medium text-slate-300">
              Surface Function z = f(x, y)
            </label>
            <div className="flex gap-2">
              <input
                id="v3d-expr"
                type="text"
                value={draftExpr}
                onChange={(e) => {
                  setDraftExpr(e.target.value);
                  if (plotError) setPlotError(null);
                }}
                className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3 py-2 font-mono text-xs text-white focus:border-violet-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500 whitespace-nowrap shrink-0"
              >
                Plot
              </button>
            </div>
            {plotError && (
              <p role="alert" className="text-xs text-rose-300">
                {plotError}
              </p>
            )}
          </form>

          <div className="space-y-4 border-t border-slate-800/80 pt-4">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="v3d-az" className="text-slate-300">
                  Azimuth Angle (rad)
                </label>
                <span className="font-mono text-violet-300 tabular-nums">{azimuth.toFixed(2)}</span>
              </div>
              <input
                id="v3d-az"
                type="range"
                min={-3.14}
                max={3.14}
                step={0.02}
                value={azimuth}
                onChange={(e) => setAzimuth(Number(e.target.value))}
                className="w-full accent-violet-500"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="v3d-el" className="text-slate-300">
                  Elevation Pitch (rad)
                </label>
                <span className="font-mono text-violet-300 tabular-nums">
                  {elevation.toFixed(2)}
                </span>
              </div>
              <input
                id="v3d-el"
                type="range"
                min={-1.2}
                max={1.45}
                step={0.02}
                value={elevation}
                onChange={(e) => setElevation(Number(e.target.value))}
                className="w-full accent-violet-500"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="v3d-zoom" className="text-slate-300">
                  Scale Zoom
                </label>
                <span className="font-mono text-violet-300 tabular-nums">{zoom} px</span>
              </div>
              <input
                id="v3d-zoom"
                type="range"
                min={24}
                max={88}
                step={2}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-violet-500"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="v3d-density" className="text-slate-300">
                  Mesh Density
                </label>
                <span className="font-mono text-violet-300 tabular-nums">
                  {density}×{density}
                </span>
              </div>
              <input
                id="v3d-density"
                type="range"
                min={12}
                max={40}
                step={2}
                value={density}
                onChange={(e) => setDensity(Number(e.target.value))}
                className="w-full accent-violet-500"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => onAnalyzeExtrema(expr)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-violet-500/40 bg-violet-600/15 px-4 py-2.5 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-600/25"
          >
            Analyze Extrema
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>

        <section className="rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6 lg:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-sm font-semibold text-white">z = {expr}</p>
            <p className="text-xs text-slate-400">
              Drag to orbit · Scroll to zoom · Shift+Drag to pan
            </p>
          </div>

          <SurfacePlot3D
            expr={expr}
            xMin={-4}
            xMax={4}
            yMin={-4}
            yMax={4}
            resolution={density}
            azimuth={azimuth}
            elevation={elevation}
            zoom={zoom}
            onCameraChange={(cam) => {
              setAzimuth(cam.azimuth);
              setElevation(cam.elevation);
              setZoom(cam.zoom);
            }}
            heightClass="h-[300px] sm:h-[380px] lg:h-[460px]"
          />
        </section>
      </div>
    </div>
  );
}
