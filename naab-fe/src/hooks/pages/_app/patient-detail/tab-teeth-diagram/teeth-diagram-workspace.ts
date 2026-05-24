import { useCallback, useMemo, useRef } from 'react';
import type { SidebarTreatmentsDndDiagram } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/sidebar-treatments-dnd';
import { EMPTY_STOCK_ITEMS } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/teeth-diagram-workspace-constants';

export interface TeethDiagramWorkspaceVisitActionsState {
  selectedVisitId: string | null;
  canDeleteVisit: boolean;
  branchId: string;
  onOpenStockDialog: () => void;
  onPrefetchEquipmentStockDialog?: () => void;
  onRequestDeleteCurrentVisit: () => void;
  attachMedicalEquipmentLabel: string;
  deleteLabel: string;
}
import type { StandaloneTreatmentDialogHook } from '@/hooks/pages/_app/patient-detail/standalone-treatment-dialog';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { SidebarVisitsHook } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

interface UseTeethDiagramWorkspaceOptions {
  diagram: TeethDiagramHook;
  sidebarVisits: SidebarVisitsHook;
  stockItemsMap: Record<string, VisitStockItem[]>;
  onOpenStockDialog: () => void;
  onPrefetchEquipmentStockDialog?: () => void;
}

export function useTeethDiagramWorkspace(options: UseTeethDiagramWorkspaceOptions) {
  const selectedVisit = options.diagram.selectedVisit;
  const branchId =
    selectedVisit?.branchId ?? options.diagram.branchOptions[0]?.id ?? '';
  const stockItems = useMemo(() => {
    if (!selectedVisit) {
      return EMPTY_STOCK_ITEMS;
    }

    return options.stockItemsMap[selectedVisit.id] ?? EMPTY_STOCK_ITEMS;
  }, [options.stockItemsMap, selectedVisit]);
  const selectedVisitRef = useRef(selectedVisit);
  const priceOverridesRef = useRef(options.diagram.priceOverrides);
  const openPriceOverrideDialogRef = useRef(
    options.diagram.openPriceOverrideDialog
  );

  selectedVisitRef.current = selectedVisit;
  priceOverridesRef.current = options.diagram.priceOverrides;
  openPriceOverrideDialogRef.current = options.diagram.openPriceOverrideDialog;

  const handleRequestDelete = options.sidebarVisits.handleRequestDelete;
  const handleRequestDeleteCurrentVisit = useCallback(() => {
    const currentVisit = selectedVisitRef.current;

    if (!currentVisit) {
      return;
    }

    handleRequestDelete(currentVisit);
  }, [handleRequestDelete]);

  const canDeleteVisit = options.sidebarVisits.canDeleteVisit;
  const useVisits = options.sidebarVisits.useVisits;
  const locale = options.sidebarVisits.locale;
  const toolbarDentists = options.diagram.dentistOptions;
  const toolbarBranches = options.diagram.branchOptions;
  const onUpdateVisit = options.diagram.updateVisit;
  const notScheduledLabel = useMemo(
    () => options.sidebarVisits.t('teethDiagram.notScheduled'),
    [options.sidebarVisits.t]
  );
  const attachMedicalEquipmentLabel = useMemo(
    () => options.sidebarVisits.t('teethDiagram.attachMedicalEquipment'),
    [options.sidebarVisits.t]
  );
  const deleteLabel = useMemo(() => {
    return (useVisits ?? true)
      ? options.sidebarVisits.t('bigCalendar.eventActions.deleteVisit')
      : options.sidebarVisits.t('teethDiagram.deleteInvoiceDialog.confirmButton');
  }, [options.sidebarVisits.t, useVisits]);

  const priceOverridesKey = useMemo(() => {
    return Array.from(options.diagram.priceOverrides.entries())
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([treatmentId, price]) => `${treatmentId}:${price}`)
      .join('|');
  }, [options.diagram.priceOverrides]);

  const getOverriddenPrice = useCallback((treatmentId: string) => {
    return priceOverridesRef.current.get(treatmentId);
  }, []);

  const openPriceOverrideDialog = useCallback(
    (state: {
      treatmentId: string;
      treatmentName: string;
      originalPrice: number;
      overriddenPrice: number | null;
    }) => {
      if (!selectedVisitRef.current) {
        return;
      }

      openPriceOverrideDialogRef.current(state);
    },
    []
  );

  const sidebarTreatmentsDiagram = useMemo<SidebarTreatmentsDndDiagram>(() => {
    return {
      selectedVisitId: options.diagram.selectedVisitId,
      catalogSearch: options.diagram.catalogSearch,
      setCatalogSearch: options.diagram.setCatalogSearch,
      treatmentsCatalog: options.diagram.treatmentsCatalog,
      isTreatmentsCatalogEmpty: options.diagram.isTreatmentsCatalogEmpty,
      filteredCatalog: options.diagram.filteredCatalog,
      isCatalogFiltering: options.diagram.isCatalogFiltering,
      priceOverridesKey,
      priceOverridesSize: options.diagram.priceOverrides.size,
      getOverriddenPrice,
      openPriceOverrideDialog,
      canOpenPriceOverride: !!options.diagram.selectedVisit
    };
  }, [
    options.diagram.selectedVisitId,
    options.diagram.catalogSearch,
    options.diagram.setCatalogSearch,
    options.diagram.treatmentsCatalog,
    options.diagram.isTreatmentsCatalogEmpty,
    options.diagram.filteredCatalog,
    options.diagram.isCatalogFiltering,
    priceOverridesKey,
    options.diagram.priceOverrides.size,
    getOverriddenPrice,
    openPriceOverrideDialog,
    options.diagram.selectedVisit
  ]);

  const visitActionsProps = useMemo<TeethDiagramWorkspaceVisitActionsState>(() => {
    return {
      selectedVisitId: selectedVisit?.id ?? null,
      canDeleteVisit,
      branchId,
      onOpenStockDialog: options.onOpenStockDialog,
      onPrefetchEquipmentStockDialog: options.onPrefetchEquipmentStockDialog,
      onRequestDeleteCurrentVisit: handleRequestDeleteCurrentVisit,
      attachMedicalEquipmentLabel,
      deleteLabel
    };
  }, [
    attachMedicalEquipmentLabel,
    branchId,
    canDeleteVisit,
    deleteLabel,
    handleRequestDeleteCurrentVisit,
    options.onOpenStockDialog,
    options.onPrefetchEquipmentStockDialog,
    selectedVisit?.id
  ]);

  return {
    selectedVisit,
    stockItems,
    useVisits,
    locale,
    toolbarDentists,
    toolbarBranches,
    onUpdateVisit,
    notScheduledLabel,
    sidebarTreatmentsDiagram,
    visitActionsProps,
    useDrawerMode: options.sidebarVisits.useDrawerMode,
    sidebarVisits: options.sidebarVisits,
    stockItemsMap: options.stockItemsMap
  };
}

export interface TeethDiagramWorkspaceHook extends ReturnType<
  typeof useTeethDiagramWorkspace
> {}

export interface TeethDiagramWorkspaceComponentProps {
  diagram: TeethDiagramHook;
  sidebarVisits: SidebarVisitsHook;
  stockItemsMap: Record<string, VisitStockItem[]>;
  onOpenStockDialog: () => void;
  onPrefetchEquipmentStockDialog?: () => void;
  standaloneTreatmentDialog: StandaloneTreatmentDialogHook;
}
