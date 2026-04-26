import { Component, type ErrorInfo, type ReactNode } from 'react';
import { captureException } from '@/integrations/sentry/facade';
import { SentryErrorFallback } from '@/components/core/sentry-error-fallback';

interface SentryRootBoundaryProps {
  children: ReactNode;
}

interface SentryRootBoundaryState {
  error: unknown;
  componentStack: string;
  eventId: string;
}

const cleanState: SentryRootBoundaryState = {
  error: null,
  componentStack: '',
  eventId: ''
};

export class SentryRootBoundary extends Component<
  SentryRootBoundaryProps,
  SentryRootBoundaryState
> {
  state = cleanState;

  static getDerivedStateFromError(error: unknown): SentryRootBoundaryState {
    return {
      ...cleanState,
      error
    };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    const componentStack = info.componentStack ?? '';
    const eventId =
      captureException(error, {
        source: 'root_error_boundary',
        componentStack
      }) ?? '';

    this.setState({
      error,
      componentStack,
      eventId
    });
  }

  resetError = () => {
    this.setState(cleanState);
  };

  render() {
    if (this.state.error !== null) {
      return (
        <SentryErrorFallback
          error={this.state.error}
          componentStack={this.state.componentStack}
          eventId={this.state.eventId}
          resetError={this.resetError}
        />
      );
    }

    return this.props.children;
  }
}
