import { useCallback } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useNavigate } from '@tanstack/react-router';

export function useUrlFilterSync(to: FileRouteTypes['fullPaths']) {
  const navigate = useNavigate();

  return useCallback(
    (encoded: string | undefined) => {
      navigate({
        to,
        search: (prev: Record<string, unknown>) => ({
          ...prev,
          filters: encoded
        }),
        replace: true
      });
    },
    [navigate, to]
  );
}
