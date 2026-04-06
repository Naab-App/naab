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
  getFloatingSlabLayout,
  type FloatingSlabState
} from '@/components/ui/floating-list-slab';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

export interface AddedTreatmentItem {
  id: string;
  toothTreatmentId: string;
  visitId: string;
  name: string;
  color: string;
  price: number;
}

function parseTimestamp(value?: string | null): number {
  if (!value) return 0;

  const parsed = new Date(value).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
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
      itemKey: String(itemKey),
      variant: 'error'
    });
  }, [toothPopoverHighlight, itemKey]);

  return { itemRef, onMouseEnter };
}

interface UseToothPopoverContentOptions {
  toothNumber: number;
  diagram: TeethDiagramHook;
  onEmpty?: () => void;
}

export function useToothPopoverContent(options: UseToothPopoverContentOptions) {
  const { diagram, toothNumber, onEmpty } = options;

  const addedTreatments = useMemo(() => {
    const items: Array<{
      item: AddedTreatmentItem;
      createdAt: string;
      updatedAt: string;
    }> = [];

    const sourceVisits = diagram.selectedVisit
      ? [diagram.selectedVisit]
      : diagram.visits;

    for (const visit of sourceVisits) {
      if (visit.status === 'completed' || visit.status === 'cancelled')
        continue;
      for (const tt of visit.toothTreatments) {
        if (tt.toothNumber === toothNumber) {
          items.push({
            item: {
              id: tt.treatmentId,
              toothTreatmentId: tt.id,
              visitId: visit.id,
              name: tt.treatmentName,
              color: tt.treatmentColor,
              price: tt.effectivePrice
            },
            createdAt: tt.createdAt,
            updatedAt: tt.updatedAt
          });
        }
      }
    }

    items.sort((a, b) => {
      const createdDiff =
        parseTimestamp(b.createdAt) - parseTimestamp(a.createdAt);
      if (createdDiff !== 0) return createdDiff;

      return parseTimestamp(b.updatedAt) - parseTimestamp(a.updatedAt);
    });

    return items.map((entry) => entry.item);
  }, [diagram.selectedVisit, diagram.visits, toothNumber]);

  const handleRemoveTreatment = useCallback(
    (item: AddedTreatmentItem) => {
      diagram.removeToothTreatment(item.visitId, item.toothTreatmentId);
    },
    [diagram]
  );

  const hasAddedTreatments = addedTreatments.length > 0;
  const addedTreatmentIds = useMemo(
    () => new Set(addedTreatments.map((treatment) => treatment.id)),
    [addedTreatments]
  );
  const isLocked = diagram.isSelectedVisitLocked;

  const [slab, setSlab] = useState<FloatingSlabState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const highlightContextValue = useMemo(
    () => ({ slab, setSlab, containerRef }),
    [slab]
  );

  useEffect(() => {
    if (!hasAddedTreatments) {
      onEmpty?.();
    }
  }, [hasAddedTreatments, onEmpty]);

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

export type ToothPopoverContentHook = ReturnType<typeof useToothPopoverContent>;
