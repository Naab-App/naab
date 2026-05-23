import { useCallback } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useNavigate } from '@tanstack/react-router';

export function useUrlTabFilter<TTab extends string>(args: {
  to: FileRouteTypes['fullPaths'];
  defaultTab: TTab;
  currentTab: string | undefined;
}) {
  const navigate = useNavigate();

  return {
    tabFilter: (args.currentTab ?? args.defaultTab) as TTab,
    onTabFilterChange: useCallback(
      (value: TTab) =>
        navigate({
          to: args.to,
          from: args.to,
          search: (prev: Record<string, unknown>) => ({
            ...prev,
            tab: value === args.defaultTab ? undefined : value
          })
        }),
      [args.defaultTab, args.to, navigate]
    )
  };
}
