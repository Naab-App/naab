import { getDirection, resolveLocale } from '@/integrations/i18n/config';
import { PillIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import type { InvoiceTreatment } from '@/hooks/pages/_app/sales/payment-dialog';
import { cn } from '@/utils/common/cn';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';

interface TreatmentsTableProps {
  treatments: InvoiceTreatment[];
}

const TREATMENT_ROW_HEIGHT = 45;
const TABLE_HEADER_HEIGHT = 45;
const TABLE_FOOTER_HEIGHT = 45;
const MIN_VISIBLE_TREATMENT_ROWS = 2;
const MAX_VISIBLE_TREATMENT_ROWS = 3;
const BORDER_OVERLAP_ADJUSTMENT = 1;
const TABLE_CHROME_HEIGHT = TABLE_HEADER_HEIGHT + TABLE_FOOTER_HEIGHT;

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
  const minViewportHeight =
    minVisibleRows > 0
      ? TABLE_CHROME_HEIGHT + minVisibleRows * TREATMENT_ROW_HEIGHT
      : undefined;
  const adjustedMinViewportHeight = minViewportHeight
    ? Math.max(minViewportHeight - BORDER_OVERLAP_ADJUSTMENT, 0)
    : undefined;
  const maxViewportHeight = Math.max(
    TABLE_CHROME_HEIGHT +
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
        className="isolate min-h-0 overflow-y-auto overscroll-y-contain"
        style={{
          minHeight: adjustedMinViewportHeight
            ? `min(100%, ${adjustedMinViewportHeight}px)`
            : undefined,
          maxHeight: `${maxViewportHeight}px`
        }}
      >
        <table className="w-full border-collapse caption-bottom text-sm">
          <thead className="sticky top-0 z-10 bg-background-surface">
            <tr className="border-b border-border-subtle bg-background-surface">
              <th
                scope="col"
                className={cn(
                  pad,
                  'py-3 text-start font-normal text-text-secondary align-middle bg-background-surface'
                )}
                style={{ height: TABLE_HEADER_HEIGHT }}
              >
                {t('sales.paymentDialog.treatments.treatment')}
              </th>
              <th
                scope="col"
                className={cn(
                  pad,
                  'py-3 font-normal text-text-secondary tabular-nums bg-background-surface',
                  qtyCol
                )}
                style={{ height: TABLE_HEADER_HEIGHT }}
              >
                {t('sales.paymentDialog.treatments.quantity')}
              </th>
              <th
                scope="col"
                className={cn(
                  pad,
                  'py-3 font-normal text-text-secondary bg-background-surface',
                  priceCol
                )}
                style={{ height: TABLE_HEADER_HEIGHT }}
              >
                {t('sales.paymentDialog.treatments.price')}
              </th>
            </tr>
          </thead>
          <tbody>
            {props.treatments.map((treatment) => (
              <tr
                key={treatment.id}
                className="relative z-0 border-b border-border-subtle last:border-b-0 bg-background-base hover:bg-background-surface/50 transition-colors"
                style={{ height: `${TREATMENT_ROW_HEIGHT}px` }}
              >
                <td
                  className={cn(pad, 'align-middle min-w-0 max-w-0 text-start')}
                >
                  {/*
                    Inner flex stays dir=ltr so the SVG is not mirrored.
                    RTL: justify-end + [text][pill] → pill is rightmost = prefix when reading RTL (start of line).
                    LTR: justify-start + [text][pill] → pill after text as usual.
                  */}
                  <div
                    className={cn(
                      'flex min-w-0 items-center gap-3',
                      isRtl ? 'justify-end' : 'justify-start'
                    )}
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
                  className={cn(
                    pad,
                    'text-sm font-medium text-text-primary',
                    qtyCol
                  )}
                >
                  <span dir="ltr" className="tabular-nums">
                    {treatment.quantity}
                  </span>
                </td>
                <td
                  className={cn(
                    pad,
                    'text-sm font-medium text-text-primary',
                    priceCol
                  )}
                >
                  <span dir="ltr">
                    {formatCurrency(parseNumeric(treatment.effectivePrice))}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="sticky bottom-0 z-10 bg-background-surface">
            <tr className="border-t border-border-subtle bg-background-surface">
              <td
                className={cn(
                  pad,
                  'py-3 font-medium text-text-primary align-middle bg-background-surface'
                )}
                style={{ height: TABLE_FOOTER_HEIGHT }}
              >
                {t('sales.paymentDialog.treatments.total')}
              </td>
              <td
                className={cn(
                  pad,
                  'py-3 font-medium text-text-primary tabular-nums bg-background-surface',
                  qtyCol
                )}
                style={{ height: TABLE_FOOTER_HEIGHT }}
              >
                <span dir="ltr">{totalQuantity}</span>
              </td>
              <td
                className={cn(
                  pad,
                  'py-3 font-medium text-text-primary bg-background-surface',
                  priceCol
                )}
                style={{ height: TABLE_FOOTER_HEIGHT }}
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
