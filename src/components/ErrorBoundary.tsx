import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('BuildRent page error:', error, info.componentStack);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleHome = (): void => {
    window.location.assign(import.meta.env.BASE_URL || '/');
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="error-screen" role="alert">
        <div className="error-screen__card">
          <span className="error-screen__badge" aria-hidden="true">
            !
          </span>
          <h1>Something went wrong</h1>
          <p>
            This page stopped working. Your saved data in this browser is safe. Reload the page to try
            again, or go back to the home page.
          </p>
          {this.state.message ? <code className="error-screen__detail">{this.state.message}</code> : null}
          <div className="error-screen__actions">
            <button type="button" className="btn btn-brand" onClick={this.handleReload}>
              Reload Page
            </button>
            <button type="button" className="btn btn-outline-ink" onClick={this.handleHome}>
              Go to Home
            </button>
          </div>
        </div>
      </main>
    );
  }
}
