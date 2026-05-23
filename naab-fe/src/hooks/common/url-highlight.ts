import { useCallback } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useNavigate } from '@tanstack/react-router';

type Route = FileRouteTypes['fullPaths'];

export function useUrlHighlight(to: Route) {
  const navigate = useNavigate();

  return useCallback(() => {
    navigate({
      to,
      search: (prev: Record<string, unknown>) => ({
        ...prev,
        highlightId: undefined
      }),
      replace: true
    });
  }, [navigate, to]);
}
