import { useCallback } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useNavigate } from '@tanstack/react-router';

export function useUrlFilterSync(args: { to: FileRouteTypes['fullPaths'] }) {
  const navigate = useNavigate();

  const onFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        to: args.to,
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
