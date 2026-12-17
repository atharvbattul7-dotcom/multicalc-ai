import { useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import {
  analyzeFunctionalDependence,
  formatNumber,
  type FunctionalDependenceResult,
} from '../../math/calculus';
import { ModuleHeader } from './ModuleHeader';
import type { StudioRoute } from '../../data/studioData';

interface DependenceViewProps {
  onNavigate: (route: StudioRoute) => void;
}

const EXAMPLES = [
  { label: 'Example 1: x + y, x − y', u: 'x + y', v: 'x - y', x: '1', y: '1' },
  { label: 'Example 2: x + y, 2x + 2y', u: 'x + y', v: '2x + 2y', x: '1', y: '1' },
  { label: 'Example 3: x² + y², (x² + y²)²', u: 'x^2 + y^2', v: '(x^2 + y^2)^2', x: '1', y: '1' },
];

export function DependenceView({ onNavigate }: DependenceViewProps) {
  const [uExpr, setUExpr] = useState(EXAMPLES[0].u);
  const [vExpr, setVExpr] = useState(EXAMPLES[0].v);
  const [xInput, setXInput] = useState(EXAMPLES[0].x);
  const [yInput, setYInput] = useState(EXAMPLES[0].y);
  const [activeExample, setActiveExample] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FunctionalDependenceResult>(() =>
    analyzeFunctionalDependence(
      EXAMPLES[0].u,
      EXAMPLES[0].v,
      Number(EXAMPLES[0].x),
      Number(EXAMPLES[0].y)
    )
  );

  const runAnalysis = (u: string, v: string, xStr: string, yStr: string) => {
    const nx = Number(xStr);
    const ny = Number(yStr);
    if (xStr.trim() === '' || yStr.trim() === '' || !Number.isFinite(nx) || !Number.isFinite(ny)) {
      setError('Evaluation point (x₀, y₀) must contain valid numbers.');
      return;
    }
    try {
      setResult(analyzeFunctionalDependence(u, v, nx, ny));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse input expressions.');
    }
  };

  const selectExample = (idx: number) => {
    const ex = EXAMPLES[idx];
    setActiveExample(idx);
    setUExpr(ex.u);
    setVExpr(ex.v);
    setXInput(ex.x);
    setYInput(ex.y);
    runAnalysis(ex.u, ex.v, ex.x, ex.y);
  };

  const handleClear = () => {
    setUExpr('');
    setVExpr('');
    setXInput('0');
    setYInput('0');
    setActiveExample(-1);
    setError('Enter u(x, y) and v(x, y) expressions and click Calculate.');
  };

  const statusTone =
    result.status === 'dependent'
      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
      : result.status === 'locally_singular'
        ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
        : 'border-violet-500/40 bg-violet-500/10 text-violet-200';

  return (
    <div className="space-y-6">
      <ModuleHeader
        number="02"
        category="Partial Derivatives"
        title="Functional Dependence"
        description="Test whether u = f(x, y) and v = g(x, y) are functionally dependent or locally independent by analyzing the symbolic Jacobian determinant and neighborhood samples."
        formula="det(J(u, v)) ≡ 0"
        actionLabel="Open Jacobian Studio"
        actionTarget="jacobian"
        onNavigate={onNavigate}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Input Controls */}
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

          <div className="space-y-4 border-t border-slate-800/80 pt-4">
            <div>
              <label htmlFor="dep-u" className="mb-1.5 block text-xs font-medium text-slate-300">
                Function u = f(x, y)
              </label>
              <input
                id="dep-u"
                type="text"
                value={uExpr}
                onChange={(e) => {
                  setUExpr(e.target.value);
                  setActiveExample(-1);
                }}
                className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3.5 py-2.5 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="dep-v" className="mb-1.5 block text-xs font-medium text-slate-300">
                Function v = g(x, y)
              </label>
              <input
                id="dep-v"
                type="text"
                value={vExpr}
                onChange={(e) => {
                  setVExpr(e.target.value);
                  setActiveExample(-1);
                }}
                className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3.5 py-2.5 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-4">
            <p className="text-xs font-medium text-slate-300">Evaluation Point (x₀, y₀)</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="dep-x" className="mb-1 block text-[11px] text-slate-400">
                  x₀ coordinate
                </label>
                <input
                  id="dep-x"
                  type="number"
                  step="any"
                  value={xInput}
                  onChange={(e) => setXInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3 py-2 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="dep-y" className="mb-1 block text-[11px] text-slate-400">
                  y₀ coordinate
                </label>
                <input
                  id="dep-y"
                  type="number"
                  step="any"
                  value={yInput}
                  onChange={(e) => setYInput(e.target.value)}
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
              onClick={() => runAnalysis(uExpr, vExpr, xInput, yInput)}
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

        {/* Results */}
        <section className="space-y-6 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6 lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 border-b border-slate-800/80 pb-5 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-400">Symbolic Determinant J</p>
              <p className="mt-1.5 break-words font-mono text-lg font-semibold text-violet-300 sm:text-xl">
                {result.jacobian.symbolicDet}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">
                Evaluated J({result.jacobian.x}, {result.jacobian.y})
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
                {formatNumber(result.jacobian.determinantValue, 4)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Functional Relation</p>
              <p className="mt-1.5 font-mono text-sm font-medium text-slate-200">
                {result.relationHint}
              </p>
            </div>
          </div>

          <div className={`rounded-xl border p-4 ${statusTone}`}>
            <p className="text-sm font-bold">{result.headline}</p>
            <p className="mt-1.5 text-xs leading-relaxed opacity-90">{result.summary}</p>
            <p className="mt-2 text-[11px] opacity-75">Scope note: {result.scopeNote}</p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-medium text-slate-300">
                  Symbolic Jacobian Matrix J(x, y)
                </p>
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-3">
                  {[
                    { k: '∂u/∂x', v: result.jacobian.symbolicPartials.ux },
                    { k: '∂u/∂y', v: result.jacobian.symbolicPartials.uy },
                    { k: '∂v/∂x', v: result.jacobian.symbolicPartials.vx },
                    { k: '∂v/∂y', v: result.jacobian.symbolicPartials.vy },
                  ].map((item) => (
                    <div key={item.k} className="rounded-lg bg-[#0D1426] p-2.5 text-center">
                      <p className="font-mono text-[10px] text-slate-400">{item.k}</p>
                      <p className="mt-0.5 font-mono text-xs text-white">{item.v}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-slate-300">
                  Evaluated Matrix at ({result.jacobian.x}, {result.jacobian.y})
                </p>
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-3">
                  {[
                    result.jacobian.numericPartials.ux,
                    result.jacobian.numericPartials.uy,
                    result.jacobian.numericPartials.vx,
                    result.jacobian.numericPartials.vy,
                  ].map((val, i) => (
                    <div
                      key={i}
                      className="rounded-lg bg-[#0D1426] px-3 py-2 text-center font-mono text-xs text-violet-200 tabular-nums"
                    >
                      {formatNumber(val, 3)}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">5×5 Sample Grid</span>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {result.nonzeroCount} nonzero · {result.zeroCount} zero
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-3">
                {result.grid.map((cell, idx) => (
                  <div
                    key={idx}
                    title={`(${cell.x}, ${cell.y}): det = ${formatNumber(cell.det, 3)}`}
                    className={`rounded-md py-2 text-center font-mono text-[11px] tabular-nums ${
                      cell.isZero
                        ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                        : 'border border-violet-500/30 bg-violet-500/15 text-violet-200'
                    }`}
                  >
                    {Number.isFinite(cell.det) ? cell.det.toFixed(1) : 'NaN'}
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Emerald cells (0): J = 0 · Violet cells: J ≠ 0 centered at ({result.jacobian.x},{' '}
                {result.jacobian.y}).
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Derivation */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6">
        <h2 className="text-base font-bold text-white">Step-by-Step Mathematical Derivation</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {result.jacobian.steps.map((step) => (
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
    </div>
  );
}
