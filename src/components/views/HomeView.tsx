import { useMemo, useState } from 'react';
import { ArrowRight, Pause, Play, Search } from 'lucide-react';
import { HeroStageCanvas, type StageMode } from '../visuals/HeroStageCanvas';
import { STUDIO_MODULES, type ModuleCategory, type StudioRoute } from '../../data/studioData';

interface HomeViewProps {
  onNavigate: (route: StudioRoute) => void;
}

const STAGE_META: Record<StageMode, { label: string; eq: string; title: string; subtitle: string }> = {
  saddle: {
    label: 'Saddle',
    eq: 'z = (x² − y²) · cos(0.3t)',
    title: 'Hyperbolic Saddle',
    subtitle: 'ℝ² → ℝ Mesh Projection',
  },
  wave: {
    label: 'Wave',
    eq: 'z = sin(2.2r − 1.4t) / (1 + 0.35r²)',
    title: 'Radial Harmonic Ripple',
    subtitle: 'Oscillating Surface Field',
  },
  vector: {
    label: 'Vector',
    eq: 'F(x, y) = (−y, x, cos(r² − t))',
    title: 'Rotational Vector Field',
    subtitle: '3D Tangential Flow',
  },
};

const FILTER_TABS: Array<'All' | ModuleCategory> = [
  'All',
  'Partial Derivatives',
  'Optimization',
  'Visualization & AI',
  'Reference',
];

export function HomeView({ onNavigate }: HomeViewProps) {
  const [stageMode, setStageMode] = useState<StageMode>('saddle');
  const [paused, setPaused] = useState(false);
  const [activeTab, setActiveTab] = useState<'All' | ModuleCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STUDIO_MODULES.filter((m) => {
      const matchesTab = activeTab === 'All' || m.category === activeTab;
      if (!matchesTab) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.formula.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [activeTab, searchQuery]);

  const currentStage = STAGE_META[stageMode];

  return (
    <div className="space-y-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-7 sm:p-9 lg:col-span-6">
          <div className="space-y-5">
            <p className="text-xs font-medium tracking-wide text-violet-400">
              Smart Engineering Mathematics Studio
            </p>
            <h1 className="text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-[42px] [text-wrap:balance]">
              Multivariable Calculus, Visualized with Precision
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300/90 sm:text-[15px]">
              MultiCalc AI brings together Jacobian transformations, functional dependence tests,
              error propagation, Hessian extrema classification, Lagrange optimization, and
              interactive 3D surface plotting in one unified engineering workspace.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('jacobian')}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-500 whitespace-nowrap shrink-0"
            >
              Launch Jacobian Studio
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="inline-flex items-center rounded-xl border border-slate-700/80 bg-[#10182C] px-5 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
            >
              About the Studio
            </button>
          </div>
        </div>

        {/* Live Mathematical Stage */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-5 sm:p-6 lg:col-span-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-400">Live Mathematical Stage</p>
              <p className="mt-0.5 font-mono text-xs text-slate-200">{currentStage.eq}</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-lg border border-slate-800 bg-[#070B16] p-0.5">
                {(['saddle', 'wave', 'vector'] as StageMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setStageMode(mode)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      stageMode === mode
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {STAGE_META[mode].label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume animation' : 'Pause animation'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#070B16] text-slate-300 transition-colors hover:border-slate-600 hover:text-white shrink-0"
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <div className="my-3 overflow-hidden rounded-xl border border-slate-800/60">
            <HeroStageCanvas mode={stageMode} paused={paused} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>{currentStage.title}</span>
            <span className="font-mono text-slate-500">{currentStage.subtitle}</span>
          </div>
        </div>
      </section>

      {/* 4-Column Studio Capabilities */}
      <section aria-label="Studio capabilities" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-800/80 bg-[#0B1120]/80 p-5">
          <p className="font-mono text-2xl font-semibold text-violet-300 tabular-nums">08</p>
          <p className="mt-1.5 text-sm font-semibold text-white">Core Modules</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            From Jacobians to 3D surfaces and formula references
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-[#0B1120]/80 p-5">
          <p className="font-mono text-2xl font-semibold text-violet-300 tabular-nums">
            10<sup className="text-sm">−5</sup>
          </p>
          <p className="mt-1.5 text-sm font-semibold text-white">Central Difference Step</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            High-accuracy numerical partial derivatives on custom expressions
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-[#0B1120]/80 p-5">
          <p className="font-mono text-2xl font-semibold text-violet-300 tabular-nums">60 fps</p>
          <p className="mt-1.5 text-sm font-semibold text-white">Interactive 3D Mesh</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Real-time wireframe projection with pointer orbit controls
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-[#0B1120]/80 p-5">
          <p className="font-mono text-2xl font-semibold text-violet-300 tabular-nums">100%</p>
          <p className="mt-1.5 text-sm font-semibold text-white">Responsive Workspace</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Consistent matrix and graph legibility from mobile to desktop
          </p>
        </div>
      </section>

      {/* Module Directory */}
      <section className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-violet-400">Computational Suite</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
              Engineering Mathematics Modules
            </h2>
          </div>

          <div className="w-full sm:w-72">
            <label htmlFor="module-search" className="sr-only">
              Search modules
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="module-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter modules or formulas..."
                className="w-full rounded-xl border border-slate-800 bg-[#0B1120] py-2.5 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Filter modules by topic"
          className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800/80 bg-[#0B1120]/90 p-1.5"
        >
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              role="tab"
              type="button"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {filteredModules.length === 0 ? (
          <div className="rounded-2xl border border-slate-800/80 bg-[#0B1120]/70 p-10 text-center">
            <p className="text-sm font-medium text-slate-200">No matching modules found.</p>
            <p className="mt-1 text-xs text-slate-400">
              Try clearing your search filter or switching to the All tab.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredModules.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0B1120]/85 p-6 text-left transition-colors hover:border-violet-500/50 hover:bg-[#0E1529]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-400">
                      <span className="text-violet-400">{mod.number}</span>
                      <span className="mx-1.5 text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      {mod.category}
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-violet-400" />
                  </div>
                  <h3 className="text-lg font-bold text-white">{mod.title}</h3>
                  <p className="font-mono text-xs text-violet-300/90">{mod.formula}</p>
                  <p className="text-sm leading-relaxed text-slate-400">{mod.description}</p>
                </div>
                <p className="mt-5 border-t border-slate-800/70 pt-3 text-xs text-slate-500">
                  {mod.highlights}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Geometric Intuition CTA */}
      <section className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-7 sm:p-9 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <p className="text-xs font-medium text-violet-400">Geometric Intuition</p>
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
            Connect Symbolic Notation Directly to Spatial Behavior
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
            Every module pairs exact multivariable expressions with immediate geometric feedback—from
            Jacobian area distortion grids and Hessian contour saddles to Lagrange tangency curves.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('visual3d')}
              className="rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-500 whitespace-nowrap shrink-0"
            >
              Explore 3D Surfaces
            </button>
            <button
              type="button"
              onClick={() => onNavigate('formulas')}
              className="rounded-xl border border-slate-700/80 bg-[#10182C] px-4 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
            >
              Browse Formula Library
            </button>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="flex flex-col items-center justify-center rounded-xl border border-slate-800/80 bg-[#070B16] p-6 lg:col-span-5"
        >
          <svg viewBox="0 0 240 120" className="h-28 w-full max-w-[240px]">
            <defs>
              <linearGradient id="gradVec" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#8B5CF6" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
            </defs>
            <g stroke="rgba(148,163,184,0.18)" strokeWidth="1">
              <line x1="20" y1="95" x2="220" y2="95" />
              <line x1="40" y1="15" x2="40" y2="105" />
              <ellipse cx="120" cy="60" rx="70" ry="30" fill="none" strokeDasharray="4 4" />
              <ellipse cx="120" cy="60" rx="45" ry="19" fill="none" strokeDasharray="3 3" />
            </g>
            <line x1="120" y1="60" x2="180" y2="28" stroke="url(#gradVec)" strokeWidth="2.5" />
            <circle cx="180" cy="28" r="4" fill="#38BDF8" />
            <circle cx="120" cy="60" r="4" fill="#A78BFA" />
          </svg>
          <p className="mt-2 font-mono text-xs text-slate-300">∇f(x, y) = (∂f/∂x, ∂f/∂y)</p>
        </div>
      </section>
    </div>
  );
}
