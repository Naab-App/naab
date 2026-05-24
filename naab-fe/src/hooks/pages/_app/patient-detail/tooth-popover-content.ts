import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import {
  type FloatingSlabState,
  getFloatingSlabLayout
} from '@/components/ui/floating-list-slab';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import {
  compareToothTreatmentAssignmentsNewestFirst,
  isProvisionalTreatmentId
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';

export interface AddedTreatmentItem {
  id: string;
  toothTreatmentId: string;
  visitId: string;
  name: string;
  color: string;
  price: number;
}

interface ToothPopoverHighlightContextValue {
  slab: FloatingSlabState | null;
  setSlab: (state: FloatingSlabState | null) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

export const ToothPopoverHighlightContext =
  createContext<ToothPopoverHighlightContextValue | null>(null);

export function useToothPopoverHighlight() {
  return useContext(ToothPopoverHighlightContext);
}

export function useToothPopoverItemHighlight(itemKey: string) {
  const toothPopoverHighlight = useToothPopoverHighlight();
  const itemRef = useRef<HTMLButtonElement>(null);

  const onMouseEnter = useCallback(() => {
    if (!toothPopoverHighlight || !itemRef.current) return;

    const container = toothPopoverHighlight.containerRef.current;
    if (!container) return;

    toothPopoverHighlight.setSlab({
      layout: getFloatingSlabLayout(itemRef.current, container),
      itemKey,
      variant: 'error'
    });
  }, [toothPopoverHighlight, itemKey]);

  return { itemRef, onMouseEnter };
}

interface ToothPopoverContentPropsHook {
  toothNumber: number;
  diagram: TeethDiagramHook;
  onEmpty?: () => void;
}

function collectAddedTreatmentsForTooth(
  diagram: TeethDiagramHook,
  toothNumber: number
): AddedTreatmentItem[] {
  const entries: Array<{
    item: AddedTreatmentItem;
    createdAt: string;
    updatedAt: string;
  }> = [];

  const sourceVisits = diagram.selectedVisit
    ? [diagram.selectedVisit]
    : diagram.visits;

  for (const visit of sourceVisits) {
    if (visit.status === 'completed' || visit.status === 'cancelled') continue;

    for (const toothTreatment of visit.toothTreatments) {
      if (toothTreatment.toothNumber !== toothNumber) continue;

      entries.push({
        item: {
          id: toothTreatment.treatmentId,
          toothTreatmentId: toothTreatment.id,
          visitId: visit.id,
          name: toothTreatment.treatmentName,
          color: toothTreatment.treatmentColor,
          price: toothTreatment.effectivePrice
        },
        createdAt: toothTreatment.createdAt,
        updatedAt: toothTreatment.updatedAt
      });
    }
  }

  entries.sort(compareToothTreatmentAssignmentsNewestFirst);

  return entries.map((entry) => entry.item);
}

export function useToothPopoverContent(props: ToothPopoverContentPropsHook) {
  const addedTreatments = useMemo(
    () => collectAddedTreatmentsForTooth(props.diagram, props.toothNumber),
    [props.diagram.selectedVisit, props.diagram.visits, props.toothNumber]
  );

  const handleRemoveTreatment = useCallback(
    (item: AddedTreatmentItem) => {
      props.diagram.removeToothTreatment(item.visitId, item.toothTreatmentId);
    },
    [props.diagram]
  );

  const hasAddedTreatments = addedTreatments.length > 0;
  const notAddedTreatments = useMemo(() => {
    const addedTreatmentIds = new Set(
      addedTreatments.map((treatment) => treatment.id)
    );

    return props.diagram.filteredCatalog.filter(
      (treatment) => !addedTreatmentIds.has(treatment.id)
    );
  }, [addedTreatments, props.diagram.filteredCatalog]);
  const isLocked = props.diagram.isSelectedVisitLocked;

  const isCatalogTreatmentDisabled = useCallback(
    (treatmentId: string) =>
      isLocked || isProvisionalTreatmentId(treatmentId),
    [isLocked]
  );

  const handleAddCatalogTreatment = useCallback(
    (treatmentId: string) => {
      if (isCatalogTreatmentDisabled(treatmentId)) return;

      props.diagram.addTreatmentToTooth(treatmentId, props.toothNumber);
    },
    [isCatalogTreatmentDisabled, props.diagram, props.toothNumber]
  );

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

  const clearHighlight = useCallback(() => setSlab(null), []);

  const stopWheelPropagation = useCallback(
    (event: React.WheelEvent<HTMLDivElement>) => {
      event.stopPropagation();
    },
    []
  );

  return {
    addedTreatments,
    notAddedTreatments,
    handleAddCatalogTreatment,
    isCatalogTreatmentDisabled,
    handleRemoveTreatment,
    hasAddedTreatments,
    isLocked,
    slab,
    highlightContextValue,
    containerRef,
    clearHighlight,
    stopWheelPropagation
  };
}
