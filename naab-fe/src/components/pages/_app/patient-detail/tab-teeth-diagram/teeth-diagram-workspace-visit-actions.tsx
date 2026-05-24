import { memo, useCallback } from 'react';
import { BriefcaseIcon, TrashIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import {
  WORKSPACE_OUTLINE_CONTROL_CLASS,
  WORKSPACE_VISIT_ACTION_LABEL_ROW
} from '@/components/pages/_app/patient-detail/tab-teeth-diagram/teeth-diagram-workspace-constants';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common/cn';

import type { TeethDiagramWorkspaceVisitActionsState } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/teeth-diagram-workspace';

interface TeethDiagramWorkspaceVisitActionsProps {
  visitActions: TeethDiagramWorkspaceVisitActionsState;
}

function TeethDiagramWorkspaceVisitActions(
  props: TeethDiagramWorkspaceVisitActionsProps
) {
  const visitActions = props.visitActions;
  const noVisitSelected = visitActions.selectedVisitId == null;
  const showDeleteControl = noVisitSelected || visitActions.canDeleteVisit;

  const handlePrefetchEquipmentStockDialog = useCallback(() => {
    if (noVisitSelected || !visitActions.branchId) {
      return;
    }

    visitActions.onPrefetchEquipmentStockDialog?.();
  }, [
    noVisitSelected,
    visitActions.branchId,
    visitActions.onPrefetchEquipmentStockDialog
  ]);

  return (
    <div className="flex w-full shrink-0 flex-row flex-nowrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        prefixIcon={BriefcaseIcon}
        prefixIconProps={{ className: 'size-4', weight: 'duotone' }}
        className={cn(WORKSPACE_OUTLINE_CONTROL_CLASS, 'flex-1')}
        disabled={noVisitSelected || !visitActions.branchId}
        onPointerEnter={handlePrefetchEquipmentStockDialog}
        onFocus={handlePrefetchEquipmentStockDialog}
        onClick={visitActions.onOpenStockDialog}
      >
        <TruncateText className="min-w-0 text-start">
          {visitActions.attachMedicalEquipmentLabel}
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

            visitActions.onRequestDeleteCurrentVisit();
          }}
        >
          <TruncateText className="min-w-0 text-start">
            {visitActions.deleteLabel}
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
  const previous = previousProps.visitActions;
  const next = nextProps.visitActions;

  return (
    previous.selectedVisitId === next.selectedVisitId &&
    previous.canDeleteVisit === next.canDeleteVisit &&
    previous.branchId === next.branchId &&
    previous.onOpenStockDialog === next.onOpenStockDialog &&
    previous.onPrefetchEquipmentStockDialog ===
      next.onPrefetchEquipmentStockDialog &&
    previous.onRequestDeleteCurrentVisit === next.onRequestDeleteCurrentVisit &&
    previous.attachMedicalEquipmentLabel === next.attachMedicalEquipmentLabel &&
    previous.deleteLabel === next.deleteLabel
  );
}

export const MemoizedTeethDiagramWorkspaceVisitActions = memo(
  TeethDiagramWorkspaceVisitActions,
  areVisitActionsPropsEqual
);
