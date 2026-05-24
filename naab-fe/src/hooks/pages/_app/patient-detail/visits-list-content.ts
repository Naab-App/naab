import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import type {
  StableVisitCardActions,
  VisitsListContentProps
} from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visits-list-content';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import type { VisitResponse } from '@/lib/convex/data/visits';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { SidebarListItem } from '@/hooks/pages/_app/patient-detail/sidebar-visits/types';
import { areArraysEqual } from '@/utils/common/arrays';

const VISIT_SCROLL_TOP_OFFSET_PX = 12;
const VISIT_SCROLL_BOTTOM_OFFSET_PX = 112;
const VISIT_SCROLL_EPSILON_PX = 2;
const EMPTY_VISIT_STOCK_ITEMS: VisitStockItem[] = [];

function areVisitStockItemsEqual(
  left: VisitStockItem[],
  right: VisitStockItem[]
): boolean {
  return areArraysEqual(
    left,
    right,
    (leftItem, rightItem) =>
      leftItem.id === rightItem.id &&
      leftItem.stockItemId === rightItem.stockItemId &&
      leftItem.name === rightItem.name &&
      (leftItem.imageUrl ?? null) === (rightItem.imageUrl ?? null) &&
      leftItem.quantity === rightItem.quantity &&
      (leftItem.maxQuantity ?? null) === (rightItem.maxQuantity ?? null)
  );
}

function buildVisitIndex(sidebarListItems: SidebarListItem[]) {
  const visitById = new Map<string, VisitResponse>();
  const activeVisitIds = new Set<string>();

  for (const item of sidebarListItems) {
    if (item.type === 'visit') {
      visitById.set(item.visit.id, item.visit);
      activeVisitIds.add(item.visit.id);

      continue;
    }

    for (const visit of item.visits) {
      visitById.set(visit.id, visit);
      activeVisitIds.add(visit.id);
    }
  }

  return { visitById, activeVisitIds };
}

function alignVisitInListContainer(
  container: HTMLDivElement,
  element: HTMLElement
): boolean {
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
  const clampedScrollTop = Math.max(0, Math.min(maxScrollTop, nextScrollTop));

  if (
    Math.abs(clampedScrollTop - currentScrollTop) <= VISIT_SCROLL_EPSILON_PX
  ) {
    return true;
  }

  container.scrollTop = clampedScrollTop;

  return true;
}

function pruneStableVisitCaches(
  activeVisitIds: ReadonlySet<string>,
  stableVisitStockItems: Map<string, VisitStockItem[]>,
  stableVisitCardActions: Map<string, StableVisitCardActions>
) {
  for (const visitId of stableVisitStockItems.keys()) {
    if (!activeVisitIds.has(visitId)) {
      stableVisitStockItems.delete(visitId);
    }
  }

  for (const visitId of stableVisitCardActions.keys()) {
    if (!activeVisitIds.has(visitId)) {
      stableVisitCardActions.delete(visitId);
    }
  }
}

export function canPayVisitInvoice(visit: {
  invoiceId?: string | null;
  invoiceStatus?: string | null;
  id: string;
}): boolean {
  return (
    !!visit.invoiceId &&
    visit.invoiceStatus !== 'paid' &&
    !isOptimisticInvoiceId(visit.invoiceId) &&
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

  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const { visitById, activeVisitIds } = useMemo(
    () => buildVisitIndex(sidebarListItems),
    [sidebarListItems]
  );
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

  useLayoutEffect(() => {
    pruneStableVisitCaches(
      activeVisitIds,
      stableVisitStockItemsRef.current,
      stableVisitCardActionsRef.current
    );
  }, [activeVisitIds]);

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
        onPayInvoice: (invoice) => {
          handlePayInvoiceRef.current(invoice);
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

      return alignVisitInListContainer(container, element);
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
    listContainerRef
  };
}
