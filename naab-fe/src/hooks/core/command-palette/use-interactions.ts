import {
  type KeyboardEvent as ReactKeyboardEvent,
  type MutableRefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import type { CommandPaletteItem } from '@/constants/core/command-palette';
import { ENTITY_LIST_NAV_ITEMS } from '@/constants/core/command-palette';
import type { CommandPaletteUnifiedEntitySearchQueryParams } from '@/lib/convex/data/command-palette';
import { queries as commandPaletteQueries } from '@/lib/convex/data/command-palette/queries';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { useDirection } from '@/hooks/common/direction';
import {
  DRILLDOWN_SEARCH_LIMIT,
  ENTITY_SEARCH_BUCKETS,
  NESTED_STEP_PREFETCH_STALE_TIME_MS
} from '@/hooks/core/command-palette/constants';
import { useDialogsStore } from '@/stores/dialogs/store';

type UnifiedSearchBucket = NonNullable<
  CommandPaletteUnifiedEntitySearchQueryParams['buckets']
>[number];

interface UseCommandPaletteInteractionsOptions {
  close: () => void;
  canGoBack: boolean;
  goBack: () => void;
  flatItems: CommandPaletteItem[];
  selectedIdRef: MutableRefObject<string | undefined>;
  currentQueryLengthRef: MutableRefObject<number>;
}

export function useCommandPaletteInteractions(
  options: UseCommandPaletteInteractionsOptions
) {
  const {
    close,
    canGoBack,
    goBack,
    flatItems,
    selectedIdRef,
    currentQueryLengthRef
  } = options;
  const router = useRouter();
  const queryClient = useQueryClient();
  const setEnterPressed = useDialogsStore((state) => state.setEnterPressed);
  const direction = useDirection();

  const flatItemsRef = useRef(flatItems);
  flatItemsRef.current = flatItems;

  const subLevelItemIds = useMemo(
    () =>
      new Set(
        flatItems.filter((item) => !!item.onOpenSubLevel).map((item) => item.id)
      ),
    [flatItems]
  );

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
      if (!item?.onOpenSubLevel) return;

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

  const onSelectedIdChange = useCallback((selectedId: string | undefined) => {
    if (
      selectedId &&
      !flatItemsRef.current.some((item) => item.id === selectedId)
    ) {
      selectedIdRef.current = undefined;

      return;
    }

    selectedIdRef.current = selectedId;
  }, [selectedIdRef]);

  const onSelectedItemIntent = useCallback(
    (selectedId: string | undefined) => {
      const items = flatItemsRef.current;
      const selectedIndex = items.findIndex((item) => item.id === selectedId);
      if (selectedIndex === -1) return;

      for (const item of [
        items[selectedIndex],
        items[selectedIndex - 1],
        items[selectedIndex + 1]
      ]) {
        if (item) prefetchNestedStepData(item);
      }
    },
    [prefetchNestedStepData]
  );

  useEffect(() => {
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Enter') setEnterPressed(false);
    };
    const releaseEnterGuard = () => setEnterPressed(false);

    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('blur', releaseEnterGuard);

    return () => {
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('blur', releaseEnterGuard);
    };
  }, [setEnterPressed]);

  useEffect(() => {
    if (!selectedIdRef.current) return;

    const exists = flatItems.some((item) => item.id === selectedIdRef.current);
    if (!exists) selectedIdRef.current = undefined;
  }, [flatItems, selectedIdRef]);

  const onSelectItem = useCallback(
    (item: CommandPaletteItem) => {
      if (item.onSelect) {
        if (item.closeOnSelect ?? true) close();
        item.onSelect();

        return;
      }

      if (!item.to) return;
      close();
      router.navigate({ to: item.to });
    },
    [close, router]
  );

  const openSubLevel = useCallback(() => {
    const selected = flatItemsRef.current.find(
      (item) => item.id === selectedIdRef.current
    );
    if (!selected?.onOpenSubLevel) return false;

    selected.onOpenSubLevel();

    return true;
  }, [selectedIdRef]);

  const isRtl = direction === 'rtl';
  const drillInKey: 'ArrowLeft' | 'ArrowRight' = isRtl
    ? 'ArrowLeft'
    : 'ArrowRight';
  const backKey: 'ArrowLeft' | 'ArrowRight' = isRtl
    ? 'ArrowRight'
    : 'ArrowLeft';

  const canGoBackRef = useRef(canGoBack);
  canGoBackRef.current = canGoBack;

  const onKeyDown = useCallback(
    (event: ReactKeyboardEvent) => {
      if (event.key === 'Enter') {
        const selected = flatItemsRef.current.find(
          (item) => item.id === selectedIdRef.current
        );
        if (selected?.id.startsWith('invoice.')) setEnterPressed(true);

        return;
      }

      if (event.key === drillInKey) {
        if (openSubLevel()) {
          event.preventDefault();
          event.stopPropagation();
        }

        return;
      }

      const shouldGoBack = event.key === backKey || event.key === 'Backspace';
      if (!shouldGoBack || !canGoBackRef.current) return;

      if (event.key === 'Backspace' && currentQueryLengthRef.current > 0) return;

      event.preventDefault();
      event.stopPropagation();
      goBack();
    },
    [
      backKey,
      currentQueryLengthRef,
      drillInKey,
      goBack,
      openSubLevel,
      selectedIdRef,
      setEnterPressed
    ]
  );

  return {
    subLevelItemIds,
    onItemIntent,
    onSelectedIdChange,
    onSelectedItemIntent,
    onSelectItem,
    openSubLevel,
    drillInKey,
    backKey,
    onKeyDown
  };
}
