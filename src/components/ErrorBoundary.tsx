import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, ErrorInfo, ReactNode } from 'react';
import { STORAGE_KEY } from '../utils/storage';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'שגיאה בלתי צפויה באפליקציה',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ElectroHub runtime error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access failures
    }
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="glass-panel w-full max-w-md space-y-5 p-6 text-right">
          <div className="flex items-center gap-3">
            <div className="vision-icon-badge flex h-10 w-10 shrink-0 items-center justify-center text-red-500 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight txt-primary sm:text-3xl">
                אירעה שגיאה בטעינת המערכת
              </h1>
              <p className="mono-num text-xs txt-muted">{this.state.errorMessage}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-racing flex items-center gap-2 px-4 py-2 text-xs font-bold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>טען מחדש</span>
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="btn-surface px-4 py-2 text-xs font-bold text-red-600 dark:text-red-400"
            >
              איפוס נתונים מקומיים וטעינה
            </button>
          </div>
        </div>
      </div>
    );
  }
}
