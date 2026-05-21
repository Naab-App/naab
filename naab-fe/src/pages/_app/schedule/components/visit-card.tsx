import { useMemo } from 'react';
import { BuildingsIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ScheduleVisit } from '@/hooks/pages/_app/schedule/schedule-page';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';
import { formatTime } from '@/utils/common/date-format';

interface VisitCardProps {
  visit: ScheduleVisit;
  className?: string;
}

const STATUS_STYLES: Record<string, { border: string; badge: string }> = {
  draft: { border: 'border-s-gray-400', badge: 'bg-gray-100 text-gray-600' },
  scheduled: { border: 'border-s-blue-500', badge: 'bg-blue-50 text-blue-700' },
  confirmed: {
    border: 'border-s-green-500',
    badge: 'bg-green-50 text-green-700'
  },
  in_progress: {
    border: 'border-s-primary',
    badge: 'bg-primary-light text-primary'
  },
  completed: {
    border: 'border-s-green-600',
    badge: 'bg-green-50 text-green-700'
  },
  cancelled: { border: 'border-s-red-500', badge: 'bg-red-50 text-red-700' },
  no_show: {
    border: 'border-s-orange-500',
    badge: 'bg-orange-50 text-orange-700'
  },
  late: { border: 'border-s-amber-500', badge: 'bg-amber-50 text-amber-700' }
};

const DEFAULT_STATUS_STYLE = {
  border: 'border-s-gray-400',
  badge: 'bg-gray-100 text-gray-600'
};

export function VisitCard(props: VisitCardProps) {
  const { t, i18n } = useTranslation();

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

  const effectiveDisplayStatus =
    props.visit.isLate && props.visit.displayStatus === 'in_progress'
      ? 'late'
      : props.visit.displayStatus;
  const statusStyle =
    STATUS_STYLES[effectiveDisplayStatus] ?? DEFAULT_STATUS_STYLE;
  const statusLabel = t(
    `teethDiagram.visitStatus.${effectiveDisplayStatus}`,
    effectiveDisplayStatus
  );

  return (
    <div
      className={cn(
        'rounded-lg border border-border-default border-s-4 bg-background-base p-4 shadow-xs',
        statusStyle.border,
        props.className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <TruncateText className="min-w-0 text-xs font-medium text-text-secondary">
          {timeRange}
        </TruncateText>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-[10px] font-semibold',
            statusStyle.badge
          )}
        >
          {statusLabel}
        </span>
      </div>
      <div className="flex min-w-0 items-start justify-between gap-3 mt-2">
        <TruncateText
          as="p"
          className="min-w-0 flex-1 text-sm font-semibold text-text-primary leading-snug"
        >
          {props.visit.title}
        </TruncateText>
        <Badge variant={badgeVariant}>{badgeLabel}</Badge>
      </div>
      {props.visit.treatmentInfo && (
        <TruncateText
          as="p"
          className="mt-1 text-xs text-text-secondary"
        >
          {props.visit.treatmentInfo}
        </TruncateText>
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
              {formatCurrency(props.visit.mockInvoiceAmount)}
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
