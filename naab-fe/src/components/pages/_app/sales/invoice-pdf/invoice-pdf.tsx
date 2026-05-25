import type { InvoiceData } from '@/@types/pages/_app/sales/invoice-pdf/invoice-pdf';
import { getDirection, resolveLocale } from '@/integrations/i18n/config';
import { Document, Image, Page, View } from '@react-pdf/renderer';
import { PdfTruncateText as Text } from '@/components/common/pdf-truncate-text';
import { InvoiceCurrencyText } from '@/components/pages/_app/sales/invoice-pdf/invoice-currency-text';
import { createInvoicePdfStyles } from '@/components/pages/_app/sales/invoice-pdf/invoice-pdf-styles';
import { formatDateLongDayFirst } from '@/utils/common/date-format';

export type { InvoiceData } from '@/@types/pages/_app/sales/invoice-pdf/invoice-pdf';

const FALLBACK_VALUE = '-';
function formatInvoiceDate(language: string, date: Date): string {
  return formatDateLongDayFirst(resolveLocale(language), date);
}

interface InvoicePDFProps {
  data: InvoiceData;
}

export function InvoicePDF(props: InvoicePDFProps) {
  const { data } = props;
  const paidAmount = data.paidAmount ?? 0;
  const clinicName = data.clinicName.trim() || FALLBACK_VALUE;
  const resolvedLocale = resolveLocale(data.language);
  const isRtl = getDirection(resolvedLocale) === 'rtl';
  const styles = createInvoicePdfStyles(isRtl);
  const td = styles.textDirection;
  const currencyProps = {
    language: data.language,
    isRtl,
    rtlClusterJustify: 'start' as const,
    textDirection: td
  };
  const summaryRows = [
    {
      key: 'subtotal',
      label: data.labels.subtotal,
      amount: data.subtotal,
      rowStyle: styles.summaryRow,
      labelStyle: styles.summaryLabel,
      valueStyle: styles.summaryValue
    },
    ...(data.tax > 0
      ? [
          {
            key: 'tax',
            label: data.labels.tax,
            amount: data.tax,
            rowStyle: styles.summaryRow,
            labelStyle: styles.summaryLabel,
            valueStyle: styles.summaryValue
          }
        ]
      : []),
    {
      key: 'paid',
      label: data.labels.paid,
      amount: paidAmount,
      rowStyle: styles.summaryRow,
      labelStyle: styles.summaryLabel,
      valueStyle: styles.summaryValue
    },
    {
      key: 'total',
      label: data.labels.total,
      amount: data.total,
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
              {data.labels.invoiceNumber}
            </Text>
            <Text style={[styles.headerValue, td]}>
              {data.invoice.invoiceNumber}
            </Text>
          </View>
          <View style={styles.headerCenter}>
            {data.clinicLogo ? (
              <Image src={data.clinicLogo} style={styles.logoImage} />
            ) : null}
            <Text style={[styles.clinicName, td]}>{clinicName}</Text>
          </View>
          <View style={styles.headerEnd}>
            <Text style={[styles.headerLabel, td]}>
              {data.labels.issueDate}
            </Text>
            <Text style={[styles.headerValue, td]}>
              {formatInvoiceDate(data.language, data.invoiceDate)}
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoSection}>
          <View style={styles.infoColumn}>
            <Text style={[styles.infoLabel, td]}>{data.labels.billTo}</Text>
            <Text style={[styles.infoTextBold, td]}>
              {data.billToName || FALLBACK_VALUE}
            </Text>
            {data.isBillingToFamilyHead ? (
              <Text style={[styles.infoBadge, td]}>
                {data.labels.familyHeadBadge}
              </Text>
            ) : null}
            {data.billToPhone ? (
              <Text style={[styles.infoText, td]}>{data.billToPhone}</Text>
            ) : null}
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={[styles.infoLabel, td]}>
              {data.labels.treatmentInformation}
            </Text>
            <Text style={[styles.infoText, td]}>
              {data.treatmentCountLabel}
            </Text>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={[styles.infoLabel, td]}>{data.labels.status}</Text>
            <Text style={[styles.infoText, td]}>{data.statusLabel}</Text>
          </View>
        </View>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <View style={styles.tableHeaderCol1}>
              <Text
                style={[
                  styles.tableHeaderText,
                  styles.tableHeaderLabelCol1,
                  td
                ]}
              >
                {data.labels.treatment}
              </Text>
            </View>
            <View style={styles.tableHeaderCol2}>
              <Text
                style={[
                  styles.tableHeaderText,
                  styles.tableHeaderLabelCol2,
                  td
                ]}
              >
                {data.labels.price}
              </Text>
            </View>
          </View>
          {data.treatments.length === 0 ? (
            <View style={styles.tableEmptyRow}>
              <Text style={[styles.tableEmptyMessage, td]}>
                {data.labels.noTreatmentsOnPlan}
              </Text>
            </View>
          ) : (
            data.treatments.map((treatment, index) => (
              <View
                key={treatment.id}
                style={
                  index < data.treatments.length - 1
                    ? [styles.tableRow, styles.tableRowBorder]
                    : styles.tableRow
                }
              >
                <View style={styles.tableCol1}>
                  <Text style={[styles.itemName, td]}>
                    {treatment.treatmentName}
                  </Text>
                  {treatment.placementLabel ? (
                    <Text style={[styles.itemPlacement, td]}>
                      {treatment.placementLabel}
                    </Text>
                  ) : null}
                </View>
                <InvoiceCurrencyText
                  amount={treatment.effectivePrice}
                  {...currencyProps}
                  style={[styles.tableText, styles.tableCol2]}
                />
              </View>
            ))
          )}
        </View>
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
