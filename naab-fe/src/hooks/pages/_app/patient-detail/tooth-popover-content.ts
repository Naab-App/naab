import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AddedTreatmentItem } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/added-treatment-item';
import type { FloatingSlabState } from '@/components/ui/floating-list-slab';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { collectAddedTreatments } from '@/hooks/pages/_app/patient-detail/tooth-popover-content/collect-added-treatments';

export type { AddedTreatmentItem };
export {
  ToothPopoverHighlightContext,
  useToothPopoverHighlight,
  useToothPopoverItemHighlight
} from '@/hooks/pages/_app/patient-detail/tooth-popover-content/highlight-context';

interface ToothPopoverContentPropsHook {
  toothNumber: number;
  diagram: TeethDiagramHook;
  onEmpty?: () => void;
}

export function useToothPopoverContent(props: ToothPopoverContentPropsHook) {
  const addedTreatments = useMemo(
    () =>
      collectAddedTreatments({
        diagram: props.diagram,
        toothNumber: props.toothNumber
      }),
    [props.diagram, props.toothNumber]
  );

  const handleRemoveTreatment = useCallback(
    (item: AddedTreatmentItem) => {
      props.diagram.removeToothTreatment(item.visitId, item.toothTreatmentId);
    },
    [props.diagram]
  );

  const hasAddedTreatments = addedTreatments.length > 0;
  const addedTreatmentIds = useMemo(
    () => new Set(addedTreatments.map((treatment) => treatment.id)),
    [addedTreatments]
  );
  const isLocked = props.diagram.isSelectedVisitLocked;

  const [slab, setSlab] = useState<FloatingSlabState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const highlightContextValue = useMemo(
    () => ({ slab, setSlab, containerRef }),
    [slab]
  );

  useEffect(() => {
    if (!hasAddedTreatments) {
      props.onEmpty?.();
    }
  }, [hasAddedTreatments, props.onEmpty]);

  return {
    addedTreatments,
    addedTreatmentIds,
    handleRemoveTreatment,
    hasAddedTreatments,
    isLocked,
    slab,
    highlightContextValue,
    containerRef,
    clearHighlight: () => setSlab(null)
  };
}
