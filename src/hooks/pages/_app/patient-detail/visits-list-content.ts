import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import type {
  StableVisitCardActions,
  VisitsListContentProps
} from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visits-list-content';
import type { VisitResponse } from '@/lib/convex/data/visits';
import { useReducedMotion } from 'motion/react';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import { useUserPreferencesStore } from '@/stores/user-preferences';

const VISIT_SCROLL_TOP_OFFSET_PX = 12;
const VISIT_SCROLL_BOTTOM_OFFSET_PX = 112;
const VISIT_SCROLL_EPSILON_PX = 2;
const EMPTY_VISIT_STOCK_ITEMS: VisitStockItem[] = [];

function areVisitStockItemsEqual(
  left: VisitStockItem[],
  right: VisitStockItem[]
): boolean {
  if (left === right) {
    return true;
  }

  if (left.length !== right.length) {
    return false;
  }

  return left.every((leftItem, index) => {
    const rightItem = right[index];

    if (!rightItem) {
      return false;
    }

    return (
      leftItem.id === rightItem.id &&
      leftItem.stockItemId === rightItem.stockItemId &&
      leftItem.name === rightItem.name &&
      (leftItem.imageUrl ?? null) === (rightItem.imageUrl ?? null) &&
      leftItem.quantity === rightItem.quantity &&
      (leftItem.maxQuantity ?? null) === (rightItem.maxQuantity ?? null)
    );
  });
}

export function canPayVisitInvoice(visit: {
  invoiceId?: string | null;
  invoiceStatus?: string | null;
  id: string;
}): boolean {
  return (
    !!visit.invoiceId &&
    visit.invoiceStatus !== 'paid' &&
    visit.invoiceStatus !== 'cancelled' &&
    !visit.id.startsWith('temp-')
  );
}

export function useVisitsListContent(props: VisitsListContentProps) {
  const {
    diagram,
    sidebarListItems,
    handlePayInvoice,
    visitRefs,
    handleRequestDelete,
    createTreatmentPlanFromVisit,
    isTreatmentPlansLoading,
    collapsedTreatmentPlanIds
  } = props.sidebarVisits;

  const systemReduceMotion = useReducedMotion();
  const appReduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const shouldReduceMotion = !!(appReduceMotion || systemReduceMotion);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const visitById = useMemo(() => {
    const nextVisitById = new Map<string, VisitResponse>();

    for (const item of sidebarListItems) {
      if (item.type === 'visit') {
        nextVisitById.set(item.visit.id, item.visit);

        continue;
      }

      for (const visit of item.visits) {
        nextVisitById.set(visit.id, visit);
      }
    }

    return nextVisitById;
  }, [sidebarListItems]);
  const visitByIdRef = useRef(visitById);
  const stockItemsMapRef = useRef(props.stockItemsMap);
  const selectVisitRef = useRef(diagram.selectVisit);
  const handleRequestDeleteRef = useRef(handleRequestDelete);
  const handlePayInvoiceRef = useRef(handlePayInvoice);
  const createTreatmentPlanFromVisitRef = useRef(createTreatmentPlanFromVisit);
  const stableVisitStockItemsRef = useRef<Map<string, VisitStockItem[]>>(
    new Map()
  );
  const stableVisitCardActionsRef = useRef<Map<string, StableVisitCardActions>>(
    new Map()
  );

  visitByIdRef.current = visitById;
  stockItemsMapRef.current = props.stockItemsMap;
  selectVisitRef.current = diagram.selectVisit;
  handleRequestDeleteRef.current = handleRequestDelete;
  handlePayInvoiceRef.current = handlePayInvoice;
  createTreatmentPlanFromVisitRef.current = createTreatmentPlanFromVisit;

  const getStableStockItems = useCallback((visitId: string) => {
    const nextStockItems =
      stockItemsMapRef.current?.[visitId] ?? EMPTY_VISIT_STOCK_ITEMS;
    const previousStockItems = stableVisitStockItemsRef.current.get(visitId);

    if (
      previousStockItems &&
      areVisitStockItemsEqual(previousStockItems, nextStockItems)
    ) {
      return previousStockItems;
    }

    stableVisitStockItemsRef.current.set(visitId, nextStockItems);

    return nextStockItems;
  }, []);

  const getVisitCardActions = useCallback(
    (visitId: string): StableVisitCardActions => {
      const existingActions = stableVisitCardActionsRef.current.get(visitId);

      if (existingActions) {
        return existingActions;
      }

      const nextActions: StableVisitCardActions = {
        onSelect: () => {
          selectVisitRef.current(visitId);
        },
        onDelete: () => {
          const visit = visitByIdRef.current.get(visitId);

          if (!visit) {
            return;
          }

          handleRequestDeleteRef.current(visit);
        },
        onPayInvoice: async () => {
          const visit = visitByIdRef.current.get(visitId);

          if (!visit) {
            return;
          }

          await handlePayInvoiceRef.current(visit);
        },
        onAddVisit: () => {
          void createTreatmentPlanFromVisitRef.current(visitId);
        }
      };

      stableVisitCardActionsRef.current.set(visitId, nextActions);

      return nextActions;
    },
    []
  );

  const alignVisitInScrollContainer = useCallback(
    (visitId: string) => {
      const container = listContainerRef.current;
      const element = visitRefs.current.get(visitId);
      if (!container || !element || !element.isConnected) {
        return false;
      }

      const containerRect = container.getBoundingClientRect();
      const elementRect = element.getBoundingClientRect();
      const currentScrollTop = container.scrollTop;
      const visitTop = elementRect.top - containerRect.top + currentScrollTop;
      const visitBottom =
        elementRect.bottom - containerRect.top + currentScrollTop;
      const minVisibleTop = currentScrollTop + VISIT_SCROLL_TOP_OFFSET_PX;
      const maxVisibleBottom =
        currentScrollTop +
        container.clientHeight -
        VISIT_SCROLL_BOTTOM_OFFSET_PX;
      let nextScrollTop = currentScrollTop;

      if (visitTop < minVisibleTop) {
        nextScrollTop = visitTop - VISIT_SCROLL_TOP_OFFSET_PX;
      } else if (visitBottom > maxVisibleBottom) {
        nextScrollTop =
          visitBottom - container.clientHeight + VISIT_SCROLL_BOTTOM_OFFSET_PX;
      }

      const maxScrollTop = Math.max(
        0,
        container.scrollHeight - container.clientHeight
      );
      const clampedScrollTop = Math.max(
        0,
        Math.min(maxScrollTop, nextScrollTop)
      );

      if (
        Math.abs(clampedScrollTop - currentScrollTop) <= VISIT_SCROLL_EPSILON_PX
      ) {
        return true;
      }

      container.scrollTop = clampedScrollTop;

      return true;
    },
    [visitRefs]
  );

  useLayoutEffect(() => {
    const selectedVisitId = diagram.selectedVisitId;
    if (!selectedVisitId) {
      return;
    }

    const activeSelectedVisitId = selectedVisitId;
    let frameId: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      scheduleAlign();
    });

    function runAlign() {
      frameId = null;
      alignVisitInScrollContainer(activeSelectedVisitId);
    }

    function scheduleAlign() {
      if (frameId !== null) {
        return;
      }

      frameId = window.requestAnimationFrame(runAlign);
    }

    scheduleAlign();

    const container = listContainerRef.current;
    if (container) {
      resizeObserver.observe(container);
    }

    const element = visitRefs.current.get(activeSelectedVisitId);
    if (element) {
      resizeObserver.observe(element);
    }

    return () => {
      resizeObserver.disconnect();
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [
    alignVisitInScrollContainer,
    collapsedTreatmentPlanIds,
    diagram.selectedVisitId,
    visitRefs
  ]);

  const isEmpty =
    sidebarListItems.length === 0 &&
    !diagram.isLoading &&
    !isTreatmentPlansLoading;

  return {
    getStableStockItems,
    getVisitCardActions,
    isEmpty,
    listContainerRef,
    shouldReduceMotion
  };
}
