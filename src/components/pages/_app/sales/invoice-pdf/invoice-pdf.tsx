import type { InvoiceListItem } from '@/api/invoices/types';
import {
  Document,
  Font,
  Image,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View
} from '@react-pdf/renderer';

import type { BillItem } from '@/hooks/pages/_app/sales/payment-dialog';

function formatCurrency(amount: number): string {
  return `${amount.toLocaleString('en-IL', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })} ILS`;
}

let areInvoiceFontsRegistered = false;

export interface InvoiceData {
  invoice: InvoiceListItem;
  billItems: BillItem[];
  patientName: string;
  patientAddress: string;
  clinicName: string;
  clinicLogo?: string | null;
  clinicAddress: string;
  clinicPhone: string;
  clinicEmail: string;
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
        src: '/fonts/Tajawal-Regular.ttf',
        fontWeight: 400
      },
      {
        src: '/fonts/Tajawal-Medium.ttf',
        fontWeight: 500
      },
      {
        src: '/fonts/Tajawal-Bold.ttf',
        fontWeight: 700
      }
    ]
  });
  areInvoiceFontsRegistered = true;
}

registerInvoiceFonts();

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
    paddingHorizontal: 16
  },
  headerRight: {
    flex: 1,
    alignItems: 'flex-end'
  },
  clinicName: {
    fontSize: 16,
    fontWeight: 700,
    color: '#000000',
    textAlign: 'left'
  },
  invoiceNumber: {
    fontSize: 11,
    fontWeight: 500,
    color: '#333333',
    marginTop: 4,
    textAlign: 'left'
  },
  logoBox: {
    width: CLINIC_LOGO_SIZE,
    height: CLINIC_LOGO_SIZE,
    backgroundColor: '#1a1a2e',
    justifyContent: 'center',
    alignItems: 'center'
  },
  logoImage: {
    width: CLINIC_LOGO_SIZE,
    height: CLINIC_LOGO_SIZE,
    objectFit: 'cover'
  },
  issueDateLabel: {
    fontSize: 9,
    color: '#666666',
    textAlign: 'right'
  },
  issueDateValue: {
    fontSize: 11,
    color: '#000000',
    marginTop: 2,
    textAlign: 'right'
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
    paddingTop: 10
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
    paddingBottom: 8,
    marginBottom: 8
  },
  tableHeaderText: {
    fontSize: 10,
    fontWeight: 700,
    color: '#000000'
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 10
  },
  tableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#cccccc'
  },
  tableCol1: {
    width: '60%',
    textAlign: 'left'
  },
  tableCol2: {
    width: '20%',
    textAlign: 'center'
  },
  tableCol3: {
    width: '20%',
    textAlign: 'center'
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
  }
});

function formatDate(date: Date): string {
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ];
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function ToothLogo() {
  return (
    <View style={styles.logoBox}>
      <Svg width="28" height="28" viewBox="0 0 256 256">
        <Path
          d="M171.46,222.84a8,8,0,0,1-9.73-5.84L141.51,137.8a15.91,15.91,0,0,0-27,0L94.27,217a8,8,0,0,1-15.57-3.81l13.76-56.06A111.69,111.69,0,0,1,64,134.46V88a16,16,0,0,1,16-16h96a16,16,0,0,1,16,16v46.46a111.69,111.69,0,0,1-28.46,22.67l13.76,56.06A8,8,0,0,1,171.46,222.84ZM80,48a8,8,0,0,1,8-8,28,28,0,0,0,28-28,8,8,0,0,1,16,0,28,28,0,0,0,28,28,8,8,0,0,1,0,16H88A8,8,0,0,1,80,48Z"
          fill="#ffffff"
        />
      </Svg>
    </View>
  );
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

export function InvoicePDF(props: InvoicePDFProps) {
  const paidAmount = props.data.paidAmount ?? 0;
  const remainingAmount =
    props.data.remainingAmount ?? Math.max(props.data.total - paidAmount, 0);
  const statusLabel = getStatusLabel(props.data.invoice.status);
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.clinicName}>{props.data.clinicName}</Text>
            <Text style={styles.invoiceNumber}>
              {props.data.invoice.invoiceNumber}
            </Text>
          </View>
          <View style={styles.headerCenter}>
            {props.data.clinicLogo ? (
              <Image src={props.data.clinicLogo} style={styles.logoImage} />
            ) : (
              <ToothLogo />
            )}
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.issueDateLabel}>Issue Date</Text>
            <Text style={styles.issueDateValue}>
              {formatDate(props.data.invoiceDate)}
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoSection}>
          <View style={styles.infoColumn}>
            <Text style={styles.infoLabel}>Customer</Text>
            <Text style={styles.infoTextBold}>{props.data.patientName}</Text>
            <Text style={styles.infoText}>{props.data.patientAddress}</Text>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.infoLabel}>Invoice Details</Text>
            <Text style={styles.infoText}>
              Invoice No: {props.data.invoice.invoiceNumber}
            </Text>
            <Text style={styles.infoText}>
              Invoice Date: {formatDate(props.data.invoiceDate)}
            </Text>
            <Text style={styles.infoText}>
              Title: {props.data.invoice.title}
            </Text>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.infoLabel}>Payment</Text>
            <Text style={styles.infoText}>Status: {statusLabel}</Text>
            {props.data.dueDate && (
              <Text style={styles.infoText}>
                Due Date: {formatDate(props.data.dueDate)}
              </Text>
            )}
            {props.data.paidAt && props.data.isPaid && (
              <Text style={styles.infoText}>
                Paid At: {formatDate(props.data.paidAt)}
              </Text>
            )}
            {props.data.paymentMethod && (
              <Text style={styles.infoText}>
                Payment Method: {props.data.paymentMethod}
              </Text>
            )}
            <Text style={styles.infoTextBold}>
              {formatCurrency(props.data.total)}
            </Text>
          </View>
        </View>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.tableCol1]}>
              Description
            </Text>
            <Text style={[styles.tableHeaderText, styles.tableCol2]}>
              Price
            </Text>
            <Text style={[styles.tableHeaderText, styles.tableCol3]}>
              Amount
            </Text>
          </View>
          {props.data.billItems.map((item, index) => (
            <View
              key={item.id}
              style={
                index < props.data.billItems.length - 1
                  ? [styles.tableRow, styles.tableRowBorder]
                  : styles.tableRow
              }
            >
              <Text style={[styles.itemName, styles.tableCol1]}>
                {item.name}
              </Text>
              <Text style={[styles.tableText, styles.tableCol2]}>
                {formatCurrency(item.amount)}
              </Text>
              <Text style={[styles.tableText, styles.tableCol3]}>
                {formatCurrency(item.amount)}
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
            {props.data.tax > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Tax</Text>
                <Text style={styles.summaryValue}>
                  {formatCurrency(props.data.tax)}
                </Text>
              </View>
            )}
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
