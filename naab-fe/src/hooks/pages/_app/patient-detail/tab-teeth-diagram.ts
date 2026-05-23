import { useCallback, useEffect, useMemo } from 'react';
import type { StockItemListItem } from '@/lib/convex/data/stock';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useSidebarVisits } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import { buildStockItemsMap } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/build-stock-items-map';
import { createTreatmentDragStore } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram-drag-store';
import {
  useTreatmentDragHandlers,
  useTreatmentDragSensors
} from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/treatment-drag-handlers';
import {
  canPlaceTreatmentOnTooth,
  resolveTargetVisitForDrop
} from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/treatment-drop-policy';
import { useTeethDiagram } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';
import { useUserPreferencesStore } from '@/stores/user-preferences';

export type { VisitStockItem } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/visit-stock-item';

export type TabTeethDiagramHook = ReturnType<typeof useTabTeethDiagram>;

interface TabTeethDiagramPropsHook {
  patientDetail: PatientDetailHook;
}

export function useTabTeethDiagram(props: TabTeethDiagramPropsHook) {
  const diagram = useTeethDiagram(props.patientDetail);
  const sidebarVisits = useSidebarVisits({
    diagram,
    patientDetail: props.patientDetail,
    onFiltersChange: diagram.setVisitFilters
  });
  const { isMobile } = useBreakpoint();
  const registerTeethDiagramPage = usePageCapabilitiesStore(
    (state) => state.registerTeethDiagramPage
  );
  const unregisterTeethDiagramPage = usePageCapabilitiesStore(
    (state) => state.unregisterTeethDiagramPage
  );
  const hideToothNumbers = useUserPreferencesStore(
    (state) => state.appearance.hideToothNumbers
  );

  const treatmentDragStore = useMemo(() => createTreatmentDragStore(), []);
  const sensors = useTreatmentDragSensors();

  useEffect(() => {
    return () => {
      treatmentDragStore.clearActiveTreatment();
      document.body.style.cursor = '';
    };
  }, [treatmentDragStore]);

  const resolveTargetVisit = useCallback(
    () =>
      resolveTargetVisitForDrop({
        selectedVisit: diagram.selectedVisit,
        selectedVisitId: diagram.selectedVisitId,
        visits: diagram.visits,
        activeDentition: diagram.activeDentition
      }),
    [
      diagram.activeDentition,
      diagram.selectedVisit,
      diagram.selectedVisitId,
      diagram.visits
    ]
  );

  const getCanPlaceTreatmentOnTooth = useCallback(
    (toothNumber: number, treatmentId: string) =>
      canPlaceTreatmentOnTooth(resolveTargetVisit(), toothNumber, treatmentId),
    [resolveTargetVisit]
  );

  const getIsTreatmentDropDisabled = useCallback(
    (toothNumber: number, treatmentId: string) =>
      !getCanPlaceTreatmentOnTooth(toothNumber, treatmentId),
    [getCanPlaceTreatmentOnTooth]
  );

  useEffect(() => {
    registerTeethDiagramPage();

    return () => {
      unregisterTeethDiagramPage();
    };
  }, [registerTeethDiagramPage, unregisterTeethDiagramPage]);

  const { handleDragStart, handleDragEnd, handleDragCancel } =
    useTreatmentDragHandlers({
      treatmentDragStore,
      diagram,
      canPlaceTreatmentOnTooth: getCanPlaceTreatmentOnTooth
    });

  const handleSelectStockItem = useCallback(
    (visitId: string, item: StockItemListItem, quantity: number) => {
      diagram.addStockItem(
        visitId,
        item.id,
        item.name,
        item.imageUrl,
        quantity
      );
    },
    [diagram]
  );

  const handleRemoveStockItem = useCallback(
    (visitId: string, itemId: string) => {
      diagram.removeStockItem(visitId, itemId);
    },
    [diagram]
  );

  const handleUpdateStockItemQuantity = useCallback(
    (visitId: string, stockItemId: string, quantity: number) => {
      diagram.updateStockItemQuantity(visitId, stockItemId, quantity);
    },
    [diagram]
  );

  const stockItemsMap = useMemo(
    () => buildStockItemsMap(diagram.visits),
    [diagram.visits]
  );

  return {
    diagram,
    hideToothNumbers,
    sidebarVisits,
    isMobile,
    sensors,
    treatmentDragStore,
    getIsTreatmentDropDisabled,
    stockItemsMap,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
    handleSelectStockItem,
    handleRemoveStockItem,
    handleUpdateStockItemQuantity
  };
}
