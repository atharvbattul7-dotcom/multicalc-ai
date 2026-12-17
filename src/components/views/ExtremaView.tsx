import { useEffect, useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import {
  analyzeMaximaMinima,
  formatNumber,
  type ExtremaAnalysisResult,
} from '../../math/calculus';
import { SurfacePlot3D } from '../visuals/SurfacePlot3D';
import { ModuleHeader } from './ModuleHeader';
import type { StudioRoute } from '../../data/studioData';

interface ExtremaViewProps {
  onNavigate: (route: StudioRoute) => void;
  initialExpr?: string;
}

const EXAMPLES = [
  { label: 'Example 1: Local Min (x² + y²)', expr: 'x^2 + y^2', min: -3, max: 3 },
  { label: 'Example 2: Local Max (−x² − y²)', expr: '-x^2 - y^2', min: -3, max: 3 },
  { label: 'Example 3: Saddle (x² − y²)', expr: 'x^2 - y^2', min: -3, max: 3 },
  { label: 'Cubic Multi-Point (x³ + y³ − 3xy)', expr: 'x^3 + y^3 - 3xy', min: -2.5, max: 2.5 },
];

export function ExtremaView({ onNavigate, initialExpr }: ExtremaViewProps) {
  const [expr, setExpr] = useState(initialExpr || EXAMPLES[0].expr);
  const [xMin, setXMin] = useState(String(EXAMPLES[0].min));
  const [xMax, setXMax] = useState(String(EXAMPLES[0].max));
  const [yMin, setYMin] = useState(String(EXAMPLES[0].min));
  const [yMax, setYMax] = useState(String(EXAMPLES[0].max));
  const [resolution, setResolution] = useState(32);
  const [activeExample, setActiveExample] = useState(initialExpr ? -1 : 0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExtremaAnalysisResult>(() =>
    analyzeMaximaMinima(initialExpr || EXAMPLES[0].expr, -3, 3, -3, 3, 32)
  );

  useEffect(() => {
    if (initialExpr) {
      setExpr(initialExpr);
      setActiveExample(-1);
      try {
        setResult(analyzeMaximaMinima(initialExpr, -3, 3, -3, 3, 32));
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to evaluate surface.');
      }
    }
  }, [initialExpr]);

  const runAnalysis = (
    fnStr: string,
    x0: string,
    x1: string,
    y0: string,
    y1: string,
    resVal: number
  ) => {
    const nx0 = Number(x0);
    const nx1 = Number(x1);
    const ny0 = Number(y0);
    const ny1 = Number(y1);
    if (
      [x0, x1, y0, y1].some((s) => s.trim() === '') ||
      ![nx0, nx1, ny0, ny1].every(Number.isFinite) ||
      nx1 <= nx0 ||
      ny1 <= ny0
    ) {
      setError('Domain bounds must be valid numbers with min < max.');
      return;
    }
    try {
      setResult(analyzeMaximaMinima(fnStr, nx0, nx1, ny0, ny1, resVal));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse function expression.');
    }
  };

  const selectExample = (idx: number) => {
    const ex = EXAMPLES[idx];
    setActiveExample(idx);
    setExpr(ex.expr);
    setXMin(String(ex.min));
    setXMax(String(ex.max));
    setYMin(String(ex.min));
    setYMax(String(ex.max));
    runAnalysis(ex.expr, String(ex.min), String(ex.max), String(ex.min), String(ex.max), resolution);
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        number="04"
        category="Optimization"
        title="Maxima and Minima"
        description="Solve fx = 0 and fy = 0 to locate stationary points, evaluate the Hessian discriminant D = fxx·fyy − (fxy)², and inspect the interactive 3D surface."
        formula="D = fxx·fyy − (fxy)²"
        actionLabel="Formula Reference"
        actionTarget="formulas"
        onNavigate={onNavigate}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-5 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6 lg:col-span-5">
          <div>
            <p className="mb-2.5 text-xs font-medium text-slate-300">Load Worked Examples</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((ex, idx) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => selectExample(idx)}
                  className={`min-h-[38px] max-w-full rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition-colors sm:whitespace-nowrap ${
                    activeExample === idx
                      ? 'border-violet-500 bg-violet-600/25 text-violet-200'
                      : 'border-slate-800 bg-[#070B16] text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-800/80 pt-4">
            <label htmlFor="ext-expr" className="block text-xs font-medium text-slate-300">
              Function z = f(x, y)
            </label>
            <input
              id="ext-expr"
              type="text"
              value={expr}
              onChange={(e) => {
                setExpr(e.target.value);
                setActiveExample(-1);
              }}
              className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3.5 py-2.5 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
            />
            <p className="text-xs text-slate-500">
              Supports polynomials, rational expressions, and{' '}
              <span className="font-mono text-slate-300">sin, cos, exp, ln, sqrt</span>.
            </p>
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-4">
            <p className="text-xs font-medium text-slate-300">Graph &amp; Search Domain Bounds</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ext-xmin" className="mb-1 block text-[11px] text-slate-400">
                  Graph x minimum
                </label>
                <input
                  id="ext-xmin"
                  type="number"
                  step="any"
                  value={xMin}
                  onChange={(e) => setXMin(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3 py-2 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="ext-xmax" className="mb-1 block text-[11px] text-slate-400">
                  Graph x maximum
                </label>
                <input
                  id="ext-xmax"
                  type="number"
                  step="any"
                  value={xMax}
                  onChange={(e) => setXMax(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3 py-2 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="ext-ymin" className="mb-1 block text-[11px] text-slate-400">
                  Graph y minimum
                </label>
                <input
                  id="ext-ymin"
                  type="number"
                  step="any"
                  value={yMin}
                  onChange={(e) => setYMin(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3 py-2 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="ext-ymax" className="mb-1 block text-[11px] text-slate-400">
                  Graph y maximum
                </label>
                <input
                  id="ext-ymax"
                  type="number"
                  step="any"
                  value={yMax}
                  onChange={(e) => setYMax(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3 py-2 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor="ext-res" className="text-slate-300">
                  Graph resolution (grid points per axis)
                </label>
                <span className="font-mono text-sky-300 tabular-nums">
                  {resolution} × {resolution}
                </span>
              </div>
              <input
                id="ext-res"
                type="range"
                min={16}
                max={42}
                step={2}
                value={resolution}
                onChange={(e) => setResolution(Number(e.target.value))}
                className="w-full accent-violet-500"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              {error}
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => runAnalysis(expr, xMin, xMax, yMin, yMax, resolution)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500 whitespace-nowrap"
            >
              <Calculator className="h-4 w-4" />
              Calculate
            </button>
            <button
              type="button"
              onClick={() => selectExample(0)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#070B16] px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-400">Interactive 3D Surface Plot</p>
              <p className="font-mono text-sm font-semibold text-white">z = {result.expr}</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-xs text-slate-300">
                x ∈ [{result.xMin}, {result.xMax}] · y ∈ [{result.yMin}, {result.yMax}]
              </p>
              <p className="text-[11px] text-slate-500">
                Drag to rotate · Scroll to zoom · Shift+Drag to pan
              </p>
            </div>
          </div>

          <SurfacePlot3D
            expr={result.expr}
            xMin={result.xMin}
            xMax={result.xMax}
            yMin={result.yMin}
            yMax={result.yMax}
            resolution={resolution}
            stationaryPoints={result.stationaryPoints}
            heightClass="h-[380px]"
          />
        </section>
      </div>

      {/* Symbolic Partials & Stationary Points */}
      <section className="space-y-5 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">
              Symbolic Partial Derivatives &amp; Hessian Classification
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              First-order stationarity conditions and second-derivative Hessian evaluation at each
              detected point.
            </p>
          </div>
          <span className="font-mono text-xs text-violet-300">
            {result.stationaryPoints.length} stationary point
            {result.stationaryPoints.length === 1 ? '' : 's'} detected
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'fx = ∂f/∂x', value: result.symbolic.fx },
            { label: 'fy = ∂f/∂y', value: result.symbolic.fy },
            { label: 'fxx = ∂²f/∂x²', value: result.symbolic.fxx },
            { label: 'fyy = ∂²f/∂y²', value: result.symbolic.fyy },
            { label: 'fxy = ∂²f/∂x∂y', value: result.symbolic.fxy },
            { label: 'D = fxx·fyy − fxy²', value: result.symbolic.discriminant },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-3.5"
            >
              <p className="font-mono text-[11px] text-slate-400">{item.label}</p>
              <p className="mt-1.5 font-mono text-sm font-semibold text-white">{item.value}</p>
            </div>
          ))}
        </div>

        {result.stationaryPoints.length === 0 ? (
          <div className="rounded-xl border border-slate-800/80 bg-[#070B16]/80 p-5 text-xs text-slate-400">
            No interior stationary points found inside x ∈ [{result.xMin}, {result.xMax}], y ∈ [
            {result.yMin}, {result.yMax}]. Try widening the search domain bounds.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {result.stationaryPoints.map((pt, idx) => {
              const badgeClass =
                pt.classification === 'Local Minimum'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : pt.classification === 'Local Maximum'
                    ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                    : pt.classification === 'Saddle Point'
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                      : 'border-slate-700 bg-slate-800/60 text-slate-300';

              return (
                <div
                  key={idx}
                  data-testid="stationary-point-card"
                  className="rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-base font-bold text-white tabular-nums">
                        ({pt.x}, {pt.y})
                      </p>
                      <p className="font-mono text-xs text-slate-400 tabular-nums">z = {pt.z}</p>
                    </div>
                    <span className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${badgeClass}`}>
                      {pt.classification}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 font-mono text-xs text-slate-300 sm:grid-cols-5">
                    <div>
                      <span className="text-slate-500">fxx: </span>
                      {pt.fxx}
                    </div>
                    <div>
                      <span className="text-slate-500">fyy: </span>
                      {pt.fyy}
                    </div>
                    <div>
                      <span className="text-slate-500">fxy: </span>
                      {pt.fxy}
                    </div>
                    <div>
                      <span className="text-slate-500">D: </span>
                      {pt.discriminant}
                    </div>
                    <div>
                      <span className="text-slate-500">||∇f||: </span>
                      {pt.gradNorm.toExponential(1)}
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-400">
                    {pt.discriminant > 0 && pt.fxx > 0
                      ? `D = ${formatNumber(pt.discriminant, 2)} > 0 and fxx = ${formatNumber(pt.fxx, 2)} > 0 ⇒ Local Minimum`
                      : pt.discriminant > 0 && pt.fxx < 0
                        ? `D = ${formatNumber(pt.discriminant, 2)} > 0 and fxx = ${formatNumber(pt.fxx, 2)} < 0 ⇒ Local Maximum`
                        : pt.discriminant < 0
                          ? `D = ${formatNumber(pt.discriminant, 2)} < 0 ⇒ Saddle Point`
                          : 'D = 0 ⇒ Second derivative test is inconclusive'}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
