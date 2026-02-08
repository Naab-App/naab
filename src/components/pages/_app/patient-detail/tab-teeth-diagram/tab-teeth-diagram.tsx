import { useCallback, useMemo, useState } from 'react';

import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { VisitStockDialog } from '@/components/pages/_app/treatment-plan/treatment-plan-form/visit-stock-dialog';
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
  const [stockDialogVisitId, setStockDialogVisitId] = useState<string | null>(null);
  const [visitStockItemsMap, setVisitStockItemsMap] = useState<Record<string, VisitStockItem[]>>({});

  const stockDialogVisit = useMemo(
    () => (stockDialogVisitId ? diagram.visits.find((v) => v.id === stockDialogVisitId) ?? null : null),
    [stockDialogVisitId, diagram.visits]
  );

  const handleAddStockItems = useCallback((visitId: string) => {
    setStockDialogVisitId(visitId);
  }, []);

  const handleSaveStockItems = useCallback(
    (items: VisitStockItem[]) => {
      if (!stockDialogVisitId) return;
      setVisitStockItemsMap((prev) => ({ ...prev, [stockDialogVisitId]: items }));
    },
    [stockDialogVisitId]
  );

  const hasVisitsWithTreatments = useMemo(
    () => diagram.visits.some(
      (v) => v.status !== 'completed' && v.status !== 'cancelled' && v.toothTreatments.length > 0
    ),
    [diagram.visits]
  );

  return (
    <>
      <div className="flex h-full w-full flex-col overflow-hidden bg-background-surface">
        <div className="flex flex-1 min-h-0">
          <SidebarVisits diagram={diagram} onAddStockItems={handleAddStockItems} stockItemsMap={visitStockItemsMap} />
          <div className="flex flex-1 min-w-0 flex-col border-s border-border-default/60 bg-background-default">
            <div className="flex-1 min-h-0 overflow-auto">
              <CenterPanel diagram={diagram} />
            </div>
            {hasVisitsWithTreatments && (
              <div className="shrink-0 border-t border-border-default/60 bg-background-base px-4 py-3 flex justify-end">
                <Button
                  variant="primary"
                  onClick={diagram.syncInvoices}
                  loading={diagram.isSyncingInvoices}
                >
                  {t('teethDiagram.save', 'Save')}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {diagram.priceOverrideDialog && (
        <PriceOverrideDialog
          state={diagram.priceOverrideDialog}
          onSave={diagram.setPriceOverride}
          onClose={diagram.closePriceOverrideDialog}
        />
      )}

      {stockDialogVisit && (
        <VisitStockDialog
          open={!!stockDialogVisitId}
          onOpenChange={(open) => {
            if (!open) setStockDialogVisitId(null);
          }}
          branchId={stockDialogVisit.branchId}
          items={visitStockItemsMap[stockDialogVisitId!] ?? []}
          onSave={handleSaveStockItems}
        />
      )}
    </>
  );
}
