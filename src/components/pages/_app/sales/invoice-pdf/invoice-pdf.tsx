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

const colors = {
  primary: '#1e40af',
  primaryLight: '#3b82f6',
  primaryBg: '#eff6ff',
  success: '#059669',
  successBg: '#ecfdf5',
  warning: '#d97706',
  warningBg: '#fffbeb',
  danger: '#dc2626',
  dangerBg: '#fef2f2',
  textPrimary: '#111827',
  textSecondary: '#6b7280',
  textMuted: '#9ca3af',
  borderDefault: '#e5e7eb',
  borderSubtle: '#f3f4f6',
  backgroundSubtle: '#f9fafb',
  white: '#ffffff'
};

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Tajawal',
    fontSize: 10,
    padding: 0,
    backgroundColor: colors.white,
    color: colors.textPrimary
  },
  headerBar: {
    backgroundColor: colors.primary,
    paddingHorizontal: 40,
    paddingVertical: 24
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  headerLeft: {
    flex: 1
  },
  headerRight: {
    alignItems: 'flex-end'
  },
  clinicName: {
    fontSize: 22,
    fontWeight: 700,
    color: colors.white,
    marginBottom: 2
  },
  invoiceLabel: {
    fontSize: 10,
    fontWeight: 500,
    color: 'rgba(255, 255, 255, 0.8)',
    textTransform: 'uppercase',
    letterSpacing: 1
  },
  invoiceNumber: {
    fontSize: 28,
    fontWeight: 700,
    color: colors.white
  },
  statusBadgePaid: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 8,
    backgroundColor: colors.successBg,
    alignSelf: 'flex-end'
  },
  statusTextPaid: {
    fontSize: 9,
    fontWeight: 700,
    color: colors.success,
    letterSpacing: 0.8,
    textTransform: 'uppercase'
  },
  statusBadgePartial: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 8,
    backgroundColor: colors.warningBg,
    alignSelf: 'flex-end'
  },
  statusTextPartial: {
    fontSize: 9,
    fontWeight: 700,
    color: colors.warning,
    letterSpacing: 0.8,
    textTransform: 'uppercase'
  },
  statusBadgePending: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 8,
    backgroundColor: colors.dangerBg,
    alignSelf: 'flex-end'
  },
  statusTextPending: {
    fontSize: 9,
    fontWeight: 700,
    color: colors.danger,
    letterSpacing: 0.8,
    textTransform: 'uppercase'
  },
  content: {
    padding: 40,
    paddingTop: 28,
    paddingBottom: 100
  },
  infoSection: {
    flexDirection: 'row',
    marginBottom: 28,
    gap: 32
  },
  infoCard: {
    flex: 1,
    backgroundColor: colors.backgroundSubtle,
    borderRadius: 8,
    padding: 16
  },
  infoLabel: {
    fontSize: 9,
    fontWeight: 700,
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderDefault
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 6,
    alignItems: 'flex-start'
  },
  infoKey: {
    fontSize: 9,
    fontWeight: 500,
    color: colors.textSecondary,
    width: 80
  },
  infoValue: {
    fontSize: 9,
    fontWeight: 600,
    color: colors.textPrimary,
    flex: 1
  },
  patientName: {
    fontSize: 13,
    fontWeight: 700,
    color: colors.textPrimary,
    marginBottom: 8
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    color: colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.8
  },
  sectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.borderDefault
  },
  table: {
    marginBottom: 28,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    overflow: 'hidden'
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.primary
  },
  tableHeaderText: {
    fontSize: 9,
    fontWeight: 700,
    color: colors.white,
    textTransform: 'uppercase',
    letterSpacing: 0.6
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle
  },
  tableRowEven: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.backgroundSubtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle
  },
  tableCol1: {
    width: '35%',
    textAlign: 'left'
  },
  tableCol2: {
    width: '45%',
    textAlign: 'left'
  },
  tableCol3: {
    width: '20%',
    textAlign: 'right'
  },
  itemName: {
    fontSize: 10,
    fontWeight: 600,
    color: colors.textPrimary
  },
  tableText: {
    fontSize: 10,
    fontWeight: 400,
    color: colors.textSecondary
  },
  summarySection: {
    flexDirection: 'row',
    justifyContent: 'flex-end'
  },
  summaryBox: {
    width: 280,
    backgroundColor: colors.backgroundSubtle,
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.borderDefault
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: 500,
    color: colors.textSecondary
  },
  summaryValue: {
    fontSize: 10,
    fontWeight: 600,
    color: colors.textPrimary
  },
  totalDivider: {
    height: 2,
    backgroundColor: colors.primary,
    marginVertical: 12
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: 700,
    color: colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  totalValue: {
    fontSize: 20,
    fontWeight: 700,
    color: colors.primary
  },
  paidSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderDefault,
    borderStyle: 'dashed'
  },
  paidRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6
  },
  paidLabel: {
    fontSize: 10,
    fontWeight: 500,
    color: colors.success
  },
  paidValue: {
    fontSize: 10,
    fontWeight: 600,
    color: colors.success
  },
  balanceLabel: {
    fontSize: 10,
    fontWeight: 600,
    color: colors.danger
  },
  balanceValue: {
    fontSize: 10,
    fontWeight: 700,
    color: colors.danger
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.backgroundSubtle,
    paddingHorizontal: 40,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.borderDefault
  },
  footerText: {
    fontSize: 9,
    fontWeight: 500,
    color: colors.textMuted
  },
  footerThankYou: {
    fontSize: 11,
    fontWeight: 700,
    color: colors.primary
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

function getStatusBadgeStyle(props: InvoicePDFProps) {
  if (props.data.isPaid) return styles.statusBadgePaid;
  if (props.data.isPartiallyPaid) return styles.statusBadgePartial;
  return styles.statusBadgePending;
}

function getStatusTextStyle(props: InvoicePDFProps) {
  if (props.data.isPaid) return styles.statusTextPaid;
  if (props.data.isPartiallyPaid) return styles.statusTextPartial;
  return styles.statusTextPending;
}

function getStatusText(props: InvoicePDFProps): string {
  if (props.data.isPaid) return 'PAID';
  if (props.data.isPartiallyPaid) return 'PARTIAL';
  return 'PENDING';
}

export function InvoicePDF(props: InvoicePDFProps) {
  const balance = props.data.total - (props.data.paidAmount ?? 0);
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerBar}>
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <Text style={styles.clinicName}>{props.data.clinicName}</Text>
              <Text style={styles.invoiceLabel}>Invoice</Text>
            </View>
            <View style={styles.headerRight}>
              <Text style={styles.invoiceNumber}>
                {props.data.invoice.invoiceNumber}
              </Text>
              <View style={getStatusBadgeStyle(props)}>
                <Text style={getStatusTextStyle(props)}>
                  {getStatusText(props)}
                </Text>
              </View>
            </View>
          </View>
        </View>
        <View style={styles.content}>
          <View style={styles.infoSection}>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Invoice Details</Text>
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Invoice No.</Text>
                <Text style={styles.infoValue}>
                  {props.data.invoice.invoiceNumber}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Issue Date</Text>
                <Text style={styles.infoValue}>
                  {formatDate(props.data.invoiceDate)}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Title</Text>
                <Text style={styles.infoValue}>{props.data.invoice.title}</Text>
              </View>
              {props.data.dueDate && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoKey}>Due Date</Text>
                  <Text style={styles.infoValue}>
                    {formatDate(props.data.dueDate)}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Billed To</Text>
              <Text style={styles.patientName}>{props.data.patientName}</Text>
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Clinic</Text>
                <Text style={styles.infoValue}>{props.data.clinicName}</Text>
              </View>
            </View>
          </View>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Appointments</Text>
            <View style={styles.sectionLine} />
          </View>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, styles.tableCol1]}>
                Date & Time
              </Text>
              <Text style={[styles.tableHeaderText, styles.tableCol2]}>
                Description
              </Text>
              <Text style={[styles.tableHeaderText, styles.tableCol3]}>
                Duration
              </Text>
            </View>
            {props.data.appointments.map((appointment, index) => (
              <View
                key={appointment.id}
                style={index % 2 === 0 ? styles.tableRow : styles.tableRowEven}
              >
                <Text style={[styles.tableText, styles.tableCol1]}>
                  {formatDateTime(appointment.startTime)}
                </Text>
                <Text style={[styles.itemName, styles.tableCol2]}>
                  {appointment.title ?? 'Appointment'}
                </Text>
                <Text style={[styles.tableText, styles.tableCol3]}>
                  {calculateDuration(
                    appointment.startTime,
                    appointment.endTime
                  )}
                </Text>
              </View>
            ))}
          </View>
          <View style={styles.summarySection}>
            <View style={styles.summaryBox}>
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
              <View style={styles.totalDivider} />
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>
                  {formatCurrency(props.data.total)}
                </Text>
              </View>
              {(props.data.isPaid || props.data.isPartiallyPaid) && (
                <View style={styles.paidSection}>
                  <View style={styles.paidRow}>
                    <Text style={styles.paidLabel}>Amount Paid</Text>
                    <Text style={styles.paidValue}>
                      {formatCurrency(props.data.paidAmount ?? 0)}
                    </Text>
                  </View>
                  {props.data.isPartiallyPaid && balance > 0 && (
                    <View style={styles.paidRow}>
                      <Text style={styles.balanceLabel}>Balance Due</Text>
                      <Text style={styles.balanceValue}>
                        {formatCurrency(balance)}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          </View>
        </View>
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Invoice {props.data.invoice.invoiceNumber} •{' '}
            {formatDate(props.data.invoiceDate)}
          </Text>
          <Text style={styles.footerThankYou}>Thank you for your visit!</Text>
        </View>
      </Page>
    </Document>
  );
}
