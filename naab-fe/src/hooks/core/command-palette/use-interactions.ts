import {
  type KeyboardEvent as ReactKeyboardEvent,
  type MutableRefObject,
  useCallback,
  useEffect,
  useRef
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import type { CommandPaletteItem } from '@/constants/core/command-palette';
import { ENTITY_LIST_NAV_ITEMS } from '@/constants/core/command-palette';
import { useDirection } from '@/hooks/common/direction';
import {
  DRILLDOWN_SEARCH_LIMIT,
  ENTITY_SEARCH_BUCKETS,
  NESTED_STEP_PREFETCH_STALE_TIME_MS,
  type UnifiedSearchBucket
} from '@/hooks/core/command-palette/constants';
import { queries as commandPaletteQueries } from '@/lib/convex/data/command-palette/queries';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { useDialogsStore } from '@/stores/dialogs/store';

interface UseCommandPaletteInteractionsOptions {
  flatItems: CommandPaletteItem[];
  selectedIdRef: MutableRefObject<string | undefined>;
  close: () => void;
  goBack: () => void;
  canGoBack: boolean;
  currentLevelQueryLength: number;
}

export function useCommandPaletteInteractions(
  options: UseCommandPaletteInteractionsOptions
) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setEnterPressed = useDialogsStore((state) => state.setEnterPressed);
  const direction = useDirection();
  const isRtl = direction === 'rtl';
  const drillInKey: 'ArrowLeft' | 'ArrowRight' = isRtl
    ? 'ArrowLeft'
    : 'ArrowRight';
  const backKey: 'ArrowLeft' | 'ArrowRight' = isRtl
    ? 'ArrowRight'
    : 'ArrowLeft';

  const flatItemsRef = useRef(options.flatItems);
  flatItemsRef.current = options.flatItems;

  const canGoBackRef = useRef(options.canGoBack);
  canGoBackRef.current = options.canGoBack;

  const currentQueryLengthRef = useRef(options.currentLevelQueryLength);
  currentQueryLengthRef.current = options.currentLevelQueryLength;

  const prefetchUnifiedSearchBucket = useCallback(
    (bucket: UnifiedSearchBucket) => {
      void queryClient
        .prefetchQuery({
          ...commandPaletteQueries.unifiedEntitySearch({
            search: '',
            limitPerGroup: DRILLDOWN_SEARCH_LIMIT,
            buckets: [bucket]
          }),
          staleTime: NESTED_STEP_PREFETCH_STALE_TIME_MS
        })
        .catch(() => undefined);
    },
    [queryClient]
  );

  const prefetchNestedStepData = useCallback(
    (item: CommandPaletteItem | undefined) => {
      if (!item?.onOpenSubLevel) {
        return;
      }

      if (item.id === 'navigation.patients') {
        prefetchUnifiedSearchBucket('patients');

        return;
      }

      if (item.id === 'navigation.staff') {
        prefetchUnifiedSearchBucket('staff');

        return;
      }

      if (item.id === 'navigation.sales') {
        void queryClient
          .prefetchQuery({
            ...invoiceQueries.list({ limit: DRILLDOWN_SEARCH_LIMIT }),
            staleTime: NESTED_STEP_PREFETCH_STALE_TIME_MS
          })
          .catch(() => undefined);

        return;
      }

      const entityNavItem = ENTITY_LIST_NAV_ITEMS.find(
        (entry) => entry.id === item.id
      );
      if (entityNavItem) {
        prefetchUnifiedSearchBucket(
          ENTITY_SEARCH_BUCKETS[entityNavItem.entityType]
        );
      }
    },
    [prefetchUnifiedSearchBucket, queryClient]
  );

  const onItemIntent = useCallback(
    (itemId: string | undefined) => {
      const item = flatItemsRef.current.find((row) => row.id === itemId);
      prefetchNestedStepData(item);
    },
    [prefetchNestedStepData]
  );

  useEffect(() => {
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Enter') {
        setEnterPressed(false);
      }
    };
    const releaseEnterGuard = () => setEnterPressed(false);

    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('blur', releaseEnterGuard);

    return () => {
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('blur', releaseEnterGuard);
    };
  }, [setEnterPressed]);

  const onSelectedIdChange = useCallback((selectedId: string | undefined) => {
    if (
      selectedId &&
      !flatItemsRef.current.some((item) => item.id === selectedId)
    ) {
      options.selectedIdRef.current = undefined;

      return;
    }

    options.selectedIdRef.current = selectedId;
  }, [options.selectedIdRef]);

  const onSelectedItemIntent = useCallback(
    (selectedId: string | undefined) => {
      const items = flatItemsRef.current;
      const selectedIndex = items.findIndex((item) => item.id === selectedId);

      if (selectedIndex === -1) {
        return;
      }

      const likelyNextItems = [
        items[selectedIndex],
        items[selectedIndex - 1],
        items[selectedIndex + 1]
      ];

      likelyNextItems.forEach((item) => {
        if (item) {
          prefetchNestedStepData(item);
        }
      });
    },
    [prefetchNestedStepData]
  );

  useEffect(() => {
    if (!options.selectedIdRef.current) {
      return;
    }

    const exists = options.flatItems.some(
      (item) => item.id === options.selectedIdRef.current
    );
    if (!exists) {
      options.selectedIdRef.current = undefined;
    }
  }, [options.flatItems, options.selectedIdRef]);

  const onSelectItem = useCallback(
    (item: CommandPaletteItem) => {
      if (item.onSelect) {
        if (item.closeOnSelect ?? true) {
          options.close();
        }
        item.onSelect();

        return;
      }

      if (!item.to) return;
      options.close();
      router.navigate({ to: item.to });
    },
    [options.close, router]
  );

  const openSubLevel = useCallback(() => {
    const selected = flatItemsRef.current.find(
      (item) => item.id === options.selectedIdRef.current
    );
    if (!selected?.onOpenSubLevel) {
      return false;
    }
    selected.onOpenSubLevel();

    return true;
  }, [options.selectedIdRef]);

  const onKeyDown = useCallback(
    (event: ReactKeyboardEvent) => {
      if (event.key === 'Enter') {
        const selected = flatItemsRef.current.find(
          (item) => item.id === options.selectedIdRef.current
        );

        if (selected?.id.startsWith('invoice.')) {
          setEnterPressed(true);
        }

        return;
      }

      if (event.key === drillInKey) {
        const didOpen = openSubLevel();
        if (didOpen) {
          event.preventDefault();
          event.stopPropagation();
        }

        return;
      }

      const shouldGoBack = event.key === backKey || event.key === 'Backspace';
      if (!shouldGoBack || !canGoBackRef.current) {
        return;
      }

      if (event.key === 'Backspace' && currentQueryLengthRef.current > 0) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      options.goBack();
    },
    [drillInKey, backKey, options.goBack, openSubLevel, options.selectedIdRef, setEnterPressed]
  );

  return {
    onSelectedIdChange,
    onSelectedItemIntent,
    onItemIntent,
    onSelectItem,
    openSubLevel,
    onKeyDown,
    drillInKey,
    backKey
  };
}
