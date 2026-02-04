import type { Visit } from '@/schemas/pages/_app/patient-detail/add-treatment-plan-dialog';
import { ArrowLeftIcon, ArrowRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import { Button } from '@/components/ui/button';
import { DialogStackNext } from '@/components/vendor/kibo-ui/dialog-stack';
import { cn } from '@/utils/common';

interface VisitsSummaryProps {
  visits: Visit[];
  onEdit: () => void;
  onRemove: () => void;
  hasError?: boolean;
}

export function VisitsSummary(props: VisitsSummaryProps) {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.dir() === 'rtl';

  if (props.visits.length === 0) {
    return null;
  }

  const ArrowIcon = isRTL ? ArrowLeftIcon : ArrowRightIcon;

  return (
    <div
      className={cn(
        'border-s-2 ps-3 py-2 flex items-center justify-between',
        props.hasError ? 'border-error' : 'border-primary'
      )}
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-text-primary">
          {t('patientDetail.treatmentPlanDialog.visits', {
            count: props.visits.length
          })}
        </span>
        <div className="flex items-center gap-1 text-xs text-text-secondary">
          {props.visits.slice(0, 4).map((visit, index) => (
            <span key={visit.id} className="flex items-center gap-1">
              {index > 0 && (
                <ArrowIcon size={10} className="text-text-tertiary" />
              )}
              <TruncateText
                className={cn(
                  index === 3 && props.visits.length > 4 && 'max-w-16'
                )}
              >
                {visit.name ||
                  t('patientDetail.treatmentPlanDialog.visitNumber', {
                    number: index + 1
                  })}
              </TruncateText>
            </span>
          ))}
          {props.visits.length > 4 && (
            <span className="text-text-tertiary">...</span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1">
        <DialogStackNext asChild>
          <Button
            type="button"
            variant="link"
            size="xs"
            onClick={props.onEdit}
            className={cn('text-primary', props.hasError && 'text-error')}
          >
            {t('patientDetail.treatmentPlanDialog.edit')}
          </Button>
        </DialogStackNext>
        <Button
          type="button"
          variant="link"
          size="xs"
          onClick={props.onRemove}
          className="text-error"
        >
          {t('patientDetail.treatmentPlanDialog.remove')}
        </Button>
      </div>
    </div>
  );
}
