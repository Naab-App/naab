import { useCallback, useRef, useState } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import { i18n } from '@/integrations/i18n/config';
import { useThrottler } from '@tanstack/react-pacer';
import { toast } from 'sonner';
import { Tabs } from '@/components/common/custom-tabs';
import type { DataTableHook } from '@/hooks/common/data-table';

interface DataTableTabsProps<TData> {
  dataTable: DataTableHook<TData>;
  tabsConfig: DataTableTabsConfig<TData>;
  onTabHover?: (value: string) => void;
  onTabPrefetch?: (value: string) => Promise<void>;
  allLabel?: string;
}

const HOVER_PREFETCH_THROTTLE_MS = 120;

export function DataTableTabs<TData>(props: DataTableTabsProps<TData>) {
  const { dataTable, tabsConfig, onTabHover, onTabPrefetch, allLabel } = props;
  const [pendingTab, setPendingTab] = useState<string | null>(null);
  const inFlightPrefetches = useRef<Map<string, Promise<void>>>(new Map());
  const activeTab = dataTable.tabFilter;
  const onTabChange = dataTable.handleTabChange;

  const prefetchTab = useCallback(
    (value: string) => {
      if (!onTabPrefetch || value === activeTab) {
        return Promise.resolve();
      }
      const existingPrefetch = inFlightPrefetches.current.get(value);
      if (existingPrefetch) {
        return existingPrefetch;
      }
      const prefetchPromise = Promise.resolve(onTabPrefetch(value)).finally(
        () => {
          inFlightPrefetches.current.delete(value);
        }
      );
      inFlightPrefetches.current.set(value, prefetchPromise);

      return prefetchPromise;
    },
    [activeTab, onTabPrefetch]
  );
  const hoverPrefetchThrottler = useThrottler(
    (value: string) => {
      void prefetchTab(value).catch(() => undefined);
    },
    {
      wait: HOVER_PREFETCH_THROTTLE_MS,
      leading: true,
      trailing: true
    },
    () => null
  );

  const handleTabHover = useCallback(
    (value: string) => {
      hoverPrefetchThrottler.maybeExecute(value);
      onTabHover?.(value);
    },
    [hoverPrefetchThrottler, onTabHover]
  );

  const handleTabChange = useCallback(
    async (value: string) => {
      if (value === activeTab || pendingTab) {
        return;
      }
      setPendingTab(value);
      try {
        await prefetchTab(value);
        onTabChange(value);
      } catch {
        toast.error(i18n.t('errors.default'));

        return;
      } finally {
        setPendingTab(null);
      }
    },
    [activeTab, onTabChange, pendingTab, prefetchTab]
  );

  return (
    <Tabs
      tabs={tabsConfig.tabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      onTabHover={handleTabHover}
      allLabel={allLabel}
      tabMinWidth={tabsConfig.tabMinWidth}
      tabMaxWidth={tabsConfig.tabMaxWidth}
      isDisabled={pendingTab !== null}
      showAllTab
    />
  );
}
