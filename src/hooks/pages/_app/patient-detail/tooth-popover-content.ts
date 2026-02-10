import { useCallback, useMemo, useState } from 'react';

import { useVirtualizer } from '@tanstack/react-virtual';

import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

interface AddedTreatmentInfo {
  toothTreatmentId: string;
  visitId: string;
  effectivePrice: number;
}

export interface TreatmentItem {
  id: string;
  name: string;
  color: string;
  price: number;
  isAdded: boolean;
  toothTreatmentId?: string;
  visitId?: string;
}

export type ListItem =
  | { type: 'section'; key: string; label: 'added' | 'available' }
  | { type: 'treatment'; data: TreatmentItem };

interface UseToothPopoverContentOptions {
  toothNumber: number;
  diagram: TeethDiagramHook;
}

const TREATMENT_ROW_HEIGHT = 44;
const SECTION_HEADER_HEIGHT = 36;

export function useToothPopoverContent(options: UseToothPopoverContentOptions) {
  const { toothNumber, diagram } = options;
  const [search, setSearch] = useState('');
  const [scrollElement, setScrollElement] = useState<HTMLDivElement | null>(
    null
  );

  const addedInfo = useMemo(() => {
    const map = new Map<string, AddedTreatmentInfo>();
    for (const v of diagram.visits) {
      if (v.status === 'completed' || v.status === 'cancelled') continue;
      for (const tt of v.toothTreatments) {
        if (tt.toothNumber === toothNumber && !map.has(tt.treatmentId)) {
          map.set(tt.treatmentId, {
            toothTreatmentId: tt.id,
            visitId: v.id,
            effectivePrice: tt.effectivePrice
          });
        }
      }
    }
    return map;
  }, [diagram.visits, toothNumber]);

  const addedCount = addedInfo.size;

  const listItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const addedItems: TreatmentItem[] = [];
    const availableItems: TreatmentItem[] = [];

    for (const tr of diagram.treatmentsCatalog) {
      if (
        q &&
        !tr.name.toLowerCase().includes(q) &&
        !tr.code?.toLowerCase().includes(q)
      )
        continue;

      const added = addedInfo.get(tr.id);
      const overridePrice = diagram.priceOverrides.get(tr.id);

      const item: TreatmentItem = {
        id: tr.id,
        name: tr.name,
        color: tr.color,
        price: added ? added.effectivePrice : (overridePrice ?? tr.price ?? 0),
        isAdded: !!added,
        toothTreatmentId: added?.toothTreatmentId,
        visitId: added?.visitId
      };

      if (item.isAdded) {
        addedItems.push(item);
      } else {
        availableItems.push(item);
      }
    }

    const items: ListItem[] = [];

    if (addedItems.length > 0) {
      items.push({ type: 'section', key: 'section-added', label: 'added' });
      for (const item of addedItems) {
        items.push({ type: 'treatment', data: item });
      }
    }

    if (availableItems.length > 0) {
      if (addedItems.length > 0) {
        items.push({
          type: 'section',
          key: 'section-available',
          label: 'available'
        });
      }
      for (const item of availableItems) {
        items.push({ type: 'treatment', data: item });
      }
    }

    return items;
  }, [diagram.treatmentsCatalog, addedInfo, search, diagram.priceOverrides]);

  const virtualizer = useVirtualizer({
    count: listItems.length,
    getScrollElement: () => scrollElement,
    estimateSize: (index) =>
      listItems[index]?.type === 'section'
        ? SECTION_HEADER_HEIGHT
        : TREATMENT_ROW_HEIGHT,
    overscan: 5
  });

  const handleToggleTreatment = useCallback(
    (item: TreatmentItem) => {
      if (item.isAdded && item.visitId && item.toothTreatmentId) {
        diagram.removeToothTreatment(item.visitId, item.toothTreatmentId);
      } else if (!item.isAdded) {
        diagram.addTreatmentToTooth(item.id, toothNumber);
      }
    },
    [
      diagram.removeToothTreatment,
      diagram.addTreatmentToTooth,
      toothNumber,
      diagram
    ]
  );

  const hasResults = listItems.some((item) => item.type === 'treatment');

  return {
    search,
    setSearch,
    addedCount,
    listItems,
    virtualizer,
    setScrollElement,
    handleToggleTreatment,
    hasResults
  };
}

export type ToothPopoverContentHook = ReturnType<typeof useToothPopoverContent>;
