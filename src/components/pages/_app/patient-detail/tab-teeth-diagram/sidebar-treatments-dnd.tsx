import {
  LockKeyIcon,
  MagnifyingGlassIcon,
  PillIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DraggableTreatmentCard } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';
import { parseNumeric } from '@/utils/common/currency';

interface SidebarTreatmentsDndProps {
  diagram: TeethDiagramHook;
}

export function SidebarTreatmentsDnd(props: SidebarTreatmentsDndProps) {
  const { diagram } = props;
  const { t } = useTranslation();
  const isViewOnly = diagram.isSelectedVisitLocked;
  const invoiceStatus = diagram.selectedVisitInvoiceStatus;

  const lockTitle =
    invoiceStatus === 'paid'
      ? t('teethDiagram.visitLockedPaid', 'Invoice paid')
      : t('teethDiagram.visitLockedPartial', 'Invoice partially paid');

  const lockDescription =
    invoiceStatus === 'paid'
      ? t(
          'teethDiagram.visitLockedPaidDescription',
          'This visit cannot be edited'
        )
      : t(
          'teethDiagram.visitLockedPartialDescription',
          'This visit cannot be edited'
        );

  return (
    <div className="relative flex max-2xl:w-60 w-96 shrink-0 flex-col m-2.5 border border-border-default rounded-lg bg-background-base overflow-hidden">
      <div
        className={cn(
          'absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 backdrop-blur-sm bg-black/20 transition-opacity duration-300 ease-out',
          isViewOnly ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
        aria-hidden={!isViewOnly}
      >
        <div
          className={cn(
            'flex flex-col items-center gap-2.5 transition-all duration-300 delay-75',
            isViewOnly
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-0 translate-y-2 scale-95'
          )}
        >
          <div className="flex items-center justify-center size-12 rounded-full bg-black/10 backdrop-blur-md ring-1 ring-black/30">
            <LockKeyIcon
              className="size-6 text-black"
              weight="duotone"
              aria-hidden="true"
            />
          </div>
          <div className="flex flex-col items-center gap-1 text-center px-4">
            <span className="text-sm font-medium text-black">{lockTitle}</span>
            <span className="text-xs text-black/70">{lockDescription}</span>
          </div>
        </div>
      </div>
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
          disabled={isViewOnly}
        />
      </div>
      <div className="flex-1 min-h-0">
        <div className="grid max-2xl:grid-cols-1 grid-cols-2 gap-3 p-2.5 h-full overflow-y-auto hide-scrollbar">
          {diagram.filteredCatalog.map((treatment) => (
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
              onClickCard={() => {
                if (!diagram.selectedVisit) return;

                diagram.openPriceOverrideDialog({
                  treatmentId: treatment.id,
                  treatmentName: treatment.name,
                  originalPrice: parseNumeric(treatment.price),
                  overriddenPrice:
                    diagram.priceOverrides.get(treatment.id) ?? null
                });
              }}
            />
          ))}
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
                  <EmptyTitle>{t('teethDiagram.noTreatmentsFound')}</EmptyTitle>
                  <EmptyDescription>
                    {t('teethDiagram.noTreatmentsFoundDescription')}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
