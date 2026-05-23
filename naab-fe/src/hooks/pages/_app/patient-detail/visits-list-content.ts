import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import type { VisitsListContentProps } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visits-list-content';
import type { VisitResponse } from '@/lib/convex/data/visits';
import { alignVisitInScrollContainer } from '@/hooks/pages/_app/patient-detail/visits-list-scroll';
import { createVisitsListStableReferences } from '@/hooks/pages/_app/patient-detail/visits-list-stable-references';

export { canPayVisitInvoice } from '@/hooks/pages/_app/patient-detail/sidebar-visits/visit-invoice-eligibility';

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
  const stableReferencesRef = useRef(createVisitsListStableReferences());

  visitByIdRef.current = visitById;
  stockItemsMapRef.current = props.stockItemsMap;
  selectVisitRef.current = diagram.selectVisit;
  handleRequestDeleteRef.current = handleRequestDelete;
  handlePayInvoiceRef.current = handlePayInvoice;
  createTreatmentPlanFromVisitRef.current = createTreatmentPlanFromVisit;

  const getStableStockItems = useCallback((visitId: string) => {
    return stableReferencesRef.current.getStableStockItems(
      visitId,
      stockItemsMapRef.current
    );
  }, []);

  const getVisitCardActions = useCallback((visitId: string) => {
    return stableReferencesRef.current.getVisitCardActions(visitId, {
      visitById: visitByIdRef.current,
      selectVisit: (nextVisitId) => {
        selectVisitRef.current(nextVisitId);
      },
      handleRequestDelete: (visit) => {
        handleRequestDeleteRef.current(visit);
      },
      handlePayInvoice: (invoice) => {
        handlePayInvoiceRef.current(invoice);
      },
      createTreatmentPlanFromVisit: (nextVisitId) => {
        void createTreatmentPlanFromVisitRef.current(nextVisitId);
      }
    });
  }, []);

  const alignSelectedVisitInScrollContainer = useCallback(
    (visitId: string) => {
      const container = listContainerRef.current;
      const element = visitRefs.current.get(visitId);
      if (!container || !element) {
        return false;
      }

      return alignVisitInScrollContainer(container, element);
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
      alignSelectedVisitInScrollContainer(activeSelectedVisitId);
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
    alignSelectedVisitInScrollContainer,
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
