import { useCallback } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useNavigate } from '@tanstack/react-router';

type Route = FileRouteTypes['fullPaths'];

interface UseUrlHighlightArgs {
  to: Route;
  highlightId: string | undefined;
}

export interface UrlHighlightResultHook {
  highlightedRowId: string | undefined;
  onHighlightHandled: () => void;
}

export function useUrlHighlight(
  args: UseUrlHighlightArgs
): UrlHighlightResultHook {
  const navigate = useNavigate();

  const onHighlightHandled = useCallback(() => {
    navigate({
      to: args.to,
      search: (prev: Record<string, unknown>) => ({
        ...prev,
        highlightId: undefined
      }),
      replace: true
    });
  }, [navigate, args.to]);

  return {
    highlightedRowId: args.highlightId,
    onHighlightHandled
  };
}
