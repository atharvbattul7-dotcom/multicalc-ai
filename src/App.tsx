import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  Bot,
  Box,
  Compass,
  Grid,
  Home,
  Info,
  Loader2,
  LogOut,
  Menu,
  Scale,
  TrendingUp,
  X,
} from 'lucide-react';
import { STUDIO_MODULES, type StudioRoute } from './data/studioData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OwnerAuthGate, type OwnerSessionContextValue } from './components/OwnerAuthGate';
import { HomeView } from './components/views/HomeView';

// Code-split secondary studios so initial landing payload loads fast on mobile networks
const AboutView = lazy(() =>
  import('./components/views/AboutView').then((m) => ({ default: m.AboutView }))
);
const DependenceView = lazy(() =>
  import('./components/views/DependenceView').then((m) => ({ default: m.DependenceView }))
);
const ErrorsView = lazy(() =>
  import('./components/views/ErrorsView').then((m) => ({ default: m.ErrorsView }))
);
const ExtremaView = lazy(() =>
  import('./components/views/ExtremaView').then((m) => ({ default: m.ExtremaView }))
);
const FormulaLibraryView = lazy(() =>
  import('./components/views/FormulaLibraryView').then((m) => ({ default: m.FormulaLibraryView }))
);
const JacobianView = lazy(() =>
  import('./components/views/JacobianView').then((m) => ({ default: m.JacobianView }))
);
const LagrangeView = lazy(() =>
  import('./components/views/LagrangeView').then((m) => ({ default: m.LagrangeView }))
);
const TutorView = lazy(() =>
  import('./components/views/TutorView').then((m) => ({ default: m.TutorView }))
);
const Visual3DView = lazy(() =>
  import('./components/views/Visual3DView').then((m) => ({ default: m.Visual3DView }))
);

const MODULE_ICONS: Record<Exclude<StudioRoute, 'home' | 'about'>, typeof Grid> = {
  jacobian: Grid,
  dependence: Activity,
  errors: Scale,
  extrema: TrendingUp,
  lagrange: Compass,
  visual3d: Box,
  tutor: Bot,
  formulas: BookOpen,
};

const BREADCRUMB_MAP: Record<StudioRoute, string> = {
  home: 'Studio / Homepage',
  about: 'Studio / About Studio',
  jacobian: 'Module 01 / Jacobian Calculator',
  dependence: 'Module 02 / Functional Dependence',
  errors: 'Module 03 / Errors and Approximations',
  extrema: 'Module 04 / Maxima and Minima',
  lagrange: 'Module 05 / Lagrange Multipliers',
  tutor: 'Module 06 / AI Math Tutor',
  formulas: 'Module 07 / Formula Library & Quiz Center',
  visual3d: 'Module 08 / 3D Visualization',
};

const VALID_ROUTES = new Set<StudioRoute>(Object.keys(BREADCRUMB_MAP) as StudioRoute[]);

function readRouteFromHash(): StudioRoute {
  if (typeof window === 'undefined') return 'home';
  const cleaned = window.location.hash.replace(/^#\/?/, '').trim() as StudioRoute;
  return VALID_ROUTES.has(cleaned) ? cleaned : 'home';
}

function ModuleLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[320px] items-center justify-center gap-3 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-8 text-xs font-medium text-slate-300"
    >
      <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
      Loading mathematical module...
    </div>
  );
}

function StudioShell({ session }: { session: OwnerSessionContextValue }) {
  const [route, setRoute] = useState<StudioRoute>(() => readRouteFromHash());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [extremaExprOverride, setExtremaExprOverride] = useState<string | undefined>(undefined);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(readRouteFromHash());
      setMobileMenuOpen(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (next: StudioRoute) => {
    setRoute(next);
    setMobileMenuOpen(false);
    const targetHash = next === 'home' ? '' : `#/${next}`;
    if (typeof window !== 'undefined' && window.location.hash !== targetHash) {
      if (targetHash) {
        window.history.pushState(null, '', targetHash);
      } else {
        window.history.pushState(null, '', window.location.pathname + window.location.search);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalyzeExtremaFrom3D = (expr: string) => {
    setExtremaExprOverride(expr);
    navigate('extrema');
  };

  const isCalculatorsActive =
    route === 'jacobian' ||
    route === 'dependence' ||
    route === 'errors' ||
    route === 'extrema' ||
    route === 'lagrange';

  return (
    <div className="studio-grid-bg flex min-h-screen text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Persistent Sidebar */}
      <aside
        aria-label="Sidebar navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-[272px] max-w-[85vw] shrink-0 flex-col justify-between border-r border-slate-800/80 bg-[#070B16]/95 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:w-[264px] lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col overflow-y-auto px-4 py-5">
          {/* Brand */}
          <div className="flex items-center justify-between gap-2 pb-6">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-3 text-left"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-500/40 bg-violet-600/20 font-mono text-base font-bold text-violet-300">
                Σ
              </span>
              <span>
                <span className="block text-sm font-bold tracking-tight text-white">
                  MultiCalc AI
                </span>
                <span className="block text-[11px] text-slate-400">Engineering Math Studio</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav aria-label="Studio modules" className="space-y-6">
            <div>
              <p className="mb-2 px-2.5 text-[11px] font-medium text-slate-500">Overview</p>
              <ul className="space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('home')}
                    className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                      route === 'home'
                        ? 'border border-violet-500/40 bg-violet-600/15 text-white'
                        : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                    }`}
                  >
                    <Home className="h-4 w-4 shrink-0 text-slate-400" />
                    <span>Homepage</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('about')}
                    className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                      route === 'about'
                        ? 'border border-violet-500/40 bg-violet-600/15 text-white'
                        : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                    }`}
                  >
                    <Info className="h-4 w-4 shrink-0 text-slate-400" />
                    <span>About Studio</span>
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <p className="mb-2 px-2.5 text-[11px] font-medium text-slate-500">
                Computational Modules
              </p>
              <ul className="space-y-1">
                {STUDIO_MODULES.map((mod) => {
                  const Icon = MODULE_ICONS[mod.id];
                  const active = route === mod.id;
                  return (
                    <li key={mod.id}>
                      <button
                        type="button"
                        onClick={() => navigate(mod.id)}
                        className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                          active
                            ? 'border border-violet-500/40 bg-violet-600/15 text-white'
                            : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active ? 'text-violet-300' : 'text-slate-400'
                            }`}
                          />
                          <span className="truncate">{mod.navLabel}</span>
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {mod.number}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </nav>
        </div>

        <div className="space-y-2.5 border-t border-slate-800/80 px-5 py-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-mono text-[11px] text-slate-400" title={session.user.email ?? undefined}>
              {session.user.email}
            </span>
            <span className="shrink-0 font-mono text-[11px] text-violet-300">Private</span>
          </div>
          <button
            type="button"
            data-testid="sidebar-lock-btn"
            onClick={() => void session.signOutOwner()}
            className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#0B1120] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Lock &amp; Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-800/80 bg-[#070B16]/90 px-4 py-3 backdrop-blur-md sm:gap-6 sm:px-5 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#0B1120] text-slate-300 hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="truncate text-xs font-medium text-slate-300">
              {BREADCRUMB_MAP[route]}
            </span>
          </div>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            {[
              { label: 'Home', target: 'home' as StudioRoute, active: route === 'home' },
              {
                label: 'Calculators',
                target: 'jacobian' as StudioRoute,
                active: isCalculatorsActive,
              },
              { label: '3D Studio', target: 'visual3d' as StudioRoute, active: route === 'visual3d' },
              { label: 'Formulas', target: 'formulas' as StudioRoute, active: route === 'formulas' },
              { label: 'About', target: 'about' as StudioRoute, active: route === 'about' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.target)}
                className={`border-b-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  item.active
                    ? 'border-violet-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('tutor')}
              className="min-h-[38px] rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500 whitespace-nowrap shrink-0 sm:px-4"
            >
              Open AI Tutor
            </button>
            <button
              type="button"
              onClick={() => void session.signOutOwner()}
              aria-label="Lock and sign out"
              title="Lock & Sign Out"
              className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-[#0B1120] text-slate-300 transition-colors hover:border-slate-600 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-6 sm:px-5 sm:py-7 lg:px-8">
          <ErrorBoundary resetKey={route} onResetToHome={() => navigate('home')}>
            <Suspense fallback={<ModuleLoadingFallback />}>
              {route === 'home' && <HomeView onNavigate={navigate} />}
              {route === 'about' && <AboutView onNavigate={navigate} />}
              {route === 'jacobian' && <JacobianView onNavigate={navigate} />}
              {route === 'dependence' && <DependenceView onNavigate={navigate} />}
              {route === 'errors' && <ErrorsView onNavigate={navigate} />}
              {route === 'extrema' && (
                <ExtremaView onNavigate={navigate} initialExpr={extremaExprOverride} />
              )}
              {route === 'lagrange' && <LagrangeView onNavigate={navigate} />}
              {route === 'visual3d' && (
                <Visual3DView
                  onNavigate={navigate}
                  onAnalyzeExtrema={handleAnalyzeExtremaFrom3D}
                />
              )}
              {route === 'tutor' && (
                <TutorView onNavigate={navigate} getIdToken={session.getIdToken} />
              )}
              {route === 'formulas' && <FormulaLibraryView onNavigate={navigate} />}
            </Suspense>
          </ErrorBoundary>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-800/80 px-4 py-5 sm:px-5 lg:px-8">
          <div className="mx-auto flex max-w-[1220px] flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
            <p>MultiCalc AI · Smart Engineering Mathematics Studio</p>
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="min-h-[32px] transition-colors hover:text-white"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => navigate('formulas')}
                className="min-h-[32px] transition-colors hover:text-white"
              >
                Formula Library
              </button>
              <button
                type="button"
                onClick={() => navigate('about')}
                className="min-h-[32px] transition-colors hover:text-white"
              >
                About
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <OwnerAuthGate>{(session) => <StudioShell session={session} />}</OwnerAuthGate>
  );
}
