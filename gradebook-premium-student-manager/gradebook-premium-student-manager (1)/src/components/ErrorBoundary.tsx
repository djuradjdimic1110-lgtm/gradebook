import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Дошло је до неочекиване грешке у апликацији.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('GradeBook ErrorBoundary:', error);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendly = `Грешка базе података (${parsed.operationType || 'операција'}): ${parsed.error}`;
        }
      } catch {
        // Not JSON
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-main)] text-[var(--text-primary)]">
          <div className="w-full max-w-md rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <div className="flex items-center gap-2.5 text-[var(--status-error)] mb-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Потребно је освежавање
              </h2>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-4 break-words">
              {friendly}
            </p>
            <button
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2 text-xs font-medium transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Освежи апликацију
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
