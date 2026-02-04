import { useMemo } from 'react';

import { BuildingsIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ScheduleAppointment } from '@/hooks/pages/_app/schedule';
import { cn } from '@/utils/common';

interface AppointmentCardProps {
  appointment: ScheduleAppointment;
  className?: string;
}

function buildReferenceNumber(id: string) {
  const suffix = id.replace(/-/g, '').slice(-5).toUpperCase();
  return `#RSV${suffix}`;
}

function formatTime(date: Date, locale: string) {
  return date.toLocaleTimeString(locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

export function AppointmentCard(props: AppointmentCardProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-US';

  const reference = useMemo(
    () => buildReferenceNumber(props.appointment.id),
    [props.appointment.id]
  );

  const timeRange = useMemo(() => {
    const start = formatTime(props.appointment.startTime, locale);
    const end = formatTime(props.appointment.endTime, locale);
    return `${start} - ${end}`;
  }, [locale, props.appointment.endTime, props.appointment.startTime]);

  const isMultiple = props.appointment.isMultipleVisits;
  const badgeVariant = isMultiple ? 'purple' : 'success';
  const badgeLabel = isMultiple
    ? t('schedulePage.multiple')
    : t('schedulePage.single');

  const showInvoiceSection =
    props.appointment.status === 'completed' && !!props.appointment.invoiceId;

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
          {props.appointment.title}
        </p>
        <Badge variant={badgeVariant}>{badgeLabel}</Badge>
      </div>

      {props.appointment.visitInfo && (
        <p className="text-xs text-text-secondary mt-1 leading-relaxed">
          {props.appointment.visitInfo}
        </p>
      )}

      {props.appointment.branchName && (
        <div className="flex items-center gap-2 mt-3 text-xs text-text-secondary">
          <BuildingsIcon size={14} weight="duotone" />
          <TruncateText>{props.appointment.branchName}</TruncateText>
        </div>
      )}

      {showInvoiceSection && (
        <div className="mt-4 rounded-lg border border-border-default bg-background-surface/60 p-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-text-tertiary">
              {t('schedulePage.totalPayment')}
            </p>
            <p className="text-base font-semibold text-text-primary">
              ₪{props.appointment.mockInvoiceAmount.toFixed(2)}
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              // TODO: Hook up invoice payment flow
            }}
          >
            {t('schedulePage.pay')}
          </Button>
        </div>
      )}
    </div>
  );
}
