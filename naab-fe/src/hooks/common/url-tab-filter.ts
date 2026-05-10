import { useCallback } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useNavigate } from '@tanstack/react-router';

type Route = FileRouteTypes['fullPaths'];

interface UseUrlTabFilterArgs<TTab extends string> {
  to: Route;
  defaultTab: TTab;
  currentTab: string | undefined;
}

export interface UrlTabFilterResultHook<TTab extends string> {
  tabFilter: TTab;
  onTabFilterChange: (value: TTab) => void;
}

export function useUrlTabFilter<TTab extends string>(
  args: UseUrlTabFilterArgs<TTab>
): UrlTabFilterResultHook<TTab> {
  const navigate = useNavigate();
  const tabFilter = (args.currentTab ?? args.defaultTab) as TTab;

  const onTabFilterChange = useCallback(
    (value: TTab) => {
      navigate({
        to: args.to,
        search: (prev: Record<string, unknown>) => ({
          ...prev,
          tab: value === args.defaultTab ? undefined : value
        })
      });
    },
    [navigate, args.to, args.defaultTab]
  );

  return { tabFilter, onTabFilterChange };
}
