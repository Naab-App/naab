import { getDirection, resolveLocale } from '@/integrations/i18n/config';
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

/** Quantity column: centered. Price: start-aligned (toward name / RTL-safe). */
const qtyCol =
  'w-[1%] min-w-0 whitespace-nowrap text-center align-middle [unicode-bidi:isolate]';

const priceCol =
  'w-[1%] min-w-0 whitespace-nowrap text-start align-middle [unicode-bidi:isolate]';

/** Horizontal padding: one rhythm so header/body/footer columns line up. */
const pad = 'px-4';

export function TreatmentsTable(props: TreatmentsTableProps) {
  const { t, i18n } = useTranslation();
  const isRtl = getDirection(resolveLocale(i18n.language)) === 'rtl';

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
    <div
      className="border rounded-xl overflow-hidden flex flex-col min-h-0"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div
        className="overflow-y-auto min-h-0"
        style={{
          minHeight: adjustedMinBodyHeight
            ? `min(100%, ${adjustedMinBodyHeight}px)`
            : undefined,
          maxHeight: `${maxBodyHeight}px`
        }}
      >
        <table className="w-full border-collapse caption-bottom text-sm">
          <thead className="sticky top-0 z-[1] bg-background-surface">
            <tr className="border-b border-border-subtle">
              <th
                scope="col"
                className={`${pad} py-3 text-start font-normal text-text-secondary align-middle`}
              >
                {t('sales.paymentDialog.treatments.treatment')}
              </th>
              <th
                scope="col"
                className={`${pad} py-3 font-normal text-text-secondary tabular-nums ${qtyCol}`}
              >
                {t('sales.paymentDialog.treatments.quantity')}
              </th>
              <th
                scope="col"
                className={`${pad} py-3 font-normal text-text-secondary ${priceCol}`}
              >
                {t('sales.paymentDialog.treatments.price')}
              </th>
            </tr>
          </thead>
          <tbody>
            {props.treatments.map((treatment) => (
              <tr
                key={treatment.id}
                className="border-b border-border-subtle last:border-b-0 hover:bg-background-surface/50 transition-colors"
                style={{ height: `${TREATMENT_ROW_HEIGHT}px` }}
              >
                <td
                  className={`${pad} align-middle min-w-0 max-w-0 text-start`}
                >
                  {/*
                    Inner flex stays dir=ltr so the SVG is not mirrored.
                    RTL: justify-end + [text][pill] → pill is rightmost = prefix when reading RTL (start of line).
                    LTR: justify-start + [text][pill] → pill after text as usual.
                  */}
                  <div
                    className={`flex min-w-0 items-center gap-3 ${
                      isRtl ? 'justify-end' : 'justify-start'
                    }`}
                    dir="ltr"
                  >
                    <TruncateText className="min-w-0 text-sm text-text-primary">
                      {treatment.treatmentName}
                    </TruncateText>
                    <PillIcon
                      className="size-5 shrink-0 text-text-secondary [transform:none]"
                      weight="duotone"
                    />
                  </div>
                </td>
                <td
                  className={`${pad} text-sm font-medium text-text-primary ${qtyCol}`}
                >
                  <span dir="ltr" className="tabular-nums">
                    {treatment.quantity}
                  </span>
                </td>
                <td
                  className={`${pad} text-sm font-medium text-text-primary ${priceCol}`}
                >
                  <span dir="ltr">
                    {formatCurrency(parseNumeric(treatment.effectivePrice))}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="sticky bottom-0 z-[1] bg-background-surface">
            <tr className="border-t border-border-subtle">
              <td
                className={`${pad} py-3 font-medium text-text-primary align-middle`}
              >
                {t('sales.paymentDialog.treatments.total')}
              </td>
              <td
                className={`${pad} py-3 font-medium text-text-primary tabular-nums ${qtyCol}`}
              >
                <span dir="ltr">{totalQuantity}</span>
              </td>
              <td
                className={`${pad} py-3 font-medium text-text-primary ${priceCol}`}
              >
                <span dir="ltr">{formatCurrency(total)}</span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
