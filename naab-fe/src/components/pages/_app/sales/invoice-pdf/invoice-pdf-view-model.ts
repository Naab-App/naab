import type { InvoiceData } from '@/@types/pages/_app/sales/invoice-pdf/invoice-pdf';
import { getDirection, resolveLocale } from '@/integrations/i18n/config';
import type { Style } from '@react-pdf/types';
import { createInvoicePdfStyles } from '@/components/pages/_app/sales/invoice-pdf/invoice-pdf-styles';
import { formatDateLongDayFirst } from '@/utils/common/date-format';

const FALLBACK_VALUE = '-';

type InvoicePdfStyles = ReturnType<typeof createInvoicePdfStyles>;

interface InvoiceSummaryRow {
  key: string;
  label: string;
  amount: number;
  rowStyle: Style;
  labelStyle: Style;
  valueStyle: Style;
}

interface InvoicePdfCurrencyProps {
  language: string;
  isRtl: boolean;
  rtlClusterJustify: 'start';
  textDirection: Style;
}

export interface InvoicePdfViewModel {
  styles: InvoicePdfStyles;
  textDirection: Style;
  currencyProps: InvoicePdfCurrencyProps;
  summaryRows: InvoiceSummaryRow[];
  clinicName: string;
  formatIssueDate: (date: Date) => string;
}

function formatIssueDate(language: string, date: Date): string {
  return formatDateLongDayFirst(resolveLocale(language), date);
}

function buildInvoicePdfSummaryRows(
  data: InvoiceData,
  styles: InvoicePdfStyles,
  paidAmount: number
): InvoiceSummaryRow[] {
  const standardRow = {
    rowStyle: styles.summaryRow,
    labelStyle: styles.summaryLabel,
    valueStyle: styles.summaryValue
  };
  const rows: InvoiceSummaryRow[] = [
    {
      key: 'subtotal',
      label: data.labels.subtotal,
      amount: data.subtotal,
      ...standardRow
    }
  ];

  if (data.tax > 0) {
    rows.push({
      key: 'tax',
      label: data.labels.tax,
      amount: data.tax,
      ...standardRow
    });
  }

  rows.push(
    {
      key: 'paid',
      label: data.labels.paid,
      amount: paidAmount,
      ...standardRow
    },
    {
      key: 'total',
      label: data.labels.total,
      amount: data.total,
      rowStyle: styles.totalRow,
      labelStyle: styles.totalLabel,
      valueStyle: styles.totalValue
    }
  );

  return rows;
}

export function buildInvoicePdfViewModel(data: InvoiceData): InvoicePdfViewModel {
  const paidAmount = data.paidAmount ?? 0;
  const clinicName = data.clinicName.trim() || FALLBACK_VALUE;
  const isRtl = getDirection(resolveLocale(data.language)) === 'rtl';
  const styles = createInvoicePdfStyles(isRtl);
  const textDirection = styles.textDirection;

  return {
    styles,
    textDirection,
    currencyProps: {
      language: data.language,
      isRtl,
      rtlClusterJustify: 'start',
      textDirection
    },
    summaryRows: buildInvoicePdfSummaryRows(data, styles, paidAmount),
    clinicName,
    formatIssueDate: (date) => formatIssueDate(data.language, date)
  };
}

export { FALLBACK_VALUE };
