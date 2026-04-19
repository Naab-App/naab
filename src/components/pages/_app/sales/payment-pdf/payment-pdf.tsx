import { StyleSheet } from '@react-pdf/renderer';

const MAX_CLINIC_NAME_LENGTH = 30;
const CLINIC_LOGO_SIZE = 56;
const FALLBACK_VALUE = '-';

const arePaymentFontsRegistered = false;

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

interface PaymentPDFProps {
  data: PaymentPDFData;
}
