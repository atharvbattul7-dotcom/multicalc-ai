import React from 'react';
import type { StudioRoute } from '../../data/studioData';

interface ModuleHeaderProps {
  number: string;
  category: string;
  title: string;
  description: string;
  formula?: string;
  actionLabel?: string;
  actionTarget?: StudioRoute;
  onNavigate?: (route: StudioRoute) => void;
}

export function ModuleHeader({
  number,
  category,
  title,
  description,
  formula,
  actionLabel,
  actionTarget,
  onNavigate,
}: ModuleHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-slate-800/80 pb-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-2">
        <p className="font-mono text-xs tracking-wide text-slate-400">
          <span className="text-violet-400">{number}</span>
          <span className="mx-2 text-slate-600" aria-hidden="true">
            ·
          </span>
          <span>{category}</span>
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
          {title}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-[15px]">
          {description}
        </p>
      </div>

      {(formula || (actionLabel && actionTarget && onNavigate)) && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {formula && (
            <div className="max-w-full break-words rounded-lg border border-slate-800 bg-[#0D1426] px-3.5 py-2 font-mono text-xs text-slate-200 sm:whitespace-nowrap">
              {formula}
            </div>
          )}
          {actionLabel && actionTarget && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate(actionTarget)}
              className="min-h-[38px] rounded-lg border border-slate-700/80 bg-[#0E1528] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-violet-500/60 hover:text-white whitespace-nowrap shrink-0"
            >
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </header>
  );
}
