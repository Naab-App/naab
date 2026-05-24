import type { PaymentPDFData } from '@/@types/pages/_app/sales/payment-pdf/payment-pdf';
import { Document, Image, Page, View } from '@react-pdf/renderer';
import { PdfTruncateText as Text } from '@/components/common/pdf-truncate-text';
import { InvoiceCurrencyText } from '@/components/pages/_app/sales/invoice-pdf/invoice-currency-text';
import { createPaymentPdfStyles } from '@/components/pages/_app/sales/payment-pdf/payment-pdf-styles';
import { resolveLocale } from '@/integrations/i18n/config';
import { formatDateTimeSpaceSeparatedDayFirst } from '@/utils/common/date-format';

export type { PaymentPDFData } from '@/@types/pages/_app/sales/payment-pdf/payment-pdf';

const FALLBACK_VALUE = '-';

function formatPaymentDate(language: string, date: Date): string {
  return formatDateTimeSpaceSeparatedDayFirst(resolveLocale(language), date);
}

interface PaymentPDFProps {
  data: PaymentPDFData;
}

export function PaymentPDF(props: PaymentPDFProps) {
  const isRtl = props.data.direction === 'rtl';
  const clinicName = props.data.clinicName.trim() || FALLBACK_VALUE;
  const styles = createPaymentPdfStyles(isRtl);
  const td = styles.textDirection;
  const currencyProps = {
    language: props.data.language,
    isRtl,
    rtlClusterJustify: 'start' as const,
    textDirection: td
  };
  const summaryRows = [
    {
      key: 'amount-applied',
      label: props.data.labels.amountApplied,
      amount: props.data.amountApplied,
      rowStyle: styles.summaryRow,
      labelStyle: styles.summaryLabel,
      valueStyle: styles.summaryValue
    },
    {
      key: 'remaining-balance',
      label: props.data.labels.remainingBalanceAfterPayment,
      amount: props.data.remainingBalance,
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
            <Text style={[styles.headerLabel, td]}>
              {props.data.labels.receiptNumber}
            </Text>
            <Text style={[styles.headerValue, td]}>
              {props.data.receiptNumber || FALLBACK_VALUE}
            </Text>
          </View>
          <View style={styles.headerCenter}>
            {props.data.clinicLogo ? (
              <Image src={props.data.clinicLogo} style={styles.logoImage} />
            ) : null}
            <Text style={[styles.clinicName, td]}>{clinicName}</Text>
          </View>
          <View style={styles.headerEnd}>
            <Text style={[styles.headerLabel, td]}>
              {props.data.labels.paymentDate}
            </Text>
            <Text style={[styles.headerValue, td]}>
              {formatPaymentDate(props.data.language, props.data.paymentDate)}
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoSection}>
          <View style={styles.infoColumn}>
            <Text style={[styles.sectionLabel, td]}>
              {props.data.labels.patient}
            </Text>
            <Text style={[styles.textStrong, td]}>
              {props.data.patientName || FALLBACK_VALUE}
            </Text>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={[styles.sectionLabel, td]}>
              {props.data.labels.paymentInformation}
            </Text>
            <View style={[styles.infoInvoiceNumberRow, td]}>
              <Text
                style={[styles.textStrongInline, styles.invoiceNumberText, td]}
              >
                {props.data.labels.invoiceNumber}
                {': '}
                <Text style={styles.invoiceNumberValue}>
                  {props.data.invoiceNumber || FALLBACK_VALUE}
                </Text>
              </Text>
            </View>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={[styles.sectionLabel, td]}>
              {props.data.labels.paymentMethod}
            </Text>
            <Text style={[styles.textStrong, td]}>
              {props.data.paymentMethodLabel || FALLBACK_VALUE}
            </Text>
          </View>
        </View>
        {props.data.notes ? (
          <View style={styles.notesSection}>
            <Text style={[styles.sectionLabel, td]}>
              {props.data.labels.notes}
            </Text>
            <Text style={[styles.notesText, td]}>{props.data.notes}</Text>
          </View>
        ) : null}
        <View style={styles.summarySection}>
          <View style={styles.summaryTable}>
            {summaryRows.map(
              ({ key, label, amount, rowStyle, labelStyle, valueStyle }) => (
                <View key={key} style={rowStyle}>
                  <Text style={[labelStyle, td]}>{label}</Text>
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
