import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AppErrorFallback } from '@/components/core/app-error-fallback';

interface RootErrorBoundaryProps {
  children: ReactNode;
}

interface RootErrorBoundaryState {
  error: unknown | null;
}

const cleanState: RootErrorBoundaryState = {
  error: null
};

export class RootErrorBoundary extends Component<
  RootErrorBoundaryProps,
  RootErrorBoundaryState
> {
  state = cleanState;

  static getDerivedStateFromError(error: unknown): RootErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error(error, info.componentStack);
  }

  resetError = () => {
    this.setState(cleanState);
  };

  render() {
    if (this.state.error !== null) {
      return (
        <AppErrorFallback
          error={this.state.error}
          resetError={this.resetError}
        />
      );
    }

    return this.props.children;
  }
}
