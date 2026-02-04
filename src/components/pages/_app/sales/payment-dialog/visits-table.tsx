import { CalendarDotsIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import type { Visit } from '@/hooks/pages/_app/sales/payment-dialog';

interface VisitsTableProps {
  visits: Visit[];
}

function formatDate(date: Date | string | null, locale: string): string {
  if (!date) return '-';
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function VisitsTable(props: VisitsTableProps) {
  const { t, i18n } = useTranslation();

  if (props.visits.length === 0) {
    return (
      <p className="text-sm text-text-secondary text-center py-4">
        {t('sales.paymentDialog.visits.noVisits' as never)}
      </p>
    );
  }

  return (
    <div className="border rounded-xl overflow-hidden">
      <div className="grid grid-cols-[1fr_auto_auto] gap-4 px-4 py-3 bg-background-surface border-b text-sm text-text-secondary">
        <span>{t('sales.paymentDialog.visits.title' as never)}</span>
        <span className="w-24 text-start">
          {t('sales.paymentDialog.visits.dentist' as never)}
        </span>
        <span className="w-24 text-start">
          {t('sales.paymentDialog.visits.date' as never)}
        </span>
      </div>
      <div>
        {props.visits.map((visit) => (
          <div
            key={visit.id}
            className="grid grid-cols-[1fr_auto_auto] gap-4 items-center px-4 py-3 hover:bg-background-surface/50 transition-colors border-b border-border-subtle last:border-b-0"
          >
            <div className="flex items-center gap-3 min-w-0">
              <CalendarDotsIcon
                className="size-5 text-text-secondary shrink-0"
                weight="duotone"
              />
              <TruncateText className="text-text-primary text-sm">
                {visit.title ?? '-'}
              </TruncateText>
            </div>
            <TruncateText className="text-text-secondary text-sm w-24 text-start">
              {visit.dentistName ?? '-'}
            </TruncateText>
            <span className="text-text-secondary text-sm w-24 text-start">
              {formatDate(visit.startTime, i18n.language)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
