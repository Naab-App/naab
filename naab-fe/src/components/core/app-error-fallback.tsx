import { RouteErrorFallbackScreen } from '@/components/core/error-fallback-screen';

export function AppErrorFallback(props: {
  error: unknown;
  resetError: () => void;
}) {
  return (
    <RouteErrorFallbackScreen error={props.error} onRetry={props.resetError} />
  );
}
