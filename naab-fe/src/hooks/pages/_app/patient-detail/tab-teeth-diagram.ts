import { useCallback, useEffect, useMemo } from 'react';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useSidebarVisits } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import { createTreatmentDragStore } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram-drag-store';
import { buildStockItemsMap } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/build-stock-items-map';
import {
  type TreatmentDropPolicyContext,
  isTreatmentDropDisabled
} from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/treatment-drop-policy';
import { useTreatmentDragHandlers } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/use-treatment-drag-handlers';
import { useTreatmentDragSensors } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/use-treatment-drag-sensors';
import { useVisitStockItemHandlers } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/use-visit-stock-item-handlers';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/visit-stock-item';
import { useTeethDiagram } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';
import { useUserPreferencesStore } from '@/stores/user-preferences';

export type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/visit-stock-item';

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

  const treatmentDropPolicyContext = useMemo(
    (): TreatmentDropPolicyContext => ({
      selectedVisit: diagram.selectedVisit,
      selectedVisitId: diagram.selectedVisitId,
      activeDentition: diagram.activeDentition,
      visits: diagram.visits
    }),
    [
      diagram.activeDentition,
      diagram.selectedVisit,
      diagram.selectedVisitId,
      diagram.visits
    ]
  );

  const getIsTreatmentDropDisabled = useCallback(
    (toothNumber: number, treatmentId: string) =>
      isTreatmentDropDisabled(
        toothNumber,
        treatmentId,
        treatmentDropPolicyContext
      ),
    [treatmentDropPolicyContext]
  );

  const { handleDragStart, handleDragEnd, handleDragCancel, clearActiveDrag } =
    useTreatmentDragHandlers({
      treatmentDragStore,
      getIsTreatmentDropDisabled,
      onAddTreatmentToTooth: diagram.addTreatmentToTooth
    });

  const stockItemHandlers = useVisitStockItemHandlers(diagram);

  const stockItemsMap = useMemo(
    () => buildStockItemsMap(diagram.visits),
    [diagram.visits]
  );

  useEffect(() => {
    return () => {
      clearActiveDrag();
    };
  }, [clearActiveDrag]);

  useEffect(() => {
    registerTeethDiagramPage();

    return () => {
      unregisterTeethDiagramPage();
    };
  }, [registerTeethDiagramPage, unregisterTeethDiagramPage]);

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
    handleSelectStockItem: stockItemHandlers.handleSelectStockItem,
    handleRemoveStockItem: stockItemHandlers.handleRemoveStockItem,
    handleUpdateStockItemQuantity:
      stockItemHandlers.handleUpdateStockItemQuantity
  };
}
