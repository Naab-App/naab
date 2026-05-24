import type { InvoiceData } from '@/@types/pages/_app/sales/invoice-pdf/invoice-pdf';
import { Document, Image, Page, View } from '@react-pdf/renderer';
import { PdfTruncateText as Text } from '@/components/common/pdf-truncate-text';
import { InvoiceCurrencyText } from '@/components/pages/_app/sales/invoice-pdf/invoice-currency-text';
import {
  buildInvoicePdfViewModel,
  FALLBACK_VALUE
} from '@/components/pages/_app/sales/invoice-pdf/invoice-pdf-view-model';

interface InvoicePDFProps {
  data: InvoiceData;
}

export function InvoicePDF(props: InvoicePDFProps) {
  const viewModel = buildInvoicePdfViewModel(props.data);

  return (
    <Document>
      <Page size="A4" style={viewModel.styles.page}>
        <View style={viewModel.styles.header}>
          <View style={viewModel.styles.headerStart}>
            <Text style={[viewModel.styles.headerLabel, viewModel.textDirection]}>
              {props.data.labels.invoiceNumber}
            </Text>
            <Text style={[viewModel.styles.headerValue, viewModel.textDirection]}>
              {props.data.invoice.invoiceNumber}
            </Text>
          </View>
          <View style={viewModel.styles.headerCenter}>
            {props.data.clinicLogo ? (
              <Image
                src={props.data.clinicLogo}
                style={viewModel.styles.logoImage}
              />
            ) : null}
            <Text style={[viewModel.styles.clinicName, viewModel.textDirection]}>
              {viewModel.clinicName}
            </Text>
          </View>
          <View style={viewModel.styles.headerEnd}>
            <Text style={[viewModel.styles.headerLabel, viewModel.textDirection]}>
              {props.data.labels.issueDate}
            </Text>
            <Text style={[viewModel.styles.headerValue, viewModel.textDirection]}>
              {viewModel.formatIssueDate(props.data.invoiceDate)}
            </Text>
          </View>
        </View>
        <View style={viewModel.styles.divider} />
        <View style={viewModel.styles.infoSection}>
          <View style={viewModel.styles.infoColumn}>
            <Text style={[viewModel.styles.infoLabel, viewModel.textDirection]}>
              {props.data.labels.billTo}
            </Text>
            <Text style={[viewModel.styles.infoTextBold, viewModel.textDirection]}>
              {props.data.billToName || FALLBACK_VALUE}
            </Text>
            {props.data.isBillingToFamilyHead ? (
              <Text style={[viewModel.styles.infoBadge, viewModel.textDirection]}>
                {props.data.labels.familyHeadBadge}
              </Text>
            ) : null}
            {props.data.billToPhone ? (
              <Text style={[viewModel.styles.infoText, viewModel.textDirection]}>
                {props.data.billToPhone}
              </Text>
            ) : null}
          </View>
          <View
            style={[viewModel.styles.infoColumn, viewModel.styles.infoColumnBorder]}
          >
            <Text style={[viewModel.styles.infoLabel, viewModel.textDirection]}>
              {props.data.labels.treatmentInformation}
            </Text>
            <Text style={[viewModel.styles.infoText, viewModel.textDirection]}>
              {props.data.treatmentCountLabel}
            </Text>
          </View>
          <View
            style={[viewModel.styles.infoColumn, viewModel.styles.infoColumnBorder]}
          >
            <Text style={[viewModel.styles.infoLabel, viewModel.textDirection]}>
              {props.data.labels.status}
            </Text>
            <Text style={[viewModel.styles.infoText, viewModel.textDirection]}>
              {props.data.statusLabel}
            </Text>
          </View>
        </View>
        <View style={viewModel.styles.table}>
          <View style={viewModel.styles.tableHeader}>
            <View style={viewModel.styles.tableHeaderCol1}>
              <Text
                style={[
                  viewModel.styles.tableHeaderText,
                  viewModel.styles.tableHeaderLabelCol1,
                  viewModel.textDirection
                ]}
              >
                {props.data.labels.treatment}
              </Text>
            </View>
            <View style={viewModel.styles.tableHeaderCol2}>
              <Text
                style={[
                  viewModel.styles.tableHeaderText,
                  viewModel.styles.tableHeaderLabelCol2,
                  viewModel.textDirection
                ]}
              >
                {props.data.labels.price}
              </Text>
            </View>
          </View>
          {props.data.treatments.length === 0 ? (
            <View style={viewModel.styles.tableEmptyRow}>
              <Text
                style={[viewModel.styles.tableEmptyMessage, viewModel.textDirection]}
              >
                {props.data.labels.noTreatmentsOnPlan}
              </Text>
            </View>
          ) : (
            props.data.treatments.map((treatment, index) => (
              <View
                key={treatment.id}
                style={
                  index < props.data.treatments.length - 1
                    ? [viewModel.styles.tableRow, viewModel.styles.tableRowBorder]
                    : viewModel.styles.tableRow
                }
              >
                <Text
                  style={[
                    viewModel.styles.itemName,
                    viewModel.styles.tableCol1,
                    viewModel.textDirection
                  ]}
                >
                  {treatment.treatmentName}
                </Text>
                <InvoiceCurrencyText
                  amount={treatment.effectivePrice}
                  {...viewModel.currencyProps}
                  style={[viewModel.styles.tableText, viewModel.styles.tableCol2]}
                />
              </View>
            ))
          )}
        </View>
        <View style={viewModel.styles.summarySection}>
          <View style={viewModel.styles.summaryTable}>
            {viewModel.summaryRows.map((row) => (
              <View key={row.key} style={row.rowStyle}>
                <Text style={[row.labelStyle, viewModel.textDirection]}>
                  {row.label}
                </Text>
                <InvoiceCurrencyText
                  amount={row.amount}
                  {...viewModel.currencyProps}
                  style={row.valueStyle}
                />
              </View>
            ))}
          </View>
        </View>
      </Page>
    </Document>
  );
}
