import { useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import { computeJacobian, formatNumber, type JacobianResult } from '../../math/calculus';
import { JacobianWarpCanvas } from '../visuals/JacobianWarpCanvas';
import { ModuleHeader } from './ModuleHeader';
import type { StudioRoute } from '../../data/studioData';

interface JacobianViewProps {
  onNavigate: (route: StudioRoute) => void;
}

const EXAMPLES = [
  { label: 'Example 1: x² + y², xy', u: 'x^2 + y^2', v: 'xy', x: '2', y: '1' },
  { label: 'Example 2: x + y, x − y', u: 'x + y', v: 'x - y', x: '1', y: '2' },
  { label: 'Example 3: Polar (x cos y, x sin y)', u: 'x cos y', v: 'x sin y', x: '3', y: '0.5' },
];

export function JacobianView({ onNavigate }: JacobianViewProps) {
  const [uExpr, setUExpr] = useState(EXAMPLES[0].u);
  const [vExpr, setVExpr] = useState(EXAMPLES[0].v);
  const [xInput, setXInput] = useState(EXAMPLES[0].x);
  const [yInput, setYInput] = useState(EXAMPLES[0].y);
  const [activeExample, setActiveExample] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<JacobianResult>(() =>
    computeJacobian(EXAMPLES[0].u, EXAMPLES[0].v, Number(EXAMPLES[0].x), Number(EXAMPLES[0].y))
  );

  const runCalculation = (u: string, v: string, xStr: string, yStr: string) => {
    const nx = Number(xStr);
    const ny = Number(yStr);
    if (xStr.trim() === '' || yStr.trim() === '' || !Number.isFinite(nx) || !Number.isFinite(ny)) {
      setError('Evaluation coordinates x and y must be valid real numbers.');
      return;
    }
    try {
      const next = computeJacobian(u, v, nx, ny);
      setResult(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse functions.');
    }
  };

  const selectExample = (idx: number) => {
    const ex = EXAMPLES[idx];
    setActiveExample(idx);
    setUExpr(ex.u);
    setVExpr(ex.v);
    setXInput(ex.x);
    setYInput(ex.y);
    runCalculation(ex.u, ex.v, ex.x, ex.y);
  };

  const handleClear = () => {
    setUExpr('');
    setVExpr('');
    setXInput('0');
    setYInput('0');
    setActiveExample(-1);
    setError('Enter u(x, y) and v(x, y) expressions and click Calculate.');
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        number="01"
        category="Partial Derivatives"
        title="Jacobian Calculator"
        description="Compute symbolic partial derivatives, assemble the 2×2 Jacobian matrix, simplify its determinant, and evaluate at any point (x, y)."
        formula="J = ∂(u, v) / ∂(x, y)"
        actionLabel="Formula Reference"
        actionTarget="formulas"
        onNavigate={onNavigate}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Control Column */}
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
              <label htmlFor="jac-u" className="mb-1.5 block text-xs font-medium text-slate-300">
                Function u = f(x, y)
              </label>
              <input
                id="jac-u"
                type="text"
                value={uExpr}
                onChange={(e) => {
                  setUExpr(e.target.value);
                  setActiveExample(-1);
                }}
                className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3.5 py-2.5 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                placeholder="e.g. x^2 + y^2"
              />
            </div>

            <div>
              <label htmlFor="jac-v" className="mb-1.5 block text-xs font-medium text-slate-300">
                Function v = g(x, y)
              </label>
              <input
                id="jac-v"
                type="text"
                value={vExpr}
                onChange={(e) => {
                  setVExpr(e.target.value);
                  setActiveExample(-1);
                }}
                className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3.5 py-2.5 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                placeholder="e.g. xy"
              />
            </div>

            <p className="text-xs leading-relaxed text-slate-500">
              Supports variables <span className="font-mono text-slate-300">x</span>,{' '}
              <span className="font-mono text-slate-300">y</span>, constants{' '}
              <span className="font-mono text-slate-300">pi</span>,{' '}
              <span className="font-mono text-slate-300">e</span>, powers (
              <span className="font-mono text-slate-300">^</span>), and{' '}
              <span className="font-mono text-slate-300">sin, cos, tan, exp, ln, sqrt</span>.
            </p>
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-4">
            <p className="text-xs font-medium text-slate-300">Evaluation Point (x, y)</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="jac-x" className="mb-1 block text-[11px] text-slate-400">
                  x coordinate
                </label>
                <input
                  id="jac-x"
                  type="number"
                  step="any"
                  value={xInput}
                  onChange={(e) => setXInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3 py-2 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="jac-y" className="mb-1 block text-[11px] text-slate-400">
                  y coordinate
                </label>
                <input
                  id="jac-y"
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
              onClick={() => runCalculation(uExpr, vExpr, xInput, yInput)}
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

        {/* Right Output Column */}
        <section className="space-y-6 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6 lg:col-span-7">
          {/* Top KPI Row */}
          <div className="grid grid-cols-1 gap-4 border-b border-slate-800/80 pb-5 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-400">Simplified Determinant J</p>
              <p
                data-testid="jacobian-symbolic-det"
                className="mt-1.5 break-words font-mono text-lg font-semibold text-violet-300 sm:text-xl"
              >
                {result.symbolicDet}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">
                Value at ({result.x}, {result.y})
              </p>
              <p
                data-testid="jacobian-numeric-det"
                className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums"
              >
                {formatNumber(result.determinantValue, 4)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Mapped Point (u, v)</p>
              <p className="mt-1.5 font-mono text-base font-medium text-slate-200 tabular-nums">
                ({formatNumber(result.mappedU, 3)}, {formatNumber(result.mappedV, 3)})
              </p>
            </div>
          </div>

          {/* First-Order Partial Derivatives */}
          <div className="space-y-3">
            <h2 className="text-xs font-medium text-slate-300">First-Order Partial Derivatives</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { label: '∂u / ∂x', sym: result.symbolicPartials.ux, num: result.numericPartials.ux },
                { label: '∂u / ∂y', sym: result.symbolicPartials.uy, num: result.numericPartials.uy },
                { label: '∂v / ∂x', sym: result.symbolicPartials.vx, num: result.numericPartials.vx },
                { label: '∂v / ∂y', sym: result.symbolicPartials.vy, num: result.numericPartials.vy },
              ].map((cell) => (
                <div
                  key={cell.label}
                  className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-[#070B16]/90 px-4 py-3"
                >
                  <div>
                    <p className="font-mono text-[11px] text-slate-400">{cell.label}</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-white">{cell.sym}</p>
                  </div>
                  <p className="font-mono text-sm text-slate-300 tabular-nums">
                    = {formatNumber(cell.num, 4)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Matrix & Unit Square Warp */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-medium text-slate-300">
                  Symbolic Jacobian Matrix J(x, y)
                </p>
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-3">
                  <div className="rounded-lg bg-[#0D1426] px-3 py-2 text-center font-mono text-xs text-slate-100">
                    {result.symbolicPartials.ux}
                  </div>
                  <div className="rounded-lg bg-[#0D1426] px-3 py-2 text-center font-mono text-xs text-slate-100">
                    {result.symbolicPartials.uy}
                  </div>
                  <div className="rounded-lg bg-[#0D1426] px-3 py-2 text-center font-mono text-xs text-slate-100">
                    {result.symbolicPartials.vx}
                  </div>
                  <div className="rounded-lg bg-[#0D1426] px-3 py-2 text-center font-mono text-xs text-slate-100">
                    {result.symbolicPartials.vy}
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-slate-300">
                  Evaluated Matrix at ({result.x}, {result.y})
                </p>
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-3">
                  {[
                    result.numericPartials.ux,
                    result.numericPartials.uy,
                    result.numericPartials.vx,
                    result.numericPartials.vy,
                  ].map((val, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg bg-[#0D1426] px-3 py-2 text-center font-mono text-xs text-violet-200 tabular-nums"
                    >
                      {formatNumber(val, 3)}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-300">Linearized Unit Square Warp</p>
              <JacobianWarpCanvas
                ux={result.numericPartials.ux}
                uy={result.numericPartials.uy}
                vx={result.numericPartials.vx}
                vy={result.numericPartials.vy}
                det={result.determinantValue}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Step-by-Step Derivation */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6">
        <h2 className="text-base font-bold text-white">Step-by-Step Mathematical Derivation</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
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
    </div>
  );
}
