import { useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import {
  computeErrorApproximation,
  formatNumber,
  type ErrorPropagationResult,
} from '../../math/calculus';
import { ModuleHeader } from './ModuleHeader';
import type { StudioRoute } from '../../data/studioData';

interface ErrorsViewProps {
  onNavigate: (route: StudioRoute) => void;
}

const EXAMPLES = [
  { label: 'Example 1: x² + y²', expr: 'x^2 + y^2', x: '3', y: '4', dx: '0.1', dy: '0.2' },
  { label: 'Example 2: xy', expr: 'x*y', x: '5', y: '2', dx: '0.05', dy: '-0.02' },
  { label: 'Example 3: Cylinder πx²y', expr: 'pi*x^2*y', x: '2', y: '5', dx: '0.03', dy: '0.05' },
];

export function ErrorsView({ onNavigate }: ErrorsViewProps) {
  const [expr, setExpr] = useState(EXAMPLES[0].expr);
  const [xIn, setXIn] = useState(EXAMPLES[0].x);
  const [yIn, setYIn] = useState(EXAMPLES[0].y);
  const [dxIn, setDxIn] = useState(EXAMPLES[0].dx);
  const [dyIn, setDyIn] = useState(EXAMPLES[0].dy);
  const [activeExample, setActiveExample] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ErrorPropagationResult>(() =>
    computeErrorApproximation(
      EXAMPLES[0].expr,
      Number(EXAMPLES[0].x),
      Number(EXAMPLES[0].y),
      Number(EXAMPLES[0].dx),
      Number(EXAMPLES[0].dy)
    )
  );

  const runCalc = (f: string, xs: string, ys: string, dxs: string, dys: string) => {
    const nx = Number(xs);
    const ny = Number(ys);
    const ndx = Number(dxs);
    const ndy = Number(dys);
    if (
      [xs, ys, dxs, dys].some((s) => s.trim() === '') ||
      ![nx, ny, ndx, ndy].every(Number.isFinite)
    ) {
      setError('Initial point (x, y) and increments (dx, dy) must be valid real numbers.');
      return;
    }
    try {
      setResult(computeErrorApproximation(f, nx, ny, ndx, ndy));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid function expression.');
    }
  };

  const selectExample = (idx: number) => {
    const ex = EXAMPLES[idx];
    setActiveExample(idx);
    setExpr(ex.expr);
    setXIn(ex.x);
    setYIn(ex.y);
    setDxIn(ex.dx);
    setDyIn(ex.dy);
    runCalc(ex.expr, ex.x, ex.y, ex.dx, ex.dy);
  };

  const handleClear = () => {
    setExpr('');
    setXIn('0');
    setYIn('0');
    setDxIn('0');
    setDyIn('0');
    setActiveExample(-1);
    setError('Enter f(x, y), initial point, and increments, then click Calculate.');
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        number="03"
        category="Partial Derivatives"
        title="Errors and Approximations"
        description="Compute symbolic partial derivatives fx and fy, evaluate the total differential dz = fx·dx + fy·dy, and compare linear approximations against exact function values."
        formula="dz = fx·dx + fy·dy"
        actionLabel="Formula Reference"
        actionTarget="formulas"
        onNavigate={onNavigate}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-5 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6 lg:col-span-5">
          <div>
            <p className="mb-2.5 text-xs font-medium text-slate-300">Worked Examples</p>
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
            <label htmlFor="err-expr" className="block text-xs font-medium text-slate-300">
              Function f(x, y)
            </label>
            <input
              id="err-expr"
              type="text"
              value={expr}
              onChange={(e) => {
                setExpr(e.target.value);
                setActiveExample(-1);
              }}
              className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3.5 py-2.5 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
            />
            <p className="text-xs text-slate-500">
              Supports variables <span className="font-mono text-slate-300">x</span>,{' '}
              <span className="font-mono text-slate-300">y</span>, constants{' '}
              <span className="font-mono text-slate-300">pi</span>,{' '}
              <span className="font-mono text-slate-300">e</span>, and{' '}
              <span className="font-mono text-slate-300">sin, cos, tan, exp, ln, sqrt</span>.
            </p>
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-4">
            <p className="text-xs font-medium text-slate-300">
              Initial Point (x, y) &amp; Increments (dx, dy)
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="err-x" className="mb-1 block text-[11px] text-slate-400">
                  Initial x
                </label>
                <input
                  id="err-x"
                  type="number"
                  step="any"
                  value={xIn}
                  onChange={(e) => setXIn(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3 py-2 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="err-y" className="mb-1 block text-[11px] text-slate-400">
                  Initial y
                </label>
                <input
                  id="err-y"
                  type="number"
                  step="any"
                  value={yIn}
                  onChange={(e) => setYIn(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3 py-2 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="err-dx" className="mb-1 block text-[11px] text-slate-400">
                  Change in x (dx)
                </label>
                <input
                  id="err-dx"
                  type="number"
                  step="any"
                  value={dxIn}
                  onChange={(e) => setDxIn(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3 py-2 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="err-dy" className="mb-1 block text-[11px] text-slate-400">
                  Change in y (dy)
                </label>
                <input
                  id="err-dy"
                  type="number"
                  step="any"
                  value={dyIn}
                  onChange={(e) => setDyIn(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3 py-2 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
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
              onClick={() => runCalc(expr, xIn, yIn, dxIn, dyIn)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500 whitespace-nowrap"
            >
              <Calculator className="h-4 w-4" />
              Calculate
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#070B16] px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </section>

        <section className="space-y-6 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6 lg:col-span-7">
          <div className="grid grid-cols-2 gap-4 border-b border-slate-800/80 pb-5 sm:grid-cols-4">
            <div>
              <p className="text-xs text-slate-400">
                Original Value f({result.x}, {result.y})
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
                {formatNumber(result.originalValue, 4)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Total Differential dz</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-violet-300 tabular-nums">
                {formatNumber(result.totalDifferentialDz, 4)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Approximate Value</p>
              <p className="mt-1.5 font-mono text-xl font-semibold text-sky-300 tabular-nums">
                {formatNumber(result.approxNewValue, 4)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Actual Value</p>
              <p className="mt-1.5 font-mono text-xl font-semibold text-emerald-300 tabular-nums">
                {formatNumber(result.actualNewValue, 4)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-4">
              <p className="break-words font-mono text-xs text-slate-400">
                fx = ∂f/∂x = {result.symbolicFx}
              </p>
              <p className="mt-1.5 font-mono text-sm font-semibold text-white tabular-nums">
                fx({result.x}, {result.y}) = {formatNumber(result.fxVal, 4)}
              </p>
              <p className="mt-1 font-mono text-xs text-violet-300 tabular-nums">
                Contribution fx·dx = {formatNumber(result.fxDx, 4)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-4">
              <p className="font-mono text-xs text-slate-400">fy = ∂f/∂y = {result.symbolicFy}</p>
              <p className="mt-1.5 font-mono text-sm font-semibold text-white tabular-nums">
                fy({result.x}, {result.y}) = {formatNumber(result.fyVal, 4)}
              </p>
              <p className="mt-1 font-mono text-xs text-violet-300 tabular-nums">
                Contribution fy·dy = {formatNumber(result.fyDy, 4)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-4">
              <p className="text-xs text-slate-400">Absolute Error |Approx − Actual|</p>
              <p className="mt-1.5 font-mono text-lg font-bold text-white tabular-nums">
                {formatNumber(result.absError, 5)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-4">
              <p className="text-xs text-slate-400">Relative Error</p>
              <p className="mt-1.5 font-mono text-lg font-bold text-white tabular-nums">
                {result.relError !== null ? formatNumber(result.relError, 6) : 'Undefined'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-4">
              <p className="text-xs text-slate-400">Percentage Error</p>
              <p className="mt-1.5 font-mono text-lg font-bold text-amber-300 tabular-nums">
                {result.pctError !== null ? `${formatNumber(result.pctError, 4)}%` : 'Undefined'}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Steps + Core Mathematical Formulas */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6 lg:col-span-7">
          <h2 className="text-base font-bold text-white">Step-by-Step Mathematical Derivation</h2>
          <div className="mt-4 space-y-3">
            {result.steps.map((step) => (
              <div
                key={step.title}
                className="rounded-xl border border-slate-800/70 bg-[#070B16]/90 p-4"
              >
                <p className="text-xs font-semibold text-white">{step.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{step.detail}</p>
                <p className="mt-2 font-mono text-xs text-violet-300">{step.formula}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6 lg:col-span-5">
          <h2 className="text-base font-bold text-white">Core Mathematical Formulas</h2>
          <p className="mt-1 text-xs text-slate-400">
            B.Tech Semester 1 Unit III · Total differential, linear approximation, and error bounds
            for z = f(x, y).
          </p>
          <div className="mt-4 space-y-3">
            {[
              {
                name: 'Total Differential & Change',
                eq: 'dz = fx·dx + fy·dy  |  Δz ≈ dz',
                note: 'First-order linear approximation using partial derivatives fx = ∂f/∂x and fy = ∂f/∂y.',
              },
              {
                name: 'Approximate vs. Actual Value',
                eq: 'f(x + dx, y + dy) ≈ f(x, y) + dz',
                note: 'Distinct from exact change Δz = f(x + dx, y + dy) − f(x, y), which includes higher-order terms.',
              },
              {
                name: 'Absolute Error',
                eq: 'E_abs = |Approximate Value − Actual Value|',
                note: 'Magnitude of the linearization discrepancy between tangent-plane prediction and true value.',
              },
              {
                name: 'Relative & Percentage Error',
                eq: 'E_rel = E_abs / |Actual Value|  |  E_% = E_rel × 100%',
                note: 'Defined whenever |Actual Value| > 0; undefined when the actual new function value equals zero.',
              },
            ].map((item) => (
              <div
                key={item.name}
                className="rounded-xl border border-slate-800/70 bg-[#070B16]/90 p-4"
              >
                <p className="text-xs font-semibold text-white">{item.name}</p>
                <p className="mt-1 font-mono text-xs text-violet-300">{item.eq}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.note}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
