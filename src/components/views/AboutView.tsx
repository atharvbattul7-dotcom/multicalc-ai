import { ArrowRight } from 'lucide-react';
import { STUDIO_MODULES, type StudioRoute } from '../../data/studioData';

interface AboutViewProps {
  onNavigate: (route: StudioRoute) => void;
}

export function AboutView({ onNavigate }: AboutViewProps) {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-7 sm:p-9">
        <p className="text-xs font-medium text-violet-400">About MultiCalc AI</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
          Built for Engineering Calculus Clarity
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-[15px]">
          MultiCalc AI is a Smart Engineering Mathematics Studio designed to bridge formal partial
          differential theory with interactive visual inspection. Instead of isolating equations
          from their geometry, every calculator in the studio surfaces matrices, numerical
          tolerances, and spatial behavior side by side.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-5">
            <h2 className="text-sm font-semibold text-white">01. Numerical &amp; Symbolic Rigor</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Expressions are parsed safely with support for implicit multiplication, trigonometric
              functions, and central-difference derivatives computed at h = 10⁻⁵.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-5">
            <h2 className="text-sm font-semibold text-white">02. Visual Verification First</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Unit-grid deformations, contour curves, constraint tangency diagrams, and rotatable 3D
              surface meshes make abstract multivariable theorems tangible.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-5">
            <h2 className="text-sm font-semibold text-white">03. Curriculum-Aligned Modules</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Organized directly around core undergraduate engineering mathematics topics: Jacobians,
              functional dependence, error bounds, extrema, and constrained optimization.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-violet-400">Module Directory</p>
            <h2 className="mt-1 text-2xl font-bold text-white">Eight Integrated Studios</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="rounded-xl border border-slate-700/80 bg-[#0E1528] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-violet-500/60 hover:text-white whitespace-nowrap shrink-0"
          >
            Back to Homepage
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {STUDIO_MODULES.map((mod) => (
            <div
              key={mod.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0B1120]/85 p-6"
            >
              <div>
                <p className="font-mono text-xs text-slate-400">
                  <span className="text-violet-400">{mod.number}</span>
                  <span className="mx-1.5 text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  {mod.category}
                </p>
                <h3 className="mt-2 text-lg font-bold text-white">{mod.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{mod.description}</p>
              </div>
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => onNavigate(mod.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-400 transition-colors hover:text-violet-300"
                >
                  Open Module
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
