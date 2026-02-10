import { useCallback, useEffect, useMemo, useState } from 'react';

import { useTranslation } from 'react-i18next';

import type { StockItemListItem } from '@/api/stock/types';
import type { VisitResponse } from '@/api/visits/types';
import { Button } from '@/components/ui/button';
import { useUnsavedChanges } from '@/hooks/common';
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

function buildVisitsSyncFingerprint(visits: VisitResponse[]) {
  return visits
    .filter(
      (visit) =>
        visit.status !== 'completed' &&
        visit.status !== 'cancelled' &&
        visit.toothTreatments.length > 0
    )
    .map((visit) => {
      const treatmentsFingerprint = [...visit.toothTreatments]
        .sort((a, b) => a.id.localeCompare(b.id))
        .map(
          (treatment) =>
            `${treatment.id}:${treatment.toothNumber}:${
              treatment.treatmentId
            }:${treatment.priceOverride ?? ''}:${treatment.effectivePrice}`
        )
        .join('|');

      return `${visit.id}:${treatmentsFingerprint}`;
    })
    .sort()
    .join('||');
}

export function TabTeethDiagram(props: TabTeethDiagramProps) {
  const diagram = useTeethDiagram(props.patientDetail);
  const { t } = useTranslation();
  const [visitStockItemsMap, setVisitStockItemsMap] = useState<
    Record<string, VisitStockItem[]>
  >({});
  const [selectedStockIds, setSelectedStockIds] = useState<
    Record<string, Set<string>>
  >({});
  const [lastSavedFingerprint, setLastSavedFingerprint] = useState<
    string | null
  >(null);

  const currentVisitsFingerprint = useMemo(
    () => buildVisitsSyncFingerprint(diagram.visits),
    [diagram.visits]
  );
  const patientId = diagram.patientId;
  const syncInvoices = diagram.syncInvoices;
  const visits = diagram.visits;

  useEffect(() => {
    setLastSavedFingerprint((current) =>
      patientId && current ? null : current
    );
  }, [patientId]);

  useEffect(() => {
    if (!diagram.isLoading && lastSavedFingerprint === null) {
      setLastSavedFingerprint(currentVisitsFingerprint);
    }
  }, [diagram.isLoading, lastSavedFingerprint, currentVisitsFingerprint]);

  const handleSelectStockItem = useCallback(
    (visitId: string, item: StockItemListItem) => {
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
          [visitId]: [
            ...visitItems,
            { stockItemId: item.id, name: item.name, quantity: 1 }
          ]
        };
      });
    },
    []
  );

  const handleRemoveStockItem = useCallback(
    (visitId: string, itemId: string) => {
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
    },
    []
  );

  const hasUnsavedChanges = useMemo(
    () =>
      lastSavedFingerprint !== null &&
      currentVisitsFingerprint !== lastSavedFingerprint,
    [currentVisitsFingerprint, lastSavedFingerprint]
  );

  const handleSyncInvoices = useCallback(async () => {
    const result = await syncInvoices().catch(() => null);
    if (!result) return;

    const syncedVisitsById = new Map(
      result.data.map((visit) => [visit.id, visit])
    );
    const mergedVisits = visits.map(
      (visit) => syncedVisitsById.get(visit.id) ?? visit
    );
    setLastSavedFingerprint(buildVisitsSyncFingerprint(mergedVisits));
  }, [syncInvoices, visits]);

  const { dialog: unsavedChangesDialog } = useUnsavedChanges({
    isDirty: hasUnsavedChanges
  });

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
            onClick={() => {
              void handleSyncInvoices();
            }}
            loading={diagram.isSyncingInvoices}
            disabled={!hasUnsavedChanges}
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
      {unsavedChangesDialog}
    </>
  );
}
