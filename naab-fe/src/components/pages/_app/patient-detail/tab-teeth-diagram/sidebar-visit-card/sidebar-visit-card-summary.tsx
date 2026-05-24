import type { VisitResponse } from '@/lib/convex/data/visits';
import { FirstAidKitIcon, ToothIcon } from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import { BranchPickerPopover } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/branch-picker-popover';
import { DentistPickerPopover } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/dentist-picker-popover';
import { SidebarSummaryChip } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/sidebar-summary-chip';
import {
  visitCardChipClass,
  visitCardPickerFullRowContentClass
} from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visit-card-styles';
import type { useSidebarVisitCard } from '@/hooks/pages/_app/patient-detail/sidebar-visit-card';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';

interface SidebarVisitCardSummaryProps {
  dentists: TeethDiagramHook['dentistOptions'];
  branches: TeethDiagramHook['branchOptions'];
  isDentistsLoading: boolean;
  isBranchesLoading: boolean;
  sidebarVisitCard: ReturnType<typeof useSidebarVisitCard>;
  t: TFunction;
  visit: VisitResponse;
}

export function SidebarVisitCardSummary(props: SidebarVisitCardSummaryProps) {
  const isSingleBranchMode = props.branches.length === 1;
  const showDentistPicker = props.sidebarVisitCard.showDentistPicker;
  const showTwoPickerRow = !isSingleBranchMode && showDentistPicker;
  const useTallSummaryChips = !showDentistPicker;

  return (
    <div className="grid grid-cols-2 gap-1">
      {!isSingleBranchMode && (
        <BranchPickerPopover
          visit={props.visit}
          branches={props.branches}
          currentBranch={props.sidebarVisitCard.currentBranch}
          isLoading={props.isBranchesLoading}
          isOpen={props.sidebarVisitCard.isBranchPopoverOpen}
          onOpenChange={props.sidebarVisitCard.setIsBranchPopoverOpen}
          onSelect={props.sidebarVisitCard.handleBranchSelect}
          t={props.t}
          triggerClassName={cn(
            visitCardChipClass,
            !showDentistPicker && 'col-span-2'
          )}
          contentClassName={
            showTwoPickerRow ? visitCardPickerFullRowContentClass : undefined
          }
          interactionDisabled={
            props.sidebarVisitCard.branchPickerInteractionDisabled
          }
        />
      )}
      {showDentistPicker ? (
        <DentistPickerPopover
          visit={props.visit}
          dentists={props.dentists}
          isLoading={props.isDentistsLoading}
          isOpen={props.sidebarVisitCard.isDentistPopoverOpen}
          onOpenChange={props.sidebarVisitCard.setIsDentistPopoverOpen}
          onSelect={props.sidebarVisitCard.handleDentistSelect}
          t={props.t}
          triggerClassName={cn(
            visitCardChipClass,
            isSingleBranchMode && 'col-span-2'
          )}
          contentAlign={showTwoPickerRow ? 'end' : 'start'}
          contentClassName={
            showTwoPickerRow ? visitCardPickerFullRowContentClass : undefined
          }
          interactionDisabled={
            props.sidebarVisitCard.dentistPickerInteractionDisabled
          }
        />
      ) : null}
      <SidebarSummaryChip
        icon={ToothIcon}
        count={props.sidebarVisitCard.treatmentCount}
        label={props.t('teethDiagram.treatmentsChipLabel')}
        isTall={useTallSummaryChips}
      />
      <SidebarSummaryChip
        icon={FirstAidKitIcon}
        count={props.sidebarVisitCard.stockItemCount}
        label={props.t('teethDiagram.equipmentChipLabel')}
        isTall={useTallSummaryChips}
      />
    </div>
  );
}
