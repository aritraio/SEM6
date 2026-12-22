import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from './Button';
import { ErrorState } from './ErrorState';

interface Props {
  children: ReactNode;
  resetKey?: string;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override componentDidUpdate(prevProps: Props): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Keep client console free of sensitive payloads; rely on fallback UI.
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-lg px-4 py-12">
          <ErrorState
            title="Something went wrong"
            description="This page hit an unexpected error. Your saved notes and progress are safe on this device."
            actions={
              <>
                <Button onClick={() => window.location.reload()}>Reload app</Button>
                <Link
                  to="/"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-surface-2 px-4 py-2 text-base font-semibold text-fg hover:border-accent/40"
                >
                  Go home
                </Link>
              </>
            }
          />
        </div>
      );
    }
    return this.props.children;
  }
}
