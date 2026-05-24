import { useCallback } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useNavigate } from '@tanstack/react-router';

type Route = FileRouteTypes['fullPaths'];

interface UseUrlTabFilterArgs<TTab extends string> {
  to: Route;
  defaultTab: TTab;
  currentTab: TTab | undefined;
}

function tabSearchValue<TTab extends string>(
  tab: TTab,
  defaultTab: TTab
): TTab | undefined {
  return tab === defaultTab ? undefined : tab;
}

export function useUrlTabFilter<TTab extends string>(
  args: UseUrlTabFilterArgs<TTab>
): {
  tabFilter: TTab;
  onTabFilterChange: (value: TTab) => void;
} {
  const navigate = useNavigate();
  const to = args.to;
  const defaultTab = args.defaultTab;

  const onTabFilterChange = useCallback(
    (value: TTab) => {
      navigate({
        to,
        from: to,
        search: (prev: Record<string, unknown>) => ({
          ...prev,
          tab: tabSearchValue(value, defaultTab)
        }),
        replace: true
      });
    },
    [defaultTab, navigate, to]
  );

  return {
    tabFilter: args.currentTab ?? defaultTab,
    onTabFilterChange
  };
}
