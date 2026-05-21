import type { ReactNode } from 'react';
import { memo, useCallback, useMemo, useRef } from 'react';
import type { StockItemListItem } from '@/lib/convex/data/stock';
import type { VisitResponse } from '@/lib/convex/data/visits';
import { BriefcaseIcon, CalendarIcon, TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DateTimePicker } from '@/components/common/date-time-picker/date-time-picker';
import { TruncateText } from '@/components/common/truncate-text';
import {
  SidebarTreatmentsDnd,
  type SidebarTreatmentsDndDiagram
} from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-treatments-dnd';
import { SidebarVisits } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visits';
import { Button } from '@/components/ui/button';
import {
  formatVisitScheduleLabel,
  useSidebarVisitCard
} from '@/hooks/pages/_app/patient-detail/sidebar-visit-card';
import type { SidebarVisitsHook } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import type { StandaloneTreatmentDialogHook } from '@/hooks/pages/_app/patient-detail/standalone-treatment-dialog';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';

const WORKSPACE_VISIT_ACTION_LABEL_ROW = cn(
  'justify-start pe-3 ps-[10px] text-[13px] font-medium',
  'gap-x-1.5'
);

const WORKSPACE_OUTLINE_CONTROL_CLASS = cn(
  WORKSPACE_VISIT_ACTION_LABEL_ROW,
  'h-9 min-h-9 min-w-0 rounded-lg border-border-default bg-background-base text-text-primary shadow-none'
);

const EMPTY_STOCK_ITEMS: VisitStockItem[] = [];

interface TeethDiagramWorkspaceProps {
  diagram: TeethDiagramHook;
  sidebarVisits: SidebarVisitsHook;
  stockItemsMap: Record<string, VisitStockItem[]>;
  onSelectStockItem: (
    visitId: string,
    item: StockItemListItem,
    quantity: number
  ) => void;
  onRemoveStockItem: (visitId: string, itemId: string) => void;
  onUpdateStockItemQuantity: (
    visitId: string,
    stockItemId: string,
    quantity: number
  ) => void;
  onOpenStockDialog: () => void;
  onPrefetchEquipmentStockDialog?: () => void;
  standaloneTreatmentDialog: StandaloneTreatmentDialogHook;
  children: ReactNode;
}

interface TeethDiagramWorkspaceDateToolbarProps {
  visit: VisitResponse;
  dentists: TeethDiagramHook['dentistOptions'];
  branches: TeethDiagramHook['branchOptions'];
  onUpdateVisit: TeethDiagramHook['updateVisit'];
  locale: string;
  useVisits?: boolean;
  notScheduledLabel: string;
  stockItems: VisitStockItem[];
}

function TeethDiagramWorkspaceDateToolbar(
  props: TeethDiagramWorkspaceDateToolbarProps
) {
  const { t } = useTranslation();
  const card = useSidebarVisitCard({
    visit: props.visit,
    dentists: props.dentists,
    branches: props.branches,
    stockItems: props.stockItems,
    onUpdateVisit: props.onUpdateVisit,
    useVisits: props.useVisits
  });

  const visitDateLabel = formatVisitScheduleLabel({
    visit: props.visit,
    locale: props.locale,
    notScheduledLabel: props.notScheduledLabel,
    includeDuration: true,
    t
  });

  return (
    <>
      <div className="flex w-full shrink-0 items-center">
        <Button
          ref={card.datePickerTriggerRef}
          type="button"
          variant="outline"
          size="sm"
          prefixIcon={CalendarIcon}
          prefixIconProps={{ className: 'size-4', weight: 'duotone' }}
          className={cn(
            WORKSPACE_OUTLINE_CONTROL_CLASS,
            'w-fit max-w-fit shrink-0'
          )}
          onClick={() => card.setIsDatePickerOpen(true)}
        >
          <TruncateText className="min-w-0 text-start">
            {visitDateLabel}
          </TruncateText>
        </Button>
      </div>
      <DateTimePicker
        open={card.isDatePickerOpen}
        onOpenChange={card.setIsDatePickerOpen}
        value={card.dateValue}
        onChange={card.handleDateChange}
        duration={card.duration}
        onDurationChange={card.handleDurationChange}
        triggerRef={card.datePickerTriggerRef}
      />
    </>
  );
}

function areDateToolbarPropsEqual(
  previousProps: TeethDiagramWorkspaceDateToolbarProps,
  nextProps: TeethDiagramWorkspaceDateToolbarProps
): boolean {
  return (
    previousProps.visit === nextProps.visit &&
    previousProps.dentists === nextProps.dentists &&
    previousProps.branches === nextProps.branches &&
    previousProps.onUpdateVisit === nextProps.onUpdateVisit &&
    previousProps.locale === nextProps.locale &&
    previousProps.useVisits === nextProps.useVisits &&
    previousProps.notScheduledLabel === nextProps.notScheduledLabel &&
    previousProps.stockItems === nextProps.stockItems
  );
}

const MemoizedTeethDiagramWorkspaceDateToolbar = memo(
  TeethDiagramWorkspaceDateToolbar,
  areDateToolbarPropsEqual
);

interface UnselectedVisitDateToolbarProps {
  notScheduledLabel: string;
}

function UnselectedVisitDateToolbar(props: UnselectedVisitDateToolbarProps) {
  return (
    <div className="flex w-full shrink-0 items-center">
      <Button
        type="button"
        variant="outline"
        size="sm"
        prefixIcon={CalendarIcon}
        prefixIconProps={{ className: 'size-4', weight: 'duotone' }}
        className={cn(
          WORKSPACE_OUTLINE_CONTROL_CLASS,
          'w-fit max-w-fit shrink-0'
        )}
        disabled
      >
        <TruncateText className="min-w-0 text-start">
          {props.notScheduledLabel}
        </TruncateText>
      </Button>
    </div>
  );
}

interface TeethDiagramWorkspaceVisitActionsProps {
  selectedVisitId: string | null;
  useVisits?: boolean;
  canDeleteVisit: boolean;
  branchId: string;
  onOpenStockDialog: () => void;
  onPrefetchEquipmentStockDialog?: () => void;
  onRequestDeleteCurrentVisit: () => void;
  attachMedicalEquipmentLabel: string;
  deleteLabel: string;
}

function TeethDiagramWorkspaceVisitActions(
  props: TeethDiagramWorkspaceVisitActionsProps
) {
  const noVisitSelected = props.selectedVisitId == null;
  const showDeleteControl = noVisitSelected || props.canDeleteVisit;

  return (
    <div className="flex w-full shrink-0 flex-row flex-nowrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        prefixIcon={BriefcaseIcon}
        prefixIconProps={{ className: 'size-4', weight: 'duotone' }}
        className={cn(
          WORKSPACE_OUTLINE_CONTROL_CLASS,
          'h-[38px] min-h-[38px] flex-1'
        )}
        disabled={noVisitSelected || !props.branchId}
        onPointerEnter={() => {
          if (noVisitSelected || !props.branchId) {
            return;
          }

          props.onPrefetchEquipmentStockDialog?.();
        }}
        onFocus={() => {
          if (noVisitSelected || !props.branchId) {
            return;
          }

          props.onPrefetchEquipmentStockDialog?.();
        }}
        onClick={props.onOpenStockDialog}
      >
        <TruncateText className="min-w-0 text-start">
          {props.attachMedicalEquipmentLabel}
        </TruncateText>
      </Button>
      {showDeleteControl ? (
        <Button
          type="button"
          variant="destructive"
          size="sm"
          prefixIcon={TrashIcon}
          prefixIconProps={{
            className: 'size-4 text-white',
            weight: 'bold'
          }}
          className={cn(
            WORKSPACE_VISIT_ACTION_LABEL_ROW,
            'h-9 min-h-9 w-fit shrink-0 rounded-lg shadow-none'
          )}
          disabled={noVisitSelected}
          onClick={() => {
            if (noVisitSelected) {
              return;
            }

            props.onRequestDeleteCurrentVisit();
          }}
        >
          <TruncateText className="min-w-0 text-start">
            {props.deleteLabel}
          </TruncateText>
        </Button>
      ) : null}
    </div>
  );
}

function areVisitActionsPropsEqual(
  previousProps: TeethDiagramWorkspaceVisitActionsProps,
  nextProps: TeethDiagramWorkspaceVisitActionsProps
): boolean {
  return (
    previousProps.selectedVisitId === nextProps.selectedVisitId &&
    previousProps.useVisits === nextProps.useVisits &&
    previousProps.canDeleteVisit === nextProps.canDeleteVisit &&
    previousProps.branchId === nextProps.branchId &&
    previousProps.onOpenStockDialog === nextProps.onOpenStockDialog &&
    previousProps.onPrefetchEquipmentStockDialog ===
      nextProps.onPrefetchEquipmentStockDialog &&
    previousProps.onRequestDeleteCurrentVisit ===
      nextProps.onRequestDeleteCurrentVisit &&
    previousProps.attachMedicalEquipmentLabel ===
      nextProps.attachMedicalEquipmentLabel &&
    previousProps.deleteLabel === nextProps.deleteLabel
  );
}

const MemoizedTeethDiagramWorkspaceVisitActions = memo(
  TeethDiagramWorkspaceVisitActions,
  areVisitActionsPropsEqual
);

export function TeethDiagramWorkspace(props: TeethDiagramWorkspaceProps) {
  const selectedVisit = props.diagram.selectedVisit;
  const branchId =
    selectedVisit?.branchId ?? props.diagram.branchOptions[0]?.id ?? '';
  const stockItems = useMemo(() => {
    if (!selectedVisit) {
      return EMPTY_STOCK_ITEMS;
    }

    return props.stockItemsMap[selectedVisit.id] ?? EMPTY_STOCK_ITEMS;
  }, [props.stockItemsMap, selectedVisit]);
  const selectedVisitRef = useRef(selectedVisit);
  const priceOverridesRef = useRef(props.diagram.priceOverrides);
  const openPriceOverrideDialogRef = useRef(
    props.diagram.openPriceOverrideDialog
  );

  selectedVisitRef.current = selectedVisit;
  priceOverridesRef.current = props.diagram.priceOverrides;
  openPriceOverrideDialogRef.current = props.diagram.openPriceOverrideDialog;
  const handleRequestDelete = props.sidebarVisits.handleRequestDelete;
  const handleRequestDeleteCurrentVisit = useCallback(() => {
    const currentVisit = selectedVisitRef.current;

    if (!currentVisit) {
      return;
    }

    handleRequestDelete(currentVisit);
  }, [handleRequestDelete]);
  const canDeleteVisit = props.sidebarVisits.canDeleteVisit;
  const useVisits = props.sidebarVisits.useVisits;
  const locale = props.sidebarVisits.locale;
  const toolbarDentists = props.diagram.dentistOptions;
  const toolbarBranches = props.diagram.branchOptions;
  const onUpdateVisit = props.diagram.updateVisit;
  const notScheduledLabel = useMemo(
    () => props.sidebarVisits.t('teethDiagram.notScheduled'),
    [props.sidebarVisits.t]
  );
  const attachMedicalEquipmentLabel = useMemo(
    () => props.sidebarVisits.t('teethDiagram.attachMedicalEquipment'),
    [props.sidebarVisits.t]
  );
  const deleteLabel = useMemo(() => {
    return (useVisits ?? true)
      ? props.sidebarVisits.t('bigCalendar.eventActions.deleteVisit')
      : props.sidebarVisits.t('teethDiagram.deleteInvoiceDialog.confirmButton');
  }, [props.sidebarVisits.t, useVisits]);

  const priceOverridesKey = useMemo(() => {
    return Array.from(props.diagram.priceOverrides.entries())
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([treatmentId, price]) => `${treatmentId}:${price}`)
      .join('|');
  }, [props.diagram.priceOverrides]);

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
      selectedVisitId: props.diagram.selectedVisitId,
      catalogSearch: props.diagram.catalogSearch,
      setCatalogSearch: props.diagram.setCatalogSearch,
      treatmentsCatalog: props.diagram.treatmentsCatalog,
      isTreatmentsCatalogEmpty: props.diagram.isTreatmentsCatalogEmpty,
      filteredCatalog: props.diagram.filteredCatalog,
      isCatalogFiltering: props.diagram.isCatalogFiltering,
      priceOverridesKey,
      priceOverridesSize: props.diagram.priceOverrides.size,
      getOverriddenPrice,
      openPriceOverrideDialog,
      canOpenPriceOverride: !!props.diagram.selectedVisit
    };
  }, [
    props.diagram.selectedVisitId,
    props.diagram.catalogSearch,
    props.diagram.setCatalogSearch,
    props.diagram.treatmentsCatalog,
    props.diagram.isTreatmentsCatalogEmpty,
    props.diagram.filteredCatalog,
    props.diagram.isCatalogFiltering,
    priceOverridesKey,
    props.diagram.priceOverrides.size,
    getOverriddenPrice,
    openPriceOverrideDialog,
    props.diagram.selectedVisit
  ]);

  const visitActions = useMemo(() => {
    return (
      <MemoizedTeethDiagramWorkspaceVisitActions
        selectedVisitId={selectedVisit?.id ?? null}
        useVisits={useVisits}
        canDeleteVisit={canDeleteVisit}
        branchId={branchId}
        onOpenStockDialog={props.onOpenStockDialog}
        onPrefetchEquipmentStockDialog={props.onPrefetchEquipmentStockDialog}
        onRequestDeleteCurrentVisit={handleRequestDeleteCurrentVisit}
        attachMedicalEquipmentLabel={attachMedicalEquipmentLabel}
        deleteLabel={deleteLabel}
      />
    );
  }, [
    attachMedicalEquipmentLabel,
    branchId,
    canDeleteVisit,
    deleteLabel,
    handleRequestDeleteCurrentVisit,
    props.onOpenStockDialog,
    props.onPrefetchEquipmentStockDialog,
    selectedVisit?.id,
    useVisits
  ]);

  return (
    <div
      className={cn(
        'm-2.5 flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-hidden rounded-lg border border-border-default bg-[#fafafa] p-4'
      )}
    >
      <div className="flex min-h-0 min-w-0 flex-1 gap-4">
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background-default hide-scrollbar">
          {useVisits ? (
            selectedVisit ? (
              <MemoizedTeethDiagramWorkspaceDateToolbar
                visit={selectedVisit}
                dentists={toolbarDentists}
                branches={toolbarBranches}
                onUpdateVisit={onUpdateVisit}
                locale={locale}
                useVisits={useVisits}
                notScheduledLabel={notScheduledLabel}
                stockItems={stockItems}
              />
            ) : (
              <UnselectedVisitDateToolbar
                notScheduledLabel={notScheduledLabel}
              />
            )
          ) : null}
          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center overflow-hidden">
            {props.sidebarVisits.useDrawerMode ? (
              <SidebarVisits
                sidebarVisits={props.sidebarVisits}
                stockItemsMap={props.stockItemsMap}
              />
            ) : null}
            {props.children}
          </div>
        </div>
        <div className="flex min-h-0 min-w-0 shrink-0 basis-[274px] flex-col overflow-hidden">
          <div className="w-full shrink-0">{visitActions}</div>
          <div className="mt-4 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <SidebarTreatmentsDnd
              diagram={sidebarTreatmentsDiagram}
              layout="figma-panel"
              standaloneTreatmentDialog={props.standaloneTreatmentDialog}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
