import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Keep error handling silent in production UI.
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#F5F3EF] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#FCFBFA] border border-[#DDD8CE] p-8 text-center shadow-[0_12px_32px_rgba(24,26,25,0.06)]">
            <h1 className="font-display text-2xl font-medium tracking-tight text-[#181A19]">
              Something went wrong
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#555956]">
              An unexpected display error occurred. Reload the page to restore the portfolio.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#1E4D3B] hover:bg-[#15382B] px-5 py-2.5 text-sm font-medium text-[#FCFBFA] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCFBFA]"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
