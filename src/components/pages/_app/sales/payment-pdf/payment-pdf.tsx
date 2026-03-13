import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View
} from '@react-pdf/renderer';
import { getCurrencyCode, getCurrencyLocale } from '@/utils/common/currency';
import { formatDateTime } from '@/utils/common/date-format';

const MAX_CLINIC_NAME_LENGTH = 30;
const CLINIC_LOGO_SIZE = 56;
const FALLBACK_VALUE = '-';

let arePaymentFontsRegistered = false;

export interface PaymentPDFLabels {
  documentType: string;
  title: string;
  patient: string;
  patientPhone: string;
  paymentInformation: string;
  invoiceNumber: string;
  receiptNumber: string;
  paymentDate: string;
  paymentMethod: string;
  status: string;
  summary: string;
  invoiceTotal: string;
  balanceBeforePayment: string;
  amountApplied: string;
  amountReceived: string;
  change: string;
  totalPaid: string;
  remainingBalance: string;
  notes: string;
}

export interface PaymentPDFData {
  language: string;
  direction: 'ltr' | 'rtl';
  labels: PaymentPDFLabels;
  clinicName: string;
  clinicLogo?: string | null;
  patientName: string;
  patientPhone?: string | null;
  invoiceNumber: string;
  receiptNumber: string;
  paymentDate: Date;
  paymentMethodLabel: string;
  invoiceStatusLabel: string;
  invoiceTotal: number;
  balanceBeforePayment: number;
  amountApplied: number;
  amountReceived?: number;
  changeAmount?: number;
  totalPaid: number;
  remainingBalance: number;
  notes?: string | null;
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength).trimEnd()}...`;
}

const CURRENCY_LABELS: Record<string, Record<string, string>> = {
  ILS: { ar: 'شيكل', en: 'ILS' },
  USD: { ar: 'دولار', en: 'USD' }
};

function getCurrencyLabel(language: string): string {
  const code = getCurrencyCode();
  const labels = CURRENCY_LABELS[code];

  return labels?.[language] ?? code;
}

function formatCurrency(amount: number, language: string, isRtl: boolean): string {
  const localizedAmount = amount.toLocaleString(getCurrencyLocale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const label = getCurrencyLabel(language);

  return isRtl ? `${label} ${localizedAmount}` : `${localizedAmount} ${label}`;
}

function createStyles(direction: 'ltr' | 'rtl') {
  const isRtl = direction === 'rtl';
  const rowDirection = isRtl ? 'row-reverse' : 'row';
  const textStart = isRtl ? 'right' : 'left';
  const textEnd = isRtl ? 'left' : 'right';
  const sectionBorder = isRtl
    ? {
        borderRightWidth: 1,
        borderRightColor: '#d4d4d8',
        paddingRight: 16
      }
    : {
        borderLeftWidth: 1,
        borderLeftColor: '#d4d4d8',
        paddingLeft: 16
      };

  return StyleSheet.create({
    page: {
      fontFamily: 'Tajawal',
      fontSize: 10,
      padding: 40,
      backgroundColor: '#ffffff',
      color: '#111111'
    },
    header: {
      flexDirection: rowDirection,
      alignItems: 'center',
      marginBottom: 16
    },
    headerStart: {
      flex: 1,
      alignItems: isRtl ? 'flex-end' : 'flex-start'
    },
    headerCenter: {
      alignItems: 'center',
      paddingHorizontal: 16,
      maxWidth: 220
    },
    headerEnd: {
      flex: 1,
      alignItems: isRtl ? 'flex-start' : 'flex-end'
    },
    clinicName: {
      fontSize: 15,
      fontWeight: 700,
      textAlign: 'center',
      color: '#111111'
    },
    logoImage: {
      width: CLINIC_LOGO_SIZE,
      height: CLINIC_LOGO_SIZE,
      objectFit: 'cover',
      marginBottom: 4
    },
    headerKicker: {
      fontSize: 9,
      color: '#666666',
      textAlign: textStart,
      marginBottom: 4
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: 700,
      color: '#111111',
      textAlign: textStart
    },
    headerLabel: {
      fontSize: 9,
      color: '#666666',
      textAlign: textEnd
    },
    headerValue: {
      fontSize: 11,
      fontWeight: 500,
      color: '#111111',
      textAlign: textEnd,
      marginTop: 2
    },
    metaBlock: {
      marginTop: 8
    },
    divider: {
      height: 3,
      backgroundColor: '#111111',
      marginBottom: 24
    },
    infoSection: {
      flexDirection: rowDirection,
      justifyContent: 'space-between',
      marginBottom: 24
    },
    infoColumn: {
      width: '32%',
      paddingLeft: isRtl ? 0 : 16,
      paddingRight: isRtl ? 16 : 0
    },
    infoColumnFirst: {
      paddingLeft: 0,
      paddingRight: 0
    },
    infoColumnBorder: sectionBorder,
    sectionLabel: {
      fontSize: 10,
      fontWeight: 700,
      color: '#111111',
      textAlign: textStart,
      marginBottom: 8
    },
    text: {
      fontSize: 9,
      color: '#333333',
      textAlign: textStart,
      marginBottom: 4
    },
    textStrong: {
      fontSize: 10,
      fontWeight: 500,
      color: '#111111',
      textAlign: textStart,
      marginBottom: 4
    },
    heroAmount: {
      fontSize: 16,
      fontWeight: 700,
      color: '#111111',
      textAlign: textEnd,
      marginBottom: 6
    },
    miniRow: {
      flexDirection: rowDirection,
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 4
    },
    miniLabel: {
      fontSize: 9,
      color: '#666666',
      textAlign: textStart
    },
    miniValue: {
      fontSize: 9,
      color: '#111111',
      textAlign: textEnd,
      maxWidth: 120
    },
    summarySection: {
      borderTopWidth: 1,
      borderTopColor: '#111111',
      paddingTop: 12
    },
    summaryTitle: {
      fontSize: 10,
      fontWeight: 700,
      color: '#111111',
      textAlign: textStart,
      marginBottom: 8
    },
    summaryRow: {
      flexDirection: rowDirection,
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 7,
      borderBottomWidth: 1,
      borderBottomColor: '#e4e4e7'
    },
    summaryRowLast: {
      borderBottomWidth: 0
    },
    summaryLabel: {
      fontSize: 10,
      color: '#111111',
      textAlign: textStart
    },
    summaryValue: {
      fontSize: 10,
      color: '#111111',
      textAlign: textEnd
    },
    notesSection: {
      marginTop: 20,
      borderTopWidth: 1,
      borderTopColor: '#d4d4d8',
      paddingTop: 12
    },
    notesText: {
      fontSize: 9,
      color: '#333333',
      lineHeight: 1.5,
      textAlign: textStart
    }
  });
}

export function registerPaymentFonts() {
  if (arePaymentFontsRegistered) {
    return;
  }

  Font.register({
    family: 'Tajawal',
    fonts: [
      {
        src: '/fonts/Tajawal-Regular.woff',
        fontWeight: 400
      },
      {
        src: '/fonts/Tajawal-Medium.woff',
        fontWeight: 500
      },
      {
        src: '/fonts/Tajawal-Bold.woff',
        fontWeight: 700
      }
    ]
  });

  arePaymentFontsRegistered = true;
}

interface PaymentPDFProps {
  data: PaymentPDFData;
}

export function PaymentPDF(props: PaymentPDFProps) {
  const isRtl = props.data.direction === 'rtl';
  const styles = createStyles(props.data.direction);
  const clinicName = truncateText(
    props.data.clinicName,
    MAX_CLINIC_NAME_LENGTH
  );
  const hasAmountReceived = typeof props.data.amountReceived === 'number';
  const hasChange =
    typeof props.data.changeAmount === 'number' && props.data.changeAmount > 0;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerStart}>
            <Text style={styles.headerKicker}>
              {props.data.labels.documentType}
            </Text>
            <Text style={styles.headerTitle}>{props.data.labels.title}</Text>
          </View>
          <View style={styles.headerCenter}>
            {props.data.clinicLogo ? (
              <Image src={props.data.clinicLogo} style={styles.logoImage} />
            ) : null}
            <Text style={styles.clinicName}>{clinicName}</Text>
          </View>
          <View style={styles.headerEnd}>
            <Text style={styles.headerLabel}>
              {props.data.labels.paymentDate}
            </Text>
            <Text style={styles.headerValue}>
              {formatDateTime(props.data.language, props.data.paymentDate)}
            </Text>
            <View style={styles.metaBlock}>
              <Text style={styles.headerLabel}>
                {props.data.labels.receiptNumber}
              </Text>
              <Text style={styles.headerValue}>
                {props.data.receiptNumber || FALLBACK_VALUE}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoSection}>
          <View style={[styles.infoColumn, styles.infoColumnFirst]}>
            <Text style={styles.sectionLabel}>{props.data.labels.patient}</Text>
            <Text style={styles.textStrong}>
              {props.data.patientName || FALLBACK_VALUE}
            </Text>
            {props.data.patientPhone ? (
              <View style={styles.miniRow}>
                <Text style={styles.miniLabel}>
                  {props.data.labels.patientPhone}
                </Text>
                <Text style={styles.miniValue}>{props.data.patientPhone}</Text>
              </View>
            ) : null}
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.sectionLabel}>
              {props.data.labels.paymentInformation}
            </Text>
            <View style={styles.miniRow}>
              <Text style={styles.miniLabel}>
                {props.data.labels.invoiceNumber}
              </Text>
              <Text style={styles.miniValue}>
                {props.data.invoiceNumber || FALLBACK_VALUE}
              </Text>
            </View>
            <View style={styles.miniRow}>
              <Text style={styles.miniLabel}>
                {props.data.labels.paymentMethod}
              </Text>
              <Text style={styles.miniValue}>
                {props.data.paymentMethodLabel || FALLBACK_VALUE}
              </Text>
            </View>
            <View style={styles.miniRow}>
              <Text style={styles.miniLabel}>{props.data.labels.status}</Text>
              <Text style={styles.miniValue}>
                {props.data.invoiceStatusLabel || FALLBACK_VALUE}
              </Text>
            </View>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.sectionLabel}>
              {props.data.labels.amountApplied}
            </Text>
            <Text style={styles.heroAmount}>
              {formatCurrency(props.data.amountApplied, props.data.language, isRtl)}
            </Text>
            <View style={styles.miniRow}>
              <Text style={styles.miniLabel}>
                {props.data.labels.remainingBalance}
              </Text>
              <Text style={styles.miniValue}>
                {formatCurrency(
                  props.data.remainingBalance,
                  props.data.language,
                  isRtl
                )}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.summarySection}>
          <Text style={styles.summaryTitle}>{props.data.labels.summary}</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              {props.data.labels.invoiceTotal}
            </Text>
            <Text style={styles.summaryValue}>
              {formatCurrency(props.data.invoiceTotal, props.data.language, isRtl)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              {props.data.labels.balanceBeforePayment}
            </Text>
            <Text style={styles.summaryValue}>
              {formatCurrency(
                props.data.balanceBeforePayment,
                props.data.language,
                isRtl
              )}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              {props.data.labels.amountApplied}
            </Text>
            <Text style={styles.summaryValue}>
              {formatCurrency(props.data.amountApplied, props.data.language, isRtl)}
            </Text>
          </View>
          {hasAmountReceived ? (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {props.data.labels.amountReceived}
              </Text>
              <Text style={styles.summaryValue}>
                {formatCurrency(
                  props.data.amountReceived ?? 0,
                  props.data.language,
                  isRtl
                )}
              </Text>
            </View>
          ) : null}
          {hasChange ? (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {props.data.labels.change}
              </Text>
              <Text style={styles.summaryValue}>
                {formatCurrency(
                  props.data.changeAmount ?? 0,
                  props.data.language,
                  isRtl
                )}
              </Text>
            </View>
          ) : null}
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              {props.data.labels.totalPaid}
            </Text>
            <Text style={styles.summaryValue}>
              {formatCurrency(props.data.totalPaid, props.data.language, isRtl)}
            </Text>
          </View>
          <View style={[styles.summaryRow, styles.summaryRowLast]}>
            <Text style={styles.summaryLabel}>
              {props.data.labels.remainingBalance}
            </Text>
            <Text style={styles.summaryValue}>
              {formatCurrency(props.data.remainingBalance, props.data.language, isRtl)}
            </Text>
          </View>
        </View>
        {props.data.notes ? (
          <View style={styles.notesSection}>
            <Text style={styles.sectionLabel}>{props.data.labels.notes}</Text>
            <Text style={styles.notesText}>{props.data.notes}</Text>
          </View>
        ) : null}
      </Page>
    </Document>
  );
}
