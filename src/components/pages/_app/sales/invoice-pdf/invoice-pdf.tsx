import type { InvoiceListItem } from '@/api/invoices/types';
import { resolveLocale } from '@/integrations/i18n/config';
import { StyleSheet, Text, View } from '@react-pdf/renderer';
import type { Style } from '@react-pdf/types';
import {
  applyOptimisticCurrencyConversion,
  getCurrencyCode,
  getCurrencyLocale
} from '@/utils/common/currency';
import { formatDateLongDayFirst } from '@/utils/common/date-format';

const FALLBACK_VALUE = '-';

const CURRENCY_LABELS: Record<string, Record<string, string>> = {
  ILS: { ar: 'شيكل', en: 'ILS' },
  USD: { ar: 'دولار', en: 'USD' }
};

function getCurrencyLabel(language: string): string {
  const code = getCurrencyCode();
  const labels = CURRENCY_LABELS[code];
  const base = resolveLocale(language);

  return labels?.[base] ?? code;
}

function formatCurrencyAmount(amount: number): string {
  return applyOptimisticCurrencyConversion(amount).toLocaleString(
    getCurrencyLocale(),
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }
  );
}

function stripLayoutClutterFromTextStyle(
  style: Style | undefined
): Style | undefined {
  if (!style || typeof style !== 'object') {
    return style;
  }
  const next = { ...style } as Record<string, unknown>;
  delete next.textAlign;
  delete next.width;
  delete next.minWidth;
  delete next.flexShrink;
  delete next.flexGrow;

  return next as Style;
}

function stripTextAlignOnly(style: Style | undefined): Style | undefined {
  if (!style || typeof style !== 'object') {
    return style;
  }
  const next = { ...style } as Record<string, unknown>;
  delete next.textAlign;

  return next as Style;
}

function mapBaseStyles(
  styles: Style[],
  mapper: (s: Style) => Style | undefined
): Style[] {
  return styles
    .map((s) => mapper(s))
    .filter((s): s is Style => s !== undefined && typeof s === 'object');
}

export function InvoiceCurrencyText(props: {
  amount: number;
  language: string;
  isRtl: boolean;
  style?: Style | Style[];
  textDirection: Style;
  rtlClusterJustify?: 'start' | 'end';
}) {
  const formatted = formatCurrencyAmount(props.amount);
  const label = getCurrencyLabel(props.language);
  const baseStyle =
    props.style === undefined
      ? []
      : Array.isArray(props.style)
        ? props.style
        : [props.style];
  const rootStyle =
    props.style === undefined
      ? props.textDirection
      : [...baseStyle, props.textDirection];
  const layoutOnlyStyle = mapBaseStyles(baseStyle, (s) =>
    stripTextAlignOnly(s)
  );
  const textTypography = mapBaseStyles(baseStyle, (s) =>
    stripLayoutClutterFromTextStyle(s)
  );
  const clusterJustify =
    props.rtlClusterJustify === 'start' ? 'flex-start' : 'flex-end';
  const amountRunStyle: Style = {
    direction: 'ltr',
    fontFamily: 'Tajawal'
  };
  const labelRunStyle: Style = {
    fontFamily: 'Tajawal'
  };

  if (!props.isRtl) {
    return <Text style={rootStyle}>{`${formatted} ${label}`}</Text>;
  }

  const innerRowStyle: Style = {
    flexDirection: 'row',
    direction: 'ltr',
    alignItems: 'baseline',
    justifyContent: clusterJustify,
    flexWrap: 'nowrap',
    flexShrink: 0,
    flexGrow: 0
  };

  const inner = (
    <View style={innerRowStyle}>
      <Text style={[...textTypography, labelRunStyle]}>{`${label} `}</Text>
      <Text style={[...textTypography, amountRunStyle]}>{formatted}</Text>
    </View>
  );

  if (props.rtlClusterJustify === 'end') {
    return (
      <View
        style={[{ width: '100%', alignSelf: 'stretch' }, ...layoutOnlyStyle]}
      >
        {inner}
      </View>
    );
  }

  return <View style={[...layoutOnlyStyle]}>{inner}</View>;
}

const MAX_CLINIC_NAME_LENGTH = 25;

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;

  return `${text.slice(0, maxLength).trimEnd()}...`;
}

const areInvoiceFontsRegistered = false;

export interface InvoiceTreatmentItem {
  id: string;
  treatmentName: string;
  toothNumber: number;
  effectivePrice: number;
}

export interface InvoicePDFLabels {
  issueDate: string;
  invoiceNumber: string;
  billTo: string;
  familyHeadBadge: string;
  treatmentInformation: string;
  status: string;
  treatment: string;
  price: string;
  noTreatmentsOnPlan: string;
  subtotal: string;
  tax: string;
  paid: string;
  total: string;
}

export interface InvoiceData {
  language: string;
  labels: InvoicePDFLabels;
  invoice: InvoiceListItem;
  treatments: InvoiceTreatmentItem[];
  billToName: string;
  billToPhone?: string | null;
  isBillingToFamilyHead: boolean;
  clinicName: string;
  clinicLogo?: string | null;
  treatmentCountLabel: string;
  subtotal: number;
  tax: number;
  total: number;
  invoiceDate: Date;
  dueDate?: Date;
  isPaid?: boolean;
  isPartiallyPaid?: boolean;
  paidAmount?: number;
  statusLabel: string;
  paymentMethod?: string;
  paidAt?: Date;
}

const CLINIC_LOGO_SIZE = 56;

function createStyles(isRtl: boolean) {
  const dir = isRtl ? 'rtl' : 'ltr';
  const startAlign = isRtl ? ('right' as const) : ('left' as const);
  const endAlign = isRtl ? ('left' as const) : ('right' as const);
  const flexStart = isRtl ? ('flex-end' as const) : ('flex-start' as const);
  const flexEnd = isRtl ? ('flex-start' as const) : ('flex-end' as const);
  const rowDirection = isRtl ? ('row-reverse' as const) : ('row' as const);

  return StyleSheet.create({
    page: {
      fontFamily: 'Tajawal',
      fontSize: 10,
      padding: 40,
      backgroundColor: '#ffffff',
      color: '#000000',
      direction: dir
    },
    textDirection: {
      direction: dir
    },
    header: {
      flexDirection: rowDirection,
      alignItems: 'center',
      marginBottom: 16
    },
    headerStart: {
      flex: 1,
      alignItems: flexStart
    },
    headerCenter: {
      alignItems: 'center',
      paddingHorizontal: 16,
      maxWidth: 200,
      overflow: 'hidden'
    },
    headerEnd: {
      flex: 1,
      alignItems: flexEnd
    },
    clinicName: {
      fontSize: 16,
      fontWeight: 700,
      color: '#000000',
      textAlign: 'center'
    },
    logoImage: {
      width: CLINIC_LOGO_SIZE,
      height: CLINIC_LOGO_SIZE,
      objectFit: 'cover',
      marginBottom: 4
    },
    headerLabel: {
      fontSize: 9,
      color: '#666666',
      textAlign: startAlign
    },
    headerValue: {
      fontSize: 11,
      color: '#000000',
      marginTop: 2,
      textAlign: startAlign
    },
    divider: {
      height: 3,
      backgroundColor: '#000000',
      marginBottom: 24
    },
    infoSection: {
      flexDirection: rowDirection,
      justifyContent: 'space-between',
      marginBottom: 24
    },
    infoColumn: {
      width: '32%',
      ...(isRtl ? { paddingRight: 16 } : { paddingLeft: 16 })
    },
    infoColumnBorder: {
      ...(isRtl
        ? { borderRightWidth: 1, borderRightColor: '#cccccc', paddingRight: 16 }
        : { borderLeftWidth: 1, borderLeftColor: '#cccccc', paddingLeft: 16 })
    },
    infoLabel: {
      fontSize: 10,
      fontWeight: 700,
      color: '#000000',
      marginBottom: 8,
      textAlign: startAlign
    },
    infoText: {
      fontSize: 9,
      color: '#333333',
      marginBottom: 2,
      textAlign: startAlign
    },
    infoTextBold: {
      fontSize: 10,
      fontWeight: 500,
      color: '#000000',
      marginBottom: 2,
      textAlign: startAlign
    },
    infoBadge: {
      alignSelf: flexStart,
      fontSize: 8,
      fontWeight: 700,
      color: '#000000',
      borderWidth: 1,
      borderColor: '#000000',
      borderRadius: 999,
      paddingVertical: 2,
      paddingHorizontal: 6,
      marginBottom: 4
    },
    table: {
      marginBottom: 24,
      borderTopWidth: 1,
      borderTopColor: '#000000',
      flexGrow: 0
    },
    tableHeader: {
      flexDirection: rowDirection,
      alignItems: 'flex-start',
      alignSelf: 'stretch',
      flexGrow: 0,
      borderBottomWidth: 1,
      borderBottomColor: '#000000',
      paddingTop: 7,
      paddingBottom: 12,
      marginBottom: 2
    },
    tableHeaderCol1: {
      width: '70%',
      flexGrow: 0,
      flexShrink: 0,
      alignSelf: 'flex-start'
    },
    tableHeaderCol2: {
      width: '30%',
      flexGrow: 0,
      flexShrink: 0,
      alignSelf: 'flex-start'
    },
    tableHeaderLabelCol1: {
      width: '100%',
      textAlign: startAlign
    },
    tableHeaderLabelCol2: {
      width: '100%',
      textAlign: endAlign
    },
    tableHeaderText: {
      fontSize: 10,
      fontWeight: 700,
      lineHeight: 1.15,
      color: '#000000'
    },
    tableEmptyRow: {
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: '#cccccc',
      width: '100%'
    },
    tableEmptyMessage: {
      fontSize: 10,
      color: '#666666',
      textAlign: 'center',
      width: '100%'
    },
    tableRow: {
      flexDirection: rowDirection,
      paddingVertical: 8
    },
    tableRowBorder: {
      borderBottomWidth: 1,
      borderBottomColor: '#cccccc'
    },
    tableCol1: {
      width: '70%',
      textAlign: startAlign
    },
    tableCol2: {
      width: '30%',
      textAlign: endAlign
    },
    itemName: {
      fontSize: 10,
      color: '#000000',
      textAlign: startAlign
    },
    tableText: {
      fontSize: 10,
      color: '#000000'
    },
    summarySection: {
      marginTop: 32,
      width: '100%',
      alignItems: 'flex-end'
    },
    summaryTable: {
      width: 280,
      borderTopWidth: 1,
      borderTopColor: '#000000',
      paddingTop: 14
    },
    summaryRow: {
      flexDirection: rowDirection,
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'nowrap',
      width: '100%',
      paddingBottom: 12
    },
    summaryLabel: {
      fontSize: 10,
      color: '#000000',
      textAlign: startAlign,
      maxWidth: '58%',
      ...(isRtl ? { marginLeft: 16 } : { marginRight: 16 }),
      flexShrink: 1
    },
    summaryValue: {
      fontSize: 10,
      color: '#000000',
      textAlign: endAlign,
      flexShrink: 0,
      minWidth: 72
    },
    totalRow: {
      flexDirection: rowDirection,
      justifyContent: 'space-between',
      alignItems: 'center',
      width: '100%',
      paddingTop: 12,
      borderTopWidth: 2,
      borderTopColor: '#000000'
    },
    totalLabel: {
      fontSize: 12,
      fontWeight: 700,
      color: '#000000',
      textAlign: startAlign,
      maxWidth: '58%',
      ...(isRtl ? { marginLeft: 16 } : { marginRight: 16 }),
      flexShrink: 1
    },
    totalValue: {
      fontSize: 14,
      fontWeight: 700,
      color: '#000000',
      textAlign: endAlign,
      flexShrink: 0,
      minWidth: 72
    }
  });
}

function formatInvoiceDate(language: string, date: Date): string {
  return formatDateLongDayFirst(resolveLocale(language), date);
}

interface InvoicePDFProps {
  data: InvoiceData;
}
