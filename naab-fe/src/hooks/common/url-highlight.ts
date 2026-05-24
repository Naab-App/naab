import { useCallback } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useNavigate } from '@tanstack/react-router';

type Route = FileRouteTypes['fullPaths'];

interface UseUrlHighlightArgs {
  to: Route;
  highlightId: string | undefined;
}

export interface UseUrlHighlightResult {
  highlightedRowId: string | undefined;
  onHighlightHandled: () => void;
}

export function useUrlHighlight(args: UseUrlHighlightArgs): UseUrlHighlightResult {
  const navigate = useNavigate();
  const onHighlightHandled = useCallback(() => {
    if (!args.highlightId) {
      return;
    }
    navigate({
      to: args.to,
      search: (prev: Record<string, unknown>) => ({
        ...prev,
        highlightId: undefined
      }),
      replace: true
    });
  }, [args.highlightId, args.to, navigate]);

  return { highlightedRowId: args.highlightId, onHighlightHandled };
}
