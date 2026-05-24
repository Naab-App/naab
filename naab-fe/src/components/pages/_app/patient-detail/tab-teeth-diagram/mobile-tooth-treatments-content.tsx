import { useCallback, useMemo } from 'react';
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { ToothPopoverTreatmentRow } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tooth-popover-treatment-row';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useToothPopoverContent } from '@/hooks/pages/_app/patient-detail/tooth-popover-content';
import { cn } from '@/utils/common/cn';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';

interface MobileToothTreatmentsContentProps {
  toothNumber: number;
  diagram: TeethDiagramHook;
}

export function MobileToothTreatmentsContent(
  props: MobileToothTreatmentsContentProps
) {
  const { t } = useTranslation();
  const toothPopoverContent = useToothPopoverContent({
    toothNumber: props.toothNumber,
    diagram: props.diagram
  });

  const notAddedTreatments = useMemo(() => {
    return props.diagram.filteredCatalog.filter((treatment) => {
      return props.diagram.canPlaceTreatmentAtTooth(
        treatment,
        props.toothNumber
      );
    });
  }, [props.diagram, props.toothNumber]);

  const handleAddTreatment = useCallback(
    (treatmentId: string) => {
      if (toothPopoverContent.isLocked) return;
      if (treatmentId.startsWith('local-treatment-')) return;

      props.diagram.addTreatmentPlacement(treatmentId, props.toothNumber);
    },
    [toothPopoverContent.isLocked, props.diagram, props.toothNumber]
  );

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-background-base">
      <Input
        value={props.diagram.catalogSearch}
        variant="ghost"
        size="3xl"
        onChange={(event) => props.diagram.setCatalogSearch(event.target.value)}
        placeholder={t('teethDiagram.searchTreatments')}
        prefixIcon={<MagnifyingGlassIcon className="size-5" weight="regular" />}
        suffixIcon={
          props.diagram.catalogSearch ? (
            <IconButton
              variant="ghost"
              size="iconSm"
              icon={XIcon}
              iconProps={{
                className: 'size-4 text-text-tertiary',
                weight: 'bold'
              }}
              tooltip={t('common.clear')}
              onClick={() => props.diagram.setCatalogSearch('')}
            />
          ) : undefined
        }
      />
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3">
        <div className="space-y-4 pb-2">
          {toothPopoverContent.addedTreatments.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-text-primary">
                {t('teethDiagram.addedTreatments')}
              </h3>
              <div className="rounded-xl border border-border-default/60 bg-background-default p-1">
                {toothPopoverContent.addedTreatments.map((treatment) => (
                  <ToothPopoverTreatmentRow
                    key={treatment.toothTreatmentId}
                    treatment={treatment}
                    onRemove={toothPopoverContent.handleRemoveTreatment}
                    isLocked={toothPopoverContent.isLocked}
                  />
                ))}
              </div>
            </section>
          )}
          {notAddedTreatments.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-text-primary">
                {t('teethDiagram.notAddedTreatments')}
              </h3>
              <div className="space-y-1 rounded-xl border border-border-default/60 bg-background-default p-1">
                {notAddedTreatments.map((treatment) => {
                  const isDisabled =
                    toothPopoverContent.isLocked ||
                    treatment.id.startsWith('local-treatment-');

                  return (
                    <button
                      key={treatment.id}
                      type="button"
                      onClick={() => handleAddTreatment(treatment.id)}
                      disabled={isDisabled}
                      className={cn(
                        'relative z-10 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start transition-colors',
                        isDisabled
                          ? 'cursor-not-allowed opacity-60'
                          : 'cursor-pointer'
                      )}
                    >
                      <span className="relative flex size-5 shrink-0 items-center justify-center">
                        <span
                          className="size-4 rounded-full ring-1 ring-black/5"
                          style={{ backgroundColor: treatment.color }}
                        />
                      </span>
                      <TruncateText className="flex-1 text-sm font-medium text-text-primary">
                        {treatment.name}
                      </TruncateText>
                      <span className="shrink-0 text-xs tabular-nums text-text-tertiary">
                        {formatCurrency(parseNumeric(treatment.price))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
