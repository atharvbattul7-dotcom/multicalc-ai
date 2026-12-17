import { useMemo, useState } from 'react';
import { AlertTriangle, Calculator, CheckCircle2, RotateCcw } from 'lucide-react';
import { compileExpression } from '../../math/expression';
import { solveLagrangeGeneral, type LagrangeSolverResult } from '../../math/lagrange';
import { LagrangePlotCanvas } from '../visuals/LagrangePlotCanvas';
import { SurfacePlot3D, type PlotMarker3D } from '../visuals/SurfacePlot3D';
import { ModuleHeader } from './ModuleHeader';
import type { StudioRoute } from '../../data/studioData';

interface LagrangeViewProps {
  onNavigate: (route: StudioRoute) => void;
}

const WORKED_EXAMPLES = [
  {
    id: 'ex1',
    label: 'Example 1: Max xy s.t. x+y=10 (x,y≥0)',
    fExpr: 'x*y',
    gExpr: 'x + y',
    c: '10',
    nonNegativeOnly: true,
    note: 'Maximize f(x, y) = xy subject to x + y = 10 with x ≥ 0, y ≥ 0.',
  },
  {
    id: 'ex2',
    label: 'Example 2: Min x²+y² s.t. x+y=6',
    fExpr: 'x^2 + y^2',
    gExpr: 'x + y',
    c: '6',
    nonNegativeOnly: false,
    note: 'Minimize f(x, y) = x² + y² subject to x + y = 6 over ℝ².',
  },
  {
    id: 'ex3',
    label: 'Example 3: Opt x²+y² s.t. xy=4',
    fExpr: 'x^2 + y^2',
    gExpr: 'x*y',
    c: '4',
    nonNegativeOnly: false,
    note: 'Optimize f(x, y) = x² + y² subject to hyperbolic constraint xy = 4.',
  },
];

export function LagrangeView({ onNavigate }: LagrangeViewProps) {
  const [fExpr, setFExpr] = useState(WORKED_EXAMPLES[0].fExpr);
  const [gExpr, setGExpr] = useState(WORKED_EXAMPLES[0].gExpr);
  const [cInput, setCInput] = useState(WORKED_EXAMPLES[0].c);
  const [nonNegativeOnly, setNonNegativeOnly] = useState(WORKED_EXAMPLES[0].nonNegativeOnly);
  const [activeExample, setActiveExample] = useState(0);
  const [plotMode, setPlotMode] = useState<'both' | '3d' | '2d'>('both');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LagrangeSolverResult>(() =>
    solveLagrangeGeneral({
      fExpr: WORKED_EXAMPLES[0].fExpr,
      gExpr: WORKED_EXAMPLES[0].gExpr,
      c: Number(WORKED_EXAMPLES[0].c),
      nonNegativeOnly: WORKED_EXAMPLES[0].nonNegativeOnly,
    })
  );

  const runSolve = (f: string, g: string, cStr: string, nonNeg: boolean) => {
    const cVal = Number(cStr);
    if (cStr.trim() === '' || !Number.isFinite(cVal)) {
      setError('Constraint constant c must be a valid finite number.');
      return;
    }
    try {
      const next = solveLagrangeGeneral({
        fExpr: f,
        gExpr: g,
        c: cVal,
        nonNegativeOnly: nonNeg,
      });
      setResult(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse objective or constraint.');
    }
  };

  const selectExample = (idx: number) => {
    const ex = WORKED_EXAMPLES[idx];
    setActiveExample(idx);
    setFExpr(ex.fExpr);
    setGExpr(ex.gExpr);
    setCInput(ex.c);
    setNonNegativeOnly(ex.nonNegativeOnly);
    runSolve(ex.fExpr, ex.gExpr, ex.c, ex.nonNegativeOnly);
  };

  const handleClear = () => {
    setFExpr('');
    setGExpr('');
    setCInput('0');
    setNonNegativeOnly(false);
    setActiveExample(-1);
    setError('Enter f(x, y), g(x, y), and c, then click Calculate.');
  };

  const { constraintSegments3D, customMarkers } = useMemo(() => {
    let evalF: (x: number, y: number) => number;
    try {
      evalF = compileExpression(result.fExpr).evalAt;
    } catch {
      return { constraintSegments3D: [], customMarkers: [] as PlotMarker3D[] };
    }

    const lifted = result.constraintSegments.map((seg) =>
      seg.map((pt) => {
        const z = evalF(pt.x, pt.y);
        return { x: pt.x, y: pt.y, z: Number.isFinite(z) ? z : 0 };
      })
    );

    const markers: PlotMarker3D[] = [
      ...result.candidates.map((cand) => ({
        x: cand.x,
        y: cand.y,
        z: cand.fValue,
        label: `(${cand.x}, ${cand.y})`,
        color:
          cand.classification === 'Local Maximum'
            ? '#38BDF8'
            : cand.classification === 'Local Minimum'
              ? '#10B981'
              : '#F59E0B',
      })),
      ...result.boundaryPoints.map((bp) => ({
        x: bp.x,
        y: bp.y,
        z: bp.fValue,
        label: `B(${bp.x}, ${bp.y})`,
        color: '#94A3B8',
      })),
    ];

    return { constraintSegments3D: lifted, customMarkers: markers };
  }, [result]);

  return (
    <div className="space-y-6">
      <ModuleHeader
        number="05"
        category="Optimization"
        title="Lagrange Multipliers"
        description="Optimize f(x, y) subject to g(x, y) = c using the Lagrangian ℒ(x, y, λ) = f(x, y) − λ(g(x, y) − c), Bordered Hessian classification, and feasible domain verification."
        formula="∇f(x, y) = λ ∇g(x, y)"
        actionLabel="Formula Reference"
        actionTarget="formulas"
        onNavigate={onNavigate}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Input Panel */}
        <section className="space-y-5 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6 lg:col-span-5">
          <div>
            <p className="mb-2.5 text-xs font-medium text-slate-300">Worked Examples</p>
            <div className="flex flex-col gap-2">
              {WORKED_EXAMPLES.map((ex, idx) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => selectExample(idx)}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                    activeExample === idx
                      ? 'border-violet-500 bg-violet-600/25 text-violet-100'
                      : 'border-slate-800 bg-[#070B16] text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  <span className="block font-semibold">{ex.label}</span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">{ex.note}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3.5 border-t border-slate-800/80 pt-4">
            <div>
              <label htmlFor="lag-f" className="mb-1.5 block text-xs font-medium text-slate-300">
                Objective Function f(x, y)
              </label>
              <input
                id="lag-f"
                type="text"
                value={fExpr}
                onChange={(e) => {
                  setFExpr(e.target.value);
                  setActiveExample(-1);
                }}
                placeholder="e.g. x*y or x^2 + y^2"
                className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3.5 py-2.5 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="lag-g" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Constraint Function g(x, y)
                </label>
                <input
                  id="lag-g"
                  type="text"
                  value={gExpr}
                  onChange={(e) => {
                    setGExpr(e.target.value);
                    setActiveExample(-1);
                  }}
                  placeholder="e.g. x + y or x*y"
                  className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3.5 py-2.5 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="lag-c" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Constant c
                </label>
                <input
                  id="lag-c"
                  type="number"
                  step="any"
                  value={cInput}
                  onChange={(e) => {
                    setCInput(e.target.value);
                    setActiveExample(-1);
                  }}
                  className="w-full rounded-xl border border-slate-800 bg-[#070B16] px-3.5 py-2.5 font-mono text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-800/80 bg-[#070B16]/80 px-3.5 py-2.5 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={nonNegativeOnly}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setNonNegativeOnly(checked);
                  setActiveExample(-1);
                }}
                className="h-4 w-4 rounded accent-violet-500"
              />
              <span>Restrict feasible domain to non-negative quadrant (x ≥ 0, y ≥ 0)</span>
            </label>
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
              onClick={() => runSolve(fExpr, gExpr, cInput, nonNegativeOnly)}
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

        {/* Right Symbolic System + Candidate Summary */}
        <section className="space-y-5 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6 lg:col-span-7">
          <div className="space-y-3 border-b border-slate-800/80 pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white">Lagrangian &amp; Stationarity System</h2>
              <span className="font-mono text-xs text-sky-300">
                Domain: {result.nonNegativeOnly ? 'x ≥ 0, y ≥ 0' : 'All ℝ²'} ·{' '}
                {result.domainAssessment.boundedness}
              </span>
            </div>

            <div className="break-words rounded-xl border border-slate-800/80 bg-[#070B16]/90 px-4 py-3 font-mono text-xs text-violet-200">
              {result.symbolic.lagrangian}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { label: 'fx = ∂f/∂x', val: result.symbolic.fx },
                { label: 'fy = ∂f/∂y', val: result.symbolic.fy },
                { label: 'gx = ∂g/∂x', val: result.symbolic.gx },
                { label: 'gy = ∂g/∂y', val: result.symbolic.gy },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-3"
                >
                  <p className="font-mono text-[10px] text-slate-400">{item.label}</p>
                  <p className="mt-1 font-mono text-xs font-semibold text-white">{item.val}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                { label: 'Equation 1 (fx = λgx)', eq: result.symbolic.eq1 },
                { label: 'Equation 2 (fy = λgy)', eq: result.symbolic.eq2 },
                { label: 'Constraint (g = c)', eq: result.symbolic.eq3 },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-800/70 bg-[#0D1426] px-3.5 py-2.5"
                >
                  <p className="text-[10px] text-slate-400">{item.label}</p>
                  <p className="mt-0.5 font-mono text-xs text-sky-200">{item.eq}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Candidate Points */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white">
                Stationary Candidates &amp; Objective Values
              </h2>
              <span className="font-mono text-xs text-violet-300 tabular-nums">
                {result.candidates.length} candidate{result.candidates.length === 1 ? '' : 's'}
              </span>
            </div>

            {result.candidates.length === 0 ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
                No interior stationary points satisfied fx = λgx, fy = λgy, g(x, y) = {result.c}.
                Inspect the domain warnings and boundary points below.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {result.candidates.map((cand, idx) => {
                  const classBadge =
                    cand.classification === 'Local Maximum'
                      ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                      : cand.classification === 'Local Minimum'
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/15 text-amber-300';

                  return (
                    <div
                      key={idx}
                      data-testid="lagrange-candidate-card"
                      className="rounded-xl border border-slate-800/80 bg-[#070B16]/95 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-base font-bold text-white tabular-nums">
                            ({cand.x}, {cand.y})
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-violet-300 tabular-nums">
                            λ* = {Number.isFinite(cand.lambda) ? cand.lambda : 'Undefined'}
                          </p>
                        </div>
                        <span className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${classBadge}`}>
                          {cand.classification}
                        </span>
                      </div>

                      <div className="mt-3 flex items-baseline justify-between border-t border-slate-800/70 pt-2.5">
                        <span className="text-xs text-slate-400">Objective f(x*, y*)</span>
                        <span className="font-mono text-lg font-bold text-white tabular-nums">
                          {cand.fValue}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                        {cand.isGlobalMaxCandidate && (
                          <span className="inline-flex items-center gap-1 text-sky-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Global Max Verified
                          </span>
                        )}
                        {cand.isGlobalMinCandidate && (
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Global Min Verified
                          </span>
                        )}
                        {!cand.isGlobalMaxCandidate && !cand.isGlobalMinCandidate && (
                          <span className="text-slate-400">Local extremum on constraint</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Boundary Points if x >= 0, y >= 0 */}
            {result.boundaryPoints.length > 0 && (
              <div className="rounded-xl border border-slate-800/80 bg-[#070B16]/80 p-4">
                <p className="text-xs font-semibold text-slate-200">
                  Feasible Domain Boundary Points (x ≥ 0, y ≥ 0)
                </p>
                <div className="mt-2 flex flex-wrap gap-3">
                  {result.boundaryPoints.map((bp, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-slate-800 bg-[#0D1426] px-3 py-1.5 font-mono text-xs text-slate-300 tabular-nums"
                    >
                      ({bp.x}, {bp.y}) → f = {bp.fValue}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Domain Assessment & Warnings */}
            <div className="rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-4 space-y-2">
              <p className="text-xs font-semibold text-white">
                Domain &amp; Global Extremum Assessment
              </p>
              <p className="text-xs text-sky-300">{result.domainAssessment.globalMaxNote}</p>
              <p className="text-xs text-emerald-300">{result.domainAssessment.globalMinNote}</p>
              {result.domainAssessment.warnings.map((w, idx) => (
                <p key={idx} className="flex items-start gap-2 text-xs text-amber-300/90">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{w}</span>
                </p>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Visualizations: 3D Surface + Constraint Curve & 2D Contour Plot */}
      <section className="space-y-4 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">
              3D Surface, Lifted Constraint &amp; Contour Tangency
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Drag to orbit 3D surface · Scroll to zoom · Shift+Drag to pan · Green curve marks
              constraint g(x, y) = {result.c}.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#070B16] p-1">
            {(
              [
                { id: 'both', label: 'Split View' },
                { id: '3d', label: '3D Surface' },
                { id: '2d', label: '2D Contour' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPlotMode(tab.id)}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  plotMode === tab.id
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`grid grid-cols-1 gap-6 ${
            plotMode === 'both' ? 'lg:grid-cols-12' : ''
          }`}
        >
          {plotMode !== '2d' && (
            <div className={plotMode === 'both' ? 'lg:col-span-7' : ''}>
              <p className="mb-2 font-mono text-xs text-slate-300">
                3D Surface z = {result.fExpr} with Constraint Curve g = {result.c}
              </p>
              <SurfacePlot3D
                expr={result.fExpr}
                xMin={result.domainMin}
                xMax={result.domainMax}
                yMin={result.domainMin}
                yMax={result.domainMax}
                resolution={28}
                constraintSegments3D={constraintSegments3D}
                customMarkers={customMarkers}
                heightClass="h-[340px]"
              />
            </div>
          )}

          {plotMode !== '3d' && (
            <div className={plotMode === 'both' ? 'lg:col-span-5' : ''}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono text-slate-300">2D Level Curves &amp; Constraint</span>
                <span className="font-mono text-[11px] text-slate-400">
                  Violet: f = k · Green: g = {result.c} · Amber: ∇f
                </span>
              </div>
              <LagrangePlotCanvas result={result} />
            </div>
          )}
        </div>
      </section>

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
