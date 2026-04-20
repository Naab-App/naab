import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View
} from '@react-pdf/renderer';
import { InvoiceCurrencyText } from '@/components/pages/_app/sales/invoice-pdf/invoice-pdf';
import { formatDateTimeSpaceSeparatedDayFirst } from '@/utils/common/date-format';

const MAX_CLINIC_NAME_LENGTH = 30;
const CLINIC_LOGO_SIZE = 56;
const FALLBACK_VALUE = '-';

let arePaymentFontsRegistered = false;

export interface PaymentPDFLabels {
  patient: string;
  paymentInformation: string;
  invoiceNumber: string;
  receiptNumber: string;
  paymentDate: string;
  status: string;
  summary: string;
  amountApplied: string;
  remainingBalanceAfterPayment: string;
  notes: string;
}

export interface PaymentPDFData {
  language: string;
  direction: 'ltr' | 'rtl';
  labels: PaymentPDFLabels;
  clinicName: string;
  clinicLogo?: string | null;
  patientName: string;
  invoiceNumber: string;
  receiptNumber: string;
  paymentDate: Date;
  invoiceStatusLabel: string;
  amountApplied: number;
  remainingBalance: number;
  notes?: string | null;
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength).trimEnd()}...`;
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
      color: '#111111',
      direction
    },
    textDirection: {
      direction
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
    headerLabel: {
      fontSize: 9,
      color: '#666666',
      textAlign: textStart
    },
    headerValue: {
      fontSize: 11,
      fontWeight: 500,
      color: '#111111',
      textAlign: textStart,
      marginTop: 2
    },
    divider: {
      height: 3,
      backgroundColor: '#111111',
      marginBottom: 24
    },
    infoSection: {
      flexDirection: rowDirection,
      justifyContent: 'space-between',
      alignItems: 'stretch',
      marginBottom: 24
    },
    infoColumn: {
      flex: 1,
      minWidth: 0,
      justifyContent: 'flex-start',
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
    textStrongInline: {
      fontSize: 10,
      fontWeight: 500,
      color: '#111111',
      marginBottom: 0
    },
    infoInvoiceNumberRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      width: '100%'
    },
    invoiceNumberValue: {
      direction: 'ltr',
      flexShrink: 0
    },
    summarySection: {
      width: '100%',
      alignItems: 'center',
      marginBottom: 24
    },
    summaryTable: {
      width: 360,
      borderTopWidth: 1,
      borderTopColor: '#000000',
      flexGrow: 0
    },
    summaryHeader: {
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
    summaryTitle: {
      fontSize: 10,
      fontWeight: 700,
      lineHeight: 1.15,
      color: '#000000',
      textAlign: 'center',
      width: '100%'
    },
    summaryRow: {
      flexDirection: rowDirection,
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'nowrap',
      width: '100%',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: '#cccccc'
    },
    summaryRowLast: {
      borderBottomWidth: 0
    },
    summaryLabel: {
      fontSize: 10,
      color: '#000000',
      textAlign: textStart,
      maxWidth: '58%',
      ...(isRtl ? { marginLeft: 16 } : { marginRight: 16 }),
      flexShrink: 1
    },
    summaryValue: {
      fontSize: 10,
      color: '#000000',
      textAlign: textEnd,
      flexShrink: 0,
      minWidth: 72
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

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerStart}>
            <Text style={styles.headerLabel}>
              {props.data.labels.receiptNumber}
            </Text>
            <Text style={styles.headerValue}>
              {props.data.receiptNumber || FALLBACK_VALUE}
            </Text>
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
              {formatDateTimeSpaceSeparatedDayFirst(
                props.data.language,
                props.data.paymentDate
              )}
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoSection}>
          <View style={[styles.infoColumn, styles.infoColumnFirst]}>
            <Text style={styles.sectionLabel}>{props.data.labels.patient}</Text>
            <Text style={styles.textStrong}>
              {props.data.patientName || FALLBACK_VALUE}
            </Text>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.sectionLabel}>
              {props.data.labels.paymentInformation}
            </Text>
            <View style={[styles.infoInvoiceNumberRow, styles.textDirection]}>
              <Text style={styles.textStrongInline}>
                {props.data.labels.invoiceNumber}
                {': '}
              </Text>
              <Text
                style={[styles.textStrongInline, styles.invoiceNumberValue]}
              >
                {props.data.invoiceNumber || FALLBACK_VALUE}
              </Text>
            </View>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.sectionLabel}>{props.data.labels.status}</Text>
            <Text style={styles.textStrong}>
              {props.data.invoiceStatusLabel || FALLBACK_VALUE}
            </Text>
          </View>
        </View>
        <View style={styles.summarySection}>
          <View style={styles.summaryTable}>
            <View style={styles.summaryHeader}>
              <Text style={styles.summaryTitle}>
                {props.data.labels.summary}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {props.data.labels.amountApplied}
              </Text>
              <InvoiceCurrencyText
                amount={props.data.amountApplied}
                language={props.data.language}
                isRtl={isRtl}
                rtlClusterJustify="start"
                style={styles.summaryValue}
                textDirection={styles.textDirection}
              />
            </View>
            <View style={[styles.summaryRow, styles.summaryRowLast]}>
              <Text style={styles.summaryLabel}>
                {props.data.labels.remainingBalanceAfterPayment}
              </Text>
              <InvoiceCurrencyText
                amount={props.data.remainingBalance}
                language={props.data.language}
                isRtl={isRtl}
                rtlClusterJustify="start"
                style={styles.summaryValue}
                textDirection={styles.textDirection}
              />
            </View>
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
