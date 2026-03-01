import { MagnifyingGlassIcon, PillIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AddTreatmentDialog } from '@/components/dialogts/pages/_app/treatments/add-treatment-dialog';
import { DraggableTreatmentCard } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { SidebarLoadingOverlay } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-loading-overlay';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { useStandaloneAddTreatmentDialog } from '@/hooks/pages/_app/patient-detail/standalone-add-treatment-dialog';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { parseNumeric } from '@/utils/common/currency';

interface SidebarTreatmentsDndProps {
  diagram: TeethDiagramHook;
}

export function SidebarTreatmentsDnd(props: SidebarTreatmentsDndProps) {
  const { diagram } = props;
  const { t } = useTranslation();
  const standaloneAddTreatmentDialog = useStandaloneAddTreatmentDialog();

  const isCatalogEmpty = diagram.treatmentsCatalog.length === 0;

  return (
    <>
      <div className="relative flex max-2xl:w-60 w-96 shrink-0 flex-col m-2.5 border border-border-default rounded-lg bg-background-base overflow-hidden">
        <SidebarLoadingOverlay visible={diagram.isCatalogFiltering} />
        <div className="border-b border-border-default px-3 py-3">
          <Input
            value={diagram.catalogSearch}
            onChange={(event) => diagram.setCatalogSearch(event.target.value)}
            placeholder={t('teethDiagram.searchTreatments')}
            aria-label={t('teethDiagram.searchTreatments')}
            size="md"
            prefixIcon={
              <MagnifyingGlassIcon className="size-4" aria-hidden="true" />
            }
            className="w-full"
          />
        </div>
        <div className="flex-1 min-h-0">
          <div className="grid max-2xl:grid-cols-1 grid-cols-2 gap-3 p-2.5 h-full overflow-y-auto hide-scrollbar items-start content-start">
            {diagram.filteredCatalog.map((treatment) => {
              const isOptimisticTreatment = treatment.id.startsWith(
                'optimistic-treatment-'
              );

              return (
                <DraggableTreatmentCard
                  key={treatment.id}
                  treatment={{
                    id: treatment.id,
                    name: treatment.name,
                    color: treatment.color,
                    code: treatment.code,
                    price: parseNumeric(treatment.price)
                  }}
                  overriddenPrice={diagram.priceOverrides.get(treatment.id)}
                  disabled={isOptimisticTreatment}
                  onClickCard={() => {
                    if (!diagram.selectedVisit || isOptimisticTreatment) return;

                    diagram.openPriceOverrideDialog({
                      treatmentId: treatment.id,
                      treatmentName: treatment.name,
                      originalPrice: parseNumeric(treatment.price),
                      overriddenPrice:
                        diagram.priceOverrides.get(treatment.id) ?? null
                    });
                  }}
                />
              );
            })}
            {diagram.filteredCatalog.length === 0 && (
              <div className="col-span-2 flex items-center justify-center py-8">
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <PillIcon
                        className="size-5"
                        weight="duotone"
                        aria-hidden="true"
                      />
                    </EmptyMedia>
                    <EmptyTitle>
                      {t('teethDiagram.noTreatmentsFound')}
                    </EmptyTitle>
                    <EmptyDescription>
                      {isCatalogEmpty ? (
                        <span className="flex flex-col items-center gap-1.5">
                          <span>
                            {t('teethDiagram.noTreatmentsInCatalogDescription')}
                          </span>
                          <button
                            type="button"
                            onClick={
                              standaloneAddTreatmentDialog.openCreateDialog
                            }
                            className="cursor-pointer text-primary hover:opacity-80 transition-opacity"
                          >
                            {t('teethDiagram.addFirstTreatment')}
                          </button>
                        </span>
                      ) : (
                        t('teethDiagram.noTreatmentsSearchDescription')
                      )}
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </div>
            )}
          </div>
        </div>
      </div>
      {isCatalogEmpty && (
        <AddTreatmentDialog addTreatmentDialog={standaloneAddTreatmentDialog} />
      )}
    </>
  );
}
