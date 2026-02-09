import { useMemo } from 'react';

import { BuildingsIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ScheduleVisit } from '@/hooks/pages/_app/schedule';
import { cn, formatTime } from '@/utils/common';

interface VisitCardProps {
  visit: ScheduleVisit;
  className?: string;
}

function buildReferenceNumber(id: string) {
  const suffix = id.replace(/-/g, '').slice(-5).toUpperCase();
  return `#VST${suffix}`;
}

export function VisitCard(props: VisitCardProps) {
  const { t, i18n } = useTranslation();

  const reference = useMemo(
    () => buildReferenceNumber(props.visit.id),
    [props.visit.id]
  );

  const timeRange = useMemo(() => {
    const start = formatTime(i18n.language, props.visit.startTime);
    const end = formatTime(i18n.language, props.visit.endTime);
    return `${start} - ${end}`;
  }, [i18n.language, props.visit.endTime, props.visit.startTime]);

  const isMultiple = props.visit.isMultipleTreatments;
  const badgeVariant = isMultiple ? 'purple' : 'success';
  const badgeLabel = isMultiple
    ? t('schedulePage.multiple')
    : t('schedulePage.single');

  const showInvoiceSection =
    props.visit.status === 'completed' && !!props.visit.invoiceId;

  return (
    <div
      className={cn(
        'rounded-lg border border-border-default bg-background-base p-4 shadow-xs',
        props.className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <TruncateText className="flex-1 min-w-0 text-xs font-medium text-text-secondary">
          {timeRange}
        </TruncateText>
        <span className="text-xs font-medium text-text-tertiary shrink-0">
          {reference}
        </span>
      </div>

      <div className="flex items-start justify-between gap-3 mt-2">
        <p className="text-sm font-semibold text-text-primary leading-snug">
          {props.visit.title}
        </p>
        <Badge variant={badgeVariant}>{badgeLabel}</Badge>
      </div>

      {props.visit.treatmentInfo && (
        <p className="text-xs text-text-secondary mt-1 leading-relaxed">
          {props.visit.treatmentInfo}
        </p>
      )}

      {props.visit.branchName && (
        <div className="flex items-center gap-2 mt-3 text-xs text-text-secondary">
          <BuildingsIcon size={14} weight="duotone" />
          <TruncateText>{props.visit.branchName}</TruncateText>
        </div>
      )}

      {showInvoiceSection && (
        <div className="mt-4 rounded-lg border border-border-default bg-background-surface/60 p-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-text-tertiary">
              {t('schedulePage.totalPayment')}
            </p>
            <p className="text-base font-semibold text-text-primary">
              ₪{props.visit.mockInvoiceAmount.toFixed(2)}
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              void 0;
            }}
          >
            {t('schedulePage.pay')}
          </Button>
        </div>
      )}
    </div>
  );
}
