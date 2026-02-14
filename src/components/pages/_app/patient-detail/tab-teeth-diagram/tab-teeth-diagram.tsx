import { useCallback, useEffect } from 'react';
import type { StockItemListItem } from '@/api/stock/types';
import { useTranslation } from 'react-i18next';
import { PriceOverrideDialog } from '@/components/dialogts/pages/_app/patient-detail/tab-teeth-diagram/price-override-dialog';
import { CenterPanel } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/center-panel';
import { SidebarVisits } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visits';
import { Button } from '@/components/ui/button';
import { useUnsavedChanges } from '@/hooks/common/use-unsaved-changes';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useSidebarVisits } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import { useTeethDiagram } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useTeethDiagramPageStore } from '@/stores/teeth-diagram-page';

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
  const sidebarVisits = useSidebarVisits({ diagram });
  const { t } = useTranslation();
  const registerTeethDiagramPage = useTeethDiagramPageStore(
    (state) => state.register
  );
  const unregisterTeethDiagramPage = useTeethDiagramPageStore(
    (state) => state.unregister
  );

  useEffect(() => {
    registerTeethDiagramPage();

    return unregisterTeethDiagramPage;
  }, [registerTeethDiagramPage, unregisterTeethDiagramPage]);

  const handleSelectStockItem = useCallback(
    (visitId: string, item: StockItemListItem) => {
      diagram.addStockItem(
        visitId,
        item.id,
        item.name,
        item.imageUrl,
        1,
        item.assetValue ?? 0
      );
    },
    [diagram]
  );

  const handleRemoveStockItem = useCallback(
    (visitId: string, itemId: string) => {
      diagram.removeStockItem(visitId, itemId);
    },
    [diagram]
  );

  const handleSave = useCallback(async () => {
    await diagram.batchSave().catch(() => null);
  }, [diagram]);

  const { dialog: unsavedChangesDialog } = useUnsavedChanges({
    isDirty: diagram.hasUnsavedChanges
  });

  const selectedStockIds = diagram.visits.reduce(
    (acc, visit) => {
      const stockIds = new Set(
        visit.stockItems?.map((s) => s.stockItemId) ?? []
      );
      if (stockIds.size > 0) {
        acc[visit.id] = stockIds;
      }

      return acc;
    },
    {} as Record<string, Set<string>>
  );

  const stockItemsMap = diagram.visits.reduce(
    (acc, visit) => {
      const items =
        visit.stockItems?.map((s) => ({
          stockItemId: s.stockItemId,
          name: s.stockItemName,
          quantity: s.quantity
        })) ?? [];
      if (items.length > 0) {
        acc[visit.id] = items;
      }

      return acc;
    },
    {} as Record<string, VisitStockItem[]>
  );

  return (
    <>
      <div className="flex h-full w-full flex-col overflow-hidden bg-background-surface">
        <div className="flex flex-1 min-h-0">
          <SidebarVisits
            sidebarVisits={sidebarVisits}
            stockItemsMap={stockItemsMap}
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
        <div className="flex shrink-0 justify-end gap-2 border-t border-border-default/60 bg-background-base px-4 py-3.5">
          {diagram.hasUnsavedChanges && (
            <Button
              variant="outline"
              onClick={diagram.discardChanges}
              disabled={diagram.isSaving}
            >
              {t('common.discard')}
            </Button>
          )}
          <Button
            variant="primary"
            onClick={() => {
              void handleSave();
            }}
            loading={diagram.isSaving}
            disabled={!diagram.hasUnsavedChanges}
          >
            {t('teethDiagram.save')}
          </Button>
        </div>
      </div>
      {diagram.priceOverrideDialog && <PriceOverrideDialog diagram={diagram} />}
      {unsavedChangesDialog}
    </>
  );
}
