import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AppErrorFallback } from '@/components/core/app-error-fallback';

export class RootErrorBoundary extends Component<
  { children: ReactNode },
  { error: unknown | null }
> {
  state: { error: unknown | null } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error(error, info.componentStack);
  }

  render() {
    if (this.state.error !== null) {
      return (
        <AppErrorFallback
          error={this.state.error}
          resetError={() => this.setState({ error: null })}
        />
      );
    }

    return this.props.children;
  }
}
