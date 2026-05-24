import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';
import type { VisitResponse } from '@/lib/convex/data/visits';
import { parseNumeric } from '@/utils/common/currency';

export interface PriceOverrideState {
  treatmentId: string;
  treatmentName: string;
  originalPrice: number;
  overriddenPrice: number | null;
}

interface UseTeethDiagramPriceOverrideOptions {
  selectedVisit: VisitResponse | null;
  setSessionPriceOverridesByVisitId: Dispatch<
    SetStateAction<Record<string, Record<string, number>>>
  >;
}

export function useTeethDiagramPriceOverride(
  options: UseTeethDiagramPriceOverrideOptions
) {
  const [priceOverrideDialog, setPriceOverrideDialog] =
    useState<PriceOverrideState | null>(null);

  const setPriceOverride = useCallback(
    (treatmentId: string, price: number | null) => {
      if (!options.selectedVisit) {
        setPriceOverrideDialog(null);

        return;
      }

      const normalizedPrice =
        price === null ? null : Math.max(0, parseNumeric(price));
      options.setSessionPriceOverridesByVisitId((prev) => {
        const currentVisitOverrides = { ...(prev[options.selectedVisit!.id] ?? {}) };
        if (normalizedPrice === null) {
          delete currentVisitOverrides[treatmentId];
        } else {
          currentVisitOverrides[treatmentId] = normalizedPrice;
        }

        if (Object.keys(currentVisitOverrides).length === 0) {
          if (
            !Object.prototype.hasOwnProperty.call(
              prev,
              options.selectedVisit!.id
            )
          ) {
            return prev;
          }

          const next = { ...prev };
          delete next[options.selectedVisit!.id];

          return next;
        }

        return {
          ...prev,
          [options.selectedVisit!.id]: currentVisitOverrides
        };
      });
      setPriceOverrideDialog(null);
    },
    [options.selectedVisit, options.setSessionPriceOverridesByVisitId]
  );

  const openPriceOverrideDialog = useCallback((state: PriceOverrideState) => {
    setPriceOverrideDialog(state);
  }, []);

  const closePriceOverrideDialog = useCallback(() => {
    setPriceOverrideDialog(null);
  }, []);

  return {
    priceOverrideDialog,
    setPriceOverride,
    openPriceOverrideDialog,
    closePriceOverrideDialog
  };
}
