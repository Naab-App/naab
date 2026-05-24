import { useCallback, useMemo } from 'react';
import type { SidebarTreatmentsDndDiagram } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/sidebar-treatments-dnd';
import type { DraggableTreatment } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { useTranslation } from 'react-i18next';
import type { StandaloneTreatmentDialogHook } from '@/hooks/pages/_app/patient-detail/standalone-treatment-dialog';
import { isProvisionalTreatmentId } from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';
import { parseNumeric } from '@/utils/common/currency';

interface UseSidebarTreatmentsDndOptions {
  diagram: SidebarTreatmentsDndDiagram;
  layout?: 'default' | 'figma-panel';
  standaloneTreatmentDialog: StandaloneTreatmentDialogHook;
}

export interface SidebarTreatmentCatalogRow {
  id: string;
  treatment: DraggableTreatment;
  overriddenPrice: number | undefined;
  disabled: boolean;
  showContextMenu: boolean;
  onClickCard: () => void;
  onEdit: () => void;
}

export function useSidebarTreatmentsDnd(options: UseSidebarTreatmentsDndOptions) {
  const { t } = useTranslation();
  const layout = options.layout ?? 'default';
  const isFigmaPanel = layout === 'figma-panel';
  const isCatalogEmpty = options.diagram.isTreatmentsCatalogEmpty;
  const isFilteredCatalogEmpty = options.diagram.filteredCatalog.length === 0;
  const canCreateTreatments =
    isFigmaPanel && options.standaloneTreatmentDialog.canCreateTreatments;
  const canUpdateTreatments =
    options.standaloneTreatmentDialog.canUpdateTreatments;

  const emptyTitle = isCatalogEmpty
    ? t('teethDiagram.noTreatmentsFound')
    : t('teethDiagram.noTreatmentsCriteriaTitle');
  const emptyDescription = isCatalogEmpty
    ? t('teethDiagram.noTreatmentsInCatalogDescription')
    : t('teethDiagram.noTreatmentsCriteriaDescription');
  const catalogDragHint = t('teethDiagram.catalogDragHint');
  const searchPlaceholder = t('teethDiagram.searchTreatments');
  const editLabel = t('common.edit');

  const onCatalogSearchChange = useCallback(
    (value: string) => {
      options.diagram.setCatalogSearch(value);
    },
    [options.diagram]
  );

  const catalogRows = useMemo(() => {
    return options.diagram.filteredCatalog.map((treatment) => {
      const isProvisionalTreatment = isProvisionalTreatmentId(treatment.id);
      const originalPrice = parseNumeric(treatment.price);
      const overriddenPrice = options.diagram.getOverriddenPrice(treatment.id);
      const draggableTreatment: DraggableTreatment = {
        id: treatment.id,
        name: treatment.name,
        color: treatment.color,
        code: treatment.code,
        price: originalPrice
      };

      const onClickCard = () => {
        if (!options.diagram.canOpenPriceOverride || isProvisionalTreatment) {
          return;
        }

        options.diagram.openPriceOverrideDialog({
          treatmentId: treatment.id,
          treatmentName: treatment.name,
          originalPrice,
          overriddenPrice: overriddenPrice ?? null
        });
      };

      const onEdit = () => {
        const isActive = treatment.isActive ?? true;
        options.standaloneTreatmentDialog.openEditDialog({
          id: treatment.id,
          name: treatment.name,
          price: treatment.price,
          color: treatment.color,
          isActive,
          status: isActive ? 'active' : 'inactive'
        });
      };

      const row: SidebarTreatmentCatalogRow = {
        id: treatment.id,
        treatment: draggableTreatment,
        overriddenPrice,
        disabled: isProvisionalTreatment,
        showContextMenu: !isProvisionalTreatment && canUpdateTreatments,
        onClickCard,
        onEdit
      };

      return row;
    });
  }, [
    canUpdateTreatments,
    options.diagram.canOpenPriceOverride,
    options.diagram.filteredCatalog,
    options.diagram.getOverriddenPrice,
    options.diagram.openPriceOverrideDialog,
    options.standaloneTreatmentDialog.openEditDialog
  ]);

  return {
    isFigmaPanel,
    isFilteredCatalogEmpty,
    emptyTitle,
    emptyDescription,
    catalogDragHint,
    searchPlaceholder,
    editLabel,
    catalogSearch: options.diagram.catalogSearch,
    onCatalogSearchChange,
    canCreateTreatments,
    onOpenCreateDialog: options.standaloneTreatmentDialog.openCreateDialog,
    isCatalogFiltering: options.diagram.isCatalogFiltering,
    catalogRows
  };
}

export type SidebarTreatmentsDndHook = ReturnType<typeof useSidebarTreatmentsDnd>;
