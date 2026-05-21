import { useCallback } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useNavigate } from '@tanstack/react-router';

export function useUrlTabFilter<TTab extends string>(args: {
  to: FileRouteTypes['fullPaths'];
  defaultTab: TTab;
  currentTab: string | undefined;
}): {
  tabFilter: TTab;
  onTabFilterChange: (value: TTab) => void;
} {
  const navigate = useNavigate();
  const { to, defaultTab, currentTab } = args;

  const onTabFilterChange = useCallback(
    (value: TTab) =>
      navigate({
        to,
        search: (prev: Record<string, unknown>) => ({
          ...prev,
          tab: value === defaultTab ? undefined : value
        })
      }),
    [navigate, to, defaultTab]
  );

  return {
    tabFilter: (currentTab ?? defaultTab) as TTab,
    onTabFilterChange
  };
}
