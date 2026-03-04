import type { InvoiceListItem } from '@/api/invoices/types';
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
import { formatDateLong } from '@/utils/common/date-format';

function formatCurrency(amount: number): string {
  return `${amount.toLocaleString(getCurrencyLocale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })} ${getCurrencyCode()}`;
}

const MAX_CLINIC_NAME_LENGTH = 25;

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;

  return `${text.slice(0, maxLength).trimEnd()}...`;
}

let areInvoiceFontsRegistered = false;

export interface InvoiceTreatmentItem {
  id: string;
  treatmentName: string;
  toothNumber: number;
  effectivePrice: number;
}

export interface InvoiceData {
  invoice: InvoiceListItem;
  treatments: InvoiceTreatmentItem[];
  patientName: string;
  patientPhone?: string | null;
  clinicName: string;
  clinicLogo?: string | null;
  dentistNames: string[];
  subtotal: number;
  tax: number;
  total: number;
  remainingAmount?: number;
  invoiceDate: Date;
  dueDate?: Date;
  isPaid?: boolean;
  isPartiallyPaid?: boolean;
  paidAmount?: number;
  paymentMethod?: string;
  paidAt?: Date;
}

export function registerInvoiceFonts() {
  if (areInvoiceFontsRegistered) {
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
  areInvoiceFontsRegistered = true;
}

const CLINIC_LOGO_SIZE = 56;

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Tajawal',
    fontSize: 10,
    padding: 40,
    backgroundColor: '#ffffff',
    color: '#000000'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16
  },
  headerLeft: {
    flex: 1,
    alignItems: 'flex-start'
  },
  headerCenter: {
    alignItems: 'center',
    paddingHorizontal: 16,
    maxWidth: 200,
    overflow: 'hidden'
  },
  headerRight: {
    flex: 1,
    alignItems: 'flex-end'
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
    color: '#666666'
  },
  headerValue: {
    fontSize: 11,
    color: '#000000',
    marginTop: 2
  },
  divider: {
    height: 3,
    backgroundColor: '#000000',
    marginBottom: 24
  },
  infoSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24
  },
  infoColumn: {
    width: '32%',
    paddingLeft: 16
  },
  infoColumnBorder: {
    borderLeftWidth: 1,
    borderLeftColor: '#cccccc',
    paddingLeft: 16
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: 700,
    color: '#000000',
    marginBottom: 8,
    textAlign: 'left'
  },
  infoText: {
    fontSize: 9,
    color: '#333333',
    marginBottom: 2,
    textAlign: 'left'
  },
  infoTextBold: {
    fontSize: 10,
    fontWeight: 500,
    color: '#000000',
    marginBottom: 2,
    textAlign: 'left'
  },
  table: {
    marginBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#000000',
    paddingTop: 4
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
    paddingVertical: 6,
    marginBottom: 2
  },
  tableHeaderText: {
    fontSize: 10,
    fontWeight: 700,
    color: '#000000'
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 4
  },
  tableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#cccccc'
  },
  tableCol1: {
    width: '70%',
    textAlign: 'left'
  },
  tableCol2: {
    width: '30%',
    textAlign: 'right'
  },
  itemName: {
    fontSize: 10,
    color: '#000000',
    textAlign: 'left'
  },
  tableText: {
    fontSize: 10,
    color: '#000000'
  },
  summarySection: {
    marginTop: 32,
    alignItems: 'flex-end'
  },
  summaryTable: {
    minWidth: 240,
    borderTopWidth: 1,
    borderTopColor: '#000000',
    paddingTop: 12
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'nowrap',
    paddingBottom: 10
  },
  summaryLabel: {
    fontSize: 10,
    color: '#000000',
    marginRight: 32,
    flexShrink: 0
  },
  summaryValue: {
    fontSize: 10,
    color: '#000000',
    textAlign: 'right',
    flexShrink: 0
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: '#000000'
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: 700,
    color: '#000000',
    marginRight: 32,
    flexShrink: 0
  },
  totalValue: {
    fontSize: 14,
    fontWeight: 700,
    color: '#000000',
    textAlign: 'right',
    flexShrink: 0
  },
  statusBadge: {
    fontSize: 10,
    fontWeight: 700,
    color: '#000000',
    marginBottom: 4,
    textAlign: 'left'
  },
  totalAmount: {
    fontSize: 14,
    fontWeight: 700,
    color: '#000000',
    marginTop: 4,
    textAlign: 'left'
  }
});

function formatInvoiceDate(date: Date): string {
  return formatDateLong('en', date);
}

interface InvoicePDFProps {
  data: InvoiceData;
}

function getStatusLabel(status: InvoiceListItem['status']): string {
  const labels: Record<InvoiceListItem['status'], string> = {
    draft: 'Draft',
    pending: 'Pending',
    partial: 'Partially Paid',
    paid: 'Paid',
    overdue: 'Overdue',
    cancelled: 'Cancelled'
  };

  return labels[status] ?? status;
}

function getDentistDisplay(dentistNames: string[]): string {
  if (dentistNames.length === 0) {
    return '';
  }
  if (dentistNames.length === 1) {
    return dentistNames[0];
  }

  return `${String(dentistNames.length)} dentists`;
}

export function InvoicePDF(props: InvoicePDFProps) {
  const paidAmount = props.data.paidAmount ?? 0;
  const remainingAmount =
    props.data.remainingAmount ?? Math.max(props.data.total - paidAmount, 0);
  const statusLabel = getStatusLabel(props.data.invoice.status);
  const treatmentCount = props.data.treatments.length;
  const dentistDisplay = getDentistDisplay(props.data.dentistNames);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerLabel}>Invoice No.</Text>
            <Text style={styles.headerValue}>
              {props.data.invoice.invoiceNumber}
            </Text>
          </View>
          <View style={styles.headerCenter}>
            {props.data.clinicLogo ? (
              <Image src={props.data.clinicLogo} style={styles.logoImage} />
            ) : (
              <Text style={styles.clinicName}>
                {truncateText(props.data.clinicName, MAX_CLINIC_NAME_LENGTH)}
              </Text>
            )}
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.headerLabel}>Issue Date</Text>
            <Text style={styles.headerValue}>
              {formatInvoiceDate(props.data.invoiceDate)}
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoSection}>
          <View style={styles.infoColumn}>
            <Text style={styles.infoLabel}>Customer</Text>
            <Text style={styles.infoTextBold}>{props.data.patientName}</Text>
            {props.data.patientPhone ? (
              <Text style={styles.infoText}>{props.data.patientPhone}</Text>
            ) : null}
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.infoLabel}>Treatment Information</Text>
            {dentistDisplay ? (
              <Text style={styles.infoText}>
                {props.data.dentistNames.length === 1
                  ? `Dentist: ${dentistDisplay}`
                  : dentistDisplay}
              </Text>
            ) : null}
            <Text style={styles.infoText}>
              {treatmentCount === 1
                ? '1 treatment'
                : `${String(treatmentCount)} treatments`}
            </Text>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.infoLabel}>Status: {statusLabel}</Text>
            <Text style={styles.totalAmount}>
              {formatCurrency(props.data.total)}
            </Text>
          </View>
        </View>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.tableCol1]}>
              Treatment
            </Text>
            <Text style={[styles.tableHeaderText, styles.tableCol2]}>
              Price
            </Text>
          </View>
          {props.data.treatments.map((treatment, index) => (
            <View
              key={treatment.id}
              style={
                index < props.data.treatments.length - 1
                  ? [styles.tableRow, styles.tableRowBorder]
                  : styles.tableRow
              }
            >
              <Text style={[styles.itemName, styles.tableCol1]}>
                {treatment.treatmentName}
              </Text>
              <Text style={[styles.tableText, styles.tableCol2]}>
                {formatCurrency(treatment.effectivePrice)}
              </Text>
            </View>
          ))}
        </View>
        <View style={styles.summarySection}>
          <View style={styles.summaryTable}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>
                {formatCurrency(props.data.subtotal)}
              </Text>
            </View>
            {props.data.tax > 0 ? (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Tax</Text>
                <Text style={styles.summaryValue}>
                  {formatCurrency(props.data.tax)}
                </Text>
              </View>
            ) : null}
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Paid</Text>
              <Text style={styles.summaryValue}>
                {formatCurrency(paidAmount)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Remaining</Text>
              <Text style={styles.summaryValue}>
                {formatCurrency(remainingAmount)}
              </Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>
                {formatCurrency(props.data.total)}
              </Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
