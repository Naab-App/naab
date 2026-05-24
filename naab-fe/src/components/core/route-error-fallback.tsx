import { useRouter } from '@tanstack/react-router';
import { RouteErrorFallbackScreen } from '@/components/core/error-fallback-screen';
import { useHasConnectionIssue } from '@/hooks/core/online-status';

interface RouteErrorFallbackProps {
  error?: Error;
}

export function RouteErrorFallback(props: RouteErrorFallbackProps) {
  const router = useRouter();
  const hasConnectionIssue = useHasConnectionIssue();

  if (hasConnectionIssue) {
    return null;
  }

  return (
    <RouteErrorFallbackScreen
      error={props.error}
      onRetry={() => {
        void router.invalidate();
      }}
    />
  );
}
