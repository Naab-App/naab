import { PillIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import type { InvoiceTreatment } from '@/hooks/pages/_app/sales/payment-dialog';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';

interface TreatmentsTableProps {
  treatments: InvoiceTreatment[];
}

const TREATMENT_ROW_HEIGHT = 45;
const MIN_VISIBLE_TREATMENT_ROWS = 2;
const MAX_VISIBLE_TREATMENT_ROWS = 3;
const BORDER_OVERLAP_ADJUSTMENT = 1;

export function TreatmentsTable(props: TreatmentsTableProps) {
  const { t } = useTranslation();

  if (props.treatments.length === 0) {
    return (
      <p className="text-sm text-text-secondary text-center py-4">
        {t('sales.paymentDialog.treatments.noTreatments')}
      </p>
    );
  }

  const total = props.treatments.reduce(
    (sum, treatment) => sum + parseNumeric(treatment.effectivePrice),
    0
  );
  const totalQuantity = props.treatments.reduce(
    (sum, treatment) => sum + treatment.quantity,
    0
  );
  const minVisibleRows = Math.min(
    props.treatments.length,
    MIN_VISIBLE_TREATMENT_ROWS
  );
  const minBodyHeight =
    minVisibleRows > 0 ? minVisibleRows * TREATMENT_ROW_HEIGHT : undefined;
  const adjustedMinBodyHeight = minBodyHeight
    ? Math.max(minBodyHeight - BORDER_OVERLAP_ADJUSTMENT, 0)
    : undefined;
  const maxBodyHeight = Math.max(
    MAX_VISIBLE_TREATMENT_ROWS * TREATMENT_ROW_HEIGHT -
      BORDER_OVERLAP_ADJUSTMENT,
    0
  );

  return (
    <div className="border rounded-xl overflow-hidden flex flex-col min-h-0">
      <div className="grid grid-cols-[1fr_auto_auto] gap-4 px-4 py-3 bg-background-surface border-b text-sm text-text-secondary shrink-0">
        <span>{t('sales.paymentDialog.treatments.treatment')}</span>
        <span className="w-24 text-end">
          {t('sales.paymentDialog.treatments.price')}
        </span>
        <span className="w-16 text-end">
          {t('sales.paymentDialog.treatments.quantity')}
        </span>
      </div>
      <div
        className="overflow-y-auto min-h-0"
        style={{
          minHeight: adjustedMinBodyHeight
            ? `min(100%, ${adjustedMinBodyHeight}px)`
            : undefined,
          maxHeight: `${maxBodyHeight}px`
        }}
      >
        {props.treatments.map((treatment) => (
          <div
            key={treatment.id}
            className="grid grid-cols-[1fr_auto_auto] gap-4 items-center px-4 hover:bg-background-surface/50 transition-colors border-b border-border-subtle last:border-b-0"
            style={{ minHeight: `${TREATMENT_ROW_HEIGHT}px` }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <PillIcon
                className="size-5 text-text-secondary shrink-0"
                weight="duotone"
              />
              <TruncateText className="text-text-primary text-sm">
                {treatment.treatmentName}
              </TruncateText>
            </div>
            <span className="text-text-primary text-sm font-medium w-24 text-end">
              {formatCurrency(parseNumeric(treatment.effectivePrice))}
            </span>
            <span className="text-text-primary text-sm font-medium w-16 text-end tabular-nums">
              {treatment.quantity}
            </span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-[1fr_auto_auto] gap-4 px-4 py-3 bg-background-surface border-t text-sm font-medium shrink-0">
        <span className="text-text-primary">
          {t('sales.paymentDialog.treatments.total')}
        </span>
        <span className="text-text-primary w-24 text-end">
          {formatCurrency(total)}
        </span>
        <span className="text-text-primary w-16 text-end tabular-nums">
          {totalQuantity}
        </span>
      </div>
    </div>
  );
}
