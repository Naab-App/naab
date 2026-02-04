import {
  Document,
  Font,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View
} from '@react-pdf/renderer';

import type { InvoiceListItem } from '@/api/invoices/types';
import type { BillItem } from '@/hooks/pages/_app/sales/payment-dialog';

let areInvoiceFontsRegistered = false;

export interface InvoiceData {
  invoice: InvoiceListItem;
  billItems: BillItem[];
  patientName: string;
  patientAddress: string;
  clinicName: string;
  clinicAddress: string;
  clinicPhone: string;
  clinicEmail: string;
  subtotal: number;
  tax: number;
  total: number;
  invoiceDate: Date;
  dueDate?: Date;
  isPaid?: boolean;
  isPartiallyPaid?: boolean;
  paidAmount?: number;
  paymentMethod?: string;
  paidAt?: Date;
  summaryValueWidth?: number;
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
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  logoBox: {
    width: 48,
    height: 48,
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center'
  },
  clinicInfo: {
    justifyContent: 'center',
    alignItems: 'flex-start'
  },
  clinicName: {
    fontSize: 16,
    fontWeight: 700,
    color: '#000000',
    marginBottom: 2,
    textAlign: 'left'
  },
  clinicContact: {
    fontSize: 9,
    color: '#333333',
    textAlign: 'left'
  },
  headerRight: {
    alignItems: 'flex-end'
  },
  invoiceNumberLabel: {
    fontSize: 12,
    fontWeight: 700,
    color: '#000000',
    textAlign: 'right'
  },
  issueDateLabel: {
    fontSize: 9,
    color: '#333333',
    marginTop: 8,
    textAlign: 'right'
  },
  issueDateValue: {
    fontSize: 10,
    color: '#000000',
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
    marginBottom: 32,
    borderBottomWidth: 1,
    borderBottomColor: '#cccccc',
    paddingBottom: 16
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
    marginBottom: 24
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 2,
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
    minWidth: 200,
    borderTopWidth: 1,
    borderTopColor: '#000000',
    paddingTop: 12
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10
  },
  summaryLabel: {
    fontSize: 10,
    color: '#000000',
    marginRight: 32
  },
  summaryValue: {
    fontSize: 10,
    color: '#000000',
    textAlign: 'right'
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
    marginRight: 32
  },
  totalValue: {
    fontSize: 14,
    fontWeight: 700,
    color: '#000000',
    textAlign: 'right'
  }
});

function formatCurrency(amount: number): string {
  return amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' ILS';
}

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

export function InvoicePDF(props: InvoicePDFProps) {
  const summaryValueWidth = props.data.summaryValueWidth ?? 80;
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <ToothLogo />
            <View style={styles.clinicInfo}>
              <Text style={styles.clinicName}>{props.data.clinicName}</Text>
              {(props.data.clinicPhone !== '-' || props.data.clinicEmail !== '-') && (
                <Text style={styles.clinicContact}>
                  {[props.data.clinicPhone, props.data.clinicEmail]
                    .filter((v) => v && v !== '-')
                    .join(' | ')}
                </Text>
              )}
            </View>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.invoiceNumberLabel}>{props.data.invoice.invoiceNumber}</Text>
            <Text style={styles.issueDateLabel}>Issue Date</Text>
            <Text style={styles.issueDateValue}>{formatDate(props.data.invoiceDate)}</Text>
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
            <Text style={styles.infoText}>Invoice No: {props.data.invoice.invoiceNumber}</Text>
            <Text style={styles.infoText}>Invoice Date: {formatDate(props.data.invoiceDate)}</Text>
            <Text style={styles.infoText}>Title: {props.data.invoice.title}</Text>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.infoLabel}>Payment</Text>
            {props.data.dueDate && (
              <Text style={styles.infoText}>Due Date: {formatDate(props.data.dueDate)}</Text>
            )}
            <Text style={styles.infoTextBold}>{formatCurrency(props.data.total)}</Text>
          </View>
        </View>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.tableCol1]}>Description</Text>
            <Text style={[styles.tableHeaderText, styles.tableCol2]}>Price</Text>
            <Text style={[styles.tableHeaderText, styles.tableCol3]}>Amount</Text>
          </View>
          {props.data.billItems.map((item, index) => (
            <View
              key={item.id}
              style={[
                styles.tableRow,
                index < props.data.billItems.length - 1 && styles.tableRowBorder
              ]}
            >
              <Text style={[styles.itemName, styles.tableCol1]}>{item.name}</Text>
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
          <View style={[styles.summaryTable, { minWidth: summaryValueWidth + 80 }]}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={[styles.summaryValue, { width: summaryValueWidth }]}>
                {formatCurrency(props.data.subtotal)}
              </Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={[styles.totalValue, { width: summaryValueWidth }]}>
                {formatCurrency(props.data.total)}
              </Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
