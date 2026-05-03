import type { PaymentPDFData } from '@/@types/pages/_app/sales/payment-pdf/payment-pdf';
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View
} from '@react-pdf/renderer';
import { InvoiceCurrencyText } from '@/components/pages/_app/sales/invoice-pdf/invoice-currency-text';
import { formatDateTimeSpaceSeparatedDayFirst } from '@/utils/common/date-format';
import { registerTajawalFonts, truncatePdfText } from '@/utils/common/pdf';

export type {
  PaymentPDFData,
  PaymentPDFLabels
} from '@/@types/pages/_app/sales/payment-pdf/payment-pdf';
export { registerTajawalFonts as registerPaymentFonts };

const MAX_CLINIC_NAME_LENGTH = 30;
const CLINIC_LOGO_SIZE = 56;
const FALLBACK_VALUE = '-';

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
      marginTop: 32,
      width: '100%',
      alignItems: isRtl ? 'flex-start' : 'flex-end'
    },
    summaryTable: {
      width: 280,
      borderTopWidth: 1,
      borderTopColor: '#000000',
      paddingTop: 14,
      flexGrow: 0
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
      textAlign: textStart,
      maxWidth: '58%',
      ...(isRtl ? { marginLeft: 16 } : { marginRight: 16 }),
      flexShrink: 1
    },
    totalValue: {
      fontSize: 14,
      fontWeight: 700,
      color: '#000000',
      textAlign: textEnd,
      flexShrink: 0,
      minWidth: 72
    },
    notesSection: {
      marginBottom: 24,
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

export function PaymentPDF(props: PaymentPDFProps) {
  const { data } = props;
  const isRtl = data.direction === 'rtl';
  const styles = createStyles(data.direction);
  const clinicName = truncatePdfText(data.clinicName, MAX_CLINIC_NAME_LENGTH);
  const currencyProps = {
    language: data.language,
    isRtl,
    rtlClusterJustify: 'start' as const,
    textDirection: styles.textDirection
  };
  const summaryRows = [
    {
      key: 'amount-applied',
      label: data.labels.amountApplied,
      amount: data.amountApplied,
      rowStyle: styles.summaryRow,
      labelStyle: styles.summaryLabel,
      valueStyle: styles.summaryValue
    },
    {
      key: 'remaining-balance',
      label: data.labels.remainingBalanceAfterPayment,
      amount: data.remainingBalance,
      rowStyle: styles.totalRow,
      labelStyle: styles.totalLabel,
      valueStyle: styles.totalValue
    }
  ];

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerStart}>
            <Text style={styles.headerLabel}>{data.labels.receiptNumber}</Text>
            <Text style={styles.headerValue}>
              {data.receiptNumber || FALLBACK_VALUE}
            </Text>
          </View>
          <View style={styles.headerCenter}>
            {data.clinicLogo ? (
              <Image src={data.clinicLogo} style={styles.logoImage} />
            ) : null}
            <Text style={styles.clinicName}>{clinicName}</Text>
          </View>
          <View style={styles.headerEnd}>
            <Text style={styles.headerLabel}>{data.labels.paymentDate}</Text>
            <Text style={styles.headerValue}>
              {formatDateTimeSpaceSeparatedDayFirst(
                data.language,
                data.paymentDate
              )}
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoSection}>
          <View style={[styles.infoColumn, styles.infoColumnFirst]}>
            <Text style={styles.sectionLabel}>{data.labels.patient}</Text>
            <Text style={styles.textStrong}>
              {data.patientName || FALLBACK_VALUE}
            </Text>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.sectionLabel}>
              {data.labels.paymentInformation}
            </Text>
            <View style={[styles.infoInvoiceNumberRow, styles.textDirection]}>
              <Text style={styles.textStrongInline}>
                {data.labels.invoiceNumber}
                {': '}
              </Text>
              <Text
                style={[styles.textStrongInline, styles.invoiceNumberValue]}
              >
                {data.invoiceNumber || FALLBACK_VALUE}
              </Text>
            </View>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.sectionLabel}>{data.labels.status}</Text>
            <Text style={styles.textStrong}>
              {data.invoiceStatusLabel || FALLBACK_VALUE}
            </Text>
          </View>
        </View>
        {data.notes ? (
          <View style={styles.notesSection}>
            <Text style={styles.sectionLabel}>{data.labels.notes}</Text>
            <Text style={styles.notesText}>{data.notes}</Text>
          </View>
        ) : null}
        <View style={styles.summarySection}>
          <View style={styles.summaryTable}>
            {summaryRows.map(
              ({ key, label, amount, rowStyle, labelStyle, valueStyle }) => (
                <View key={key} style={rowStyle}>
                  <Text style={[labelStyle, styles.textDirection]}>
                    {label}
                  </Text>
                  <InvoiceCurrencyText
                    amount={amount}
                    {...currencyProps}
                    style={valueStyle}
                  />
                </View>
              )
            )}
          </View>
        </View>
      </Page>
    </Document>
  );
}
