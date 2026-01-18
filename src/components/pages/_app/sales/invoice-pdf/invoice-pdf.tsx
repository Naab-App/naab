import type { InvoiceAppointment, InvoiceListItem } from '@/api/invoices/types';
import {
  Document,
  Font,
  Page,
  StyleSheet,
  Text,
  View
} from '@react-pdf/renderer';

export interface InvoiceData {
  invoice: InvoiceListItem;
  appointments: InvoiceAppointment[];
  patientName: string;
  clinicName: string;
  subtotal: number;
  tax: number;
  total: number;
  invoiceDate: Date;
  dueDate?: Date;
  isPaid?: boolean;
  isPartiallyPaid?: boolean;
  paidAmount?: number;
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
    alignItems: 'center',
    marginBottom: 16
  },
  headerLeft: {
    width: '30%',
    alignItems: 'flex-start'
  },
  headerCenter: {
    width: '40%',
    alignItems: 'center'
  },
  headerRight: {
    width: '30%',
    alignItems: 'flex-end'
  },
  invoiceNumber: {
    fontSize: 12,
    fontWeight: 400,
    color: '#000000',
    textAlign: 'left'
  },
  invoiceTitle: {
    fontSize: 28,
    fontWeight: 700,
    color: '#000000',
    textAlign: 'center'
  },
  issueDateLabel: {
    fontSize: 9,
    fontWeight: 400,
    color: '#333333',
    textAlign: 'right'
  },
  issueDateValue: {
    fontSize: 10,
    fontWeight: 400,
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
    width: '50%'
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: 500,
    color: '#000000',
    marginBottom: 8,
    textAlign: 'left'
  },
  infoText: {
    fontSize: 9,
    fontWeight: 400,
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
    fontWeight: 500,
    color: '#000000'
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#cccccc'
  },
  tableCol1: {
    width: '50%',
    textAlign: 'left'
  },
  tableCol2: {
    width: '30%',
    textAlign: 'center'
  },
  tableCol3: {
    width: '20%',
    textAlign: 'right'
  },
  itemName: {
    fontSize: 10,
    fontWeight: 400,
    color: '#000000',
    textAlign: 'left'
  },
  tableText: {
    fontSize: 10,
    fontWeight: 400,
    color: '#000000'
  },
  summarySection: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#cccccc',
    paddingTop: 16
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 8
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: 400,
    color: '#333333',
    width: 140,
    textAlign: 'right',
    marginRight: 24
  },
  summaryValue: {
    fontSize: 10,
    fontWeight: 400,
    color: '#000000',
    width: 120,
    textAlign: 'right'
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#000000'
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: 500,
    color: '#000000',
    width: 140,
    textAlign: 'right',
    marginRight: 24
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 500,
    color: '#000000',
    width: 120,
    textAlign: 'right'
  }
});

function formatCurrency(amount: number): string {
  return amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' ILS';
}

const MONTHS = [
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

function formatDate(date: Date): string {
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  const month = MONTHS[date.getMonth()];
  const day = date.getDate();
  const year = date.getFullYear();
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${month} ${day}, ${year} at ${hour12}:${minutes} ${ampm}`;
}

function calculateDuration(startTime: string, endTime: string): string {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const durationMs = end.getTime() - start.getTime();
  const minutes = Math.round(durationMs / (1000 * 60));
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (remainingMinutes === 0) {
    return `${hours} hr`;
  }
  return `${hours} hr ${remainingMinutes} min`;
}

interface InvoicePDFProps {
  data: InvoiceData;
}

export function InvoicePDF(props: InvoicePDFProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.invoiceNumber}>
              {props.data.invoice.invoiceNumber}
            </Text>
          </View>
          <View style={styles.headerCenter}>
            <Text style={styles.invoiceTitle}>INVOICE</Text>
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
            {props.data.dueDate && (
              <Text style={styles.infoText}>
                Due Date: {formatDate(props.data.dueDate)}
              </Text>
            )}
          </View>
          <View style={styles.infoColumn}>
            <Text style={styles.infoLabel}>Patient</Text>
            <Text style={styles.infoTextBold}>{props.data.patientName}</Text>
            <Text style={styles.infoText}>{props.data.clinicName}</Text>
          </View>
        </View>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.tableCol1]}>
              Appointment
            </Text>
            <Text style={[styles.tableHeaderText, styles.tableCol2]}>Date</Text>
            <Text style={[styles.tableHeaderText, styles.tableCol3]}>
              Duration
            </Text>
          </View>
          {props.data.appointments.map((appointment) => (
            <View key={appointment.id} style={styles.tableRow}>
              <Text style={[styles.itemName, styles.tableCol1]}>
                {appointment.title ?? 'Appointment'}
              </Text>
              <Text style={[styles.tableText, styles.tableCol2]}>
                {formatDateTime(appointment.startTime)}
              </Text>
              <Text style={[styles.tableText, styles.tableCol3]}>
                {calculateDuration(appointment.startTime, appointment.endTime)}
              </Text>
            </View>
          ))}
        </View>
        <View style={styles.summarySection}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>
              {formatCurrency(props.data.subtotal)}
            </Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>
              {formatCurrency(props.data.total)}
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
