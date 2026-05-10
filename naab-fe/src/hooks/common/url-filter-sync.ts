import { useCallback } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useNavigate } from '@tanstack/react-router';

type Route = FileRouteTypes['fullPaths'];

interface UseUrlFilterSyncArgs {
  to: Route;
}

export interface UrlFilterSyncResultHook {
  onFiltersChange: (encoded: string | undefined) => void;
}

export function useUrlFilterSync(
  args: UseUrlFilterSyncArgs
): UrlFilterSyncResultHook {
  const navigate = useNavigate();

  const onFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        to: args.to,
        from: args.to,
        search: (prev: Record<string, unknown>) => ({
          ...prev,
          filters: encoded
        }),
        replace: true
      });
    },
    [navigate, args.to]
  );

  return { onFiltersChange };
}
