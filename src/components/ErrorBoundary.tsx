import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  resetKey: string;
  onResetToHome: () => void;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          className="mx-auto max-w-xl rounded-2xl border border-rose-500/40 bg-[#0B1120]/95 p-6 text-center space-y-4"
        >
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-white">Module Recovery Mode</h2>
            <p className="text-xs leading-relaxed text-slate-300">{this.state.message}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reload Module
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                this.props.onResetToHome();
              }}
              className="inline-flex min-h-[40px] items-center rounded-xl border border-slate-700 bg-[#070B16] px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white"
            >
              Return Home
            </button>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
