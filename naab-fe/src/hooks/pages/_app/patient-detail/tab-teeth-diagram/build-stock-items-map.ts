import type { VisitResponse } from '@/lib/convex/data/visits';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/visit-stock-item';

export function buildStockItemsMap(
  visits: VisitResponse[]
): Record<string, VisitStockItem[]> {
  return visits.reduce(
    (acc, visit) => {
      const items =
        visit.stockItems?.map((stockItem) => ({
          id: stockItem.id,
          stockItemId: stockItem.stockItemId,
          name: stockItem.stockItemName,
          imageUrl: stockItem.stockItemImageUrl,
          quantity: stockItem.quantity
        })) ?? [];

      if (items.length > 0) {
        acc[visit.id] = items;
      }

      return acc;
    },
    {} as Record<string, VisitStockItem[]>
  );
}
