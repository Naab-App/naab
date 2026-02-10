import { useCallback, useMemo, useState } from 'react';

import { useTranslation } from 'react-i18next';

import type { StockItemListItem } from '@/api/stock/types';
import { Button } from '@/components/ui/button';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useTeethDiagram } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

import { CenterPanel } from './center-panel';
import { PriceOverrideDialog } from './price-override-dialog';
import { SidebarVisits } from './sidebar-visits';

export interface VisitStockItem {
  stockItemId: string;
  name: string;
  quantity: number;
  maxQuantity?: number;
}

interface TabTeethDiagramProps {
  patientDetail: PatientDetailHook;
}

export function TabTeethDiagram(props: TabTeethDiagramProps) {
  const diagram = useTeethDiagram(props.patientDetail);
  const { t } = useTranslation();
  const [visitStockItemsMap, setVisitStockItemsMap] = useState<Record<string, VisitStockItem[]>>({});
  const [selectedStockIds, setSelectedStockIds] = useState<Record<string, Set<string>>>({});

  const handleSelectStockItem = useCallback((visitId: string, item: StockItemListItem) => {
    setSelectedStockIds((prev) => {
      const visitSet = new Set(prev[visitId] ?? []);
      visitSet.add(item.id);
      return { ...prev, [visitId]: visitSet };
    });
    setVisitStockItemsMap((prev) => {
      const visitItems = prev[visitId] ?? [];
      if (visitItems.some((i) => i.stockItemId === item.id)) return prev;
      return {
        ...prev,
        [visitId]: [...visitItems, { stockItemId: item.id, name: item.name, quantity: 1 }]
      };
    });
  }, []);

  const handleRemoveStockItem = useCallback((visitId: string, itemId: string) => {
    setSelectedStockIds((prev) => {
      const visitSet = new Set(prev[visitId] ?? []);
      visitSet.delete(itemId);
      return { ...prev, [visitId]: visitSet };
    });
    setVisitStockItemsMap((prev) => {
      const visitItems = prev[visitId] ?? [];
      return {
        ...prev,
        [visitId]: visitItems.filter((i) => i.stockItemId !== itemId)
      };
    });
  }, []);

  const hasVisitsWithTreatments = useMemo(
    () =>
      diagram.visits.some(
        (v) =>
          v.status !== 'completed' &&
          v.status !== 'cancelled' &&
          v.toothTreatments.length > 0
      ),
    [diagram.visits]
  );

  return (
    <>
      <div className="flex h-full w-full flex-col overflow-hidden bg-background-surface">
        <div className="flex flex-1 min-h-0">
          <SidebarVisits
            diagram={diagram}
            stockItemsMap={visitStockItemsMap}
            selectedStockIds={selectedStockIds}
            onSelectStockItem={handleSelectStockItem}
            onRemoveStockItem={handleRemoveStockItem}
          />
          <div className="flex flex-1 min-w-0 flex-col border-s border-border-default/60 bg-background-default">
            <div className="flex-1 min-h-0 overflow-auto">
              <CenterPanel diagram={diagram} />
            </div>
          </div>
        </div>
        <div className="flex shrink-0 justify-end border-t border-border-default/60 bg-background-base px-4 py-3.5">
          <Button
            variant="primary"
            onClick={diagram.syncInvoices}
            loading={diagram.isSyncingInvoices}
            disabled={!hasVisitsWithTreatments}
          >
            {t('teethDiagram.save', 'حفظ التغييرات')}
          </Button>
        </div>
      </div>

      {diagram.priceOverrideDialog && (
        <PriceOverrideDialog
          state={diagram.priceOverrideDialog}
          onSave={diagram.setPriceOverride}
          onClose={diagram.closePriceOverrideDialog}
        />
      )}
    </>
  );
}
