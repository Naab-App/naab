import { useCallback } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useNavigate } from '@tanstack/react-router';

type Route = FileRouteTypes['fullPaths'];

interface UseUrlFilterSyncArgs {
  to: Route;
}

export function useUrlFilterSync(args: UseUrlFilterSyncArgs) {
  const navigate = useNavigate();
  const to = args.to;

  return {
    onFiltersChange: useCallback(
      (encoded: string | undefined) => {
        navigate({
          to,
          from: to,
          search: (prev: Record<string, unknown>) => ({
            ...prev,
            filters: encoded
          }),
          replace: true
        });
      },
      [navigate, to]
    )
  };
}
