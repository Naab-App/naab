import type { InvoiceAppointment, InvoiceListItem } from '@/api/invoices/types';
import {
  Document,
  Font,
  Page,
  StyleSheet,
  Text,
  View
} from '@react-pdf/renderer';

import TajawalBold from '@/assets/fonts/tajawal/Tajawal-Bold.ttf';
import TajawalMedium from '@/assets/fonts/tajawal/Tajawal-Medium.ttf';
// Import fonts as modules to get proper URLs
import TajawalRegular from '@/assets/fonts/tajawal/Tajawal-Regular.ttf';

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

let fontsRegistered = false;

export function registerInvoiceFonts(): void {
  if (fontsRegistered) return;

  const baseUrl =
    typeof window !== 'undefined' ? window.location.origin : '';
  Font.register({
    family: 'Tajawal',
    fonts: [
      {
        src: `${baseUrl}/fonts/Tajawal-Regular.ttf`,
        fontWeight: 400
      },
      {
        src: `${baseUrl}/fonts/Tajawal-Medium.ttf`,
        fontWeight: 500
      },
      {
        src: `${baseUrl}/fonts/Tajawal-Bold.ttf`,
        fontWeight: 700
      }
    ]
  });
  fontsRegistered = true;
}

// Professional black and white color scheme
const colors = {
  black: '#000000',
  darkGray: '#333333',
  mediumGray: '#666666',
  lightGray: '#999999',
  borderColor: '#000000',
  borderLight: '#cccccc',
  white: '#ffffff'
};

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Tajawal',
    fontSize: 10,
    padding: 40,
    backgroundColor: colors.white,
    color: colors.black
  },
  // Header section with double border
  header: {
    borderBottomWidth: 2,
    borderBottomColor: colors.black,
    paddingBottom: 20,
    marginBottom: 24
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
    fontSize: 24,
    fontWeight: 700,
    color: colors.black,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 2
  },
  invoiceTitle: {
    fontSize: 12,
    fontWeight: 400,
    color: colors.mediumGray,
    textTransform: 'uppercase',
    letterSpacing: 1.5
  },
  invoiceNumber: {
    fontSize: 14,
    fontWeight: 700,
    color: colors.black,
    textAlign: 'right'
  },
  invoiceNumberLabel: {
    fontSize: 9,
    fontWeight: 400,
    color: colors.mediumGray,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
    textAlign: 'right'
  },
  // Status badge with border instead of background
  statusBadge: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.black,
    alignSelf: 'flex-end'
  },
  statusText: {
    fontSize: 8,
    fontWeight: 700,
    color: colors.black,
    letterSpacing: 1,
    textTransform: 'uppercase'
  },
  // Content area
  content: {
    paddingBottom: 80
  },
  // Info section with clean lines
  infoSection: {
    flexDirection: 'row',
    marginBottom: 28,
    gap: 40
  },
  infoBlock: {
    flex: 1
  },
  infoLabel: {
    fontSize: 9,
    fontWeight: 700,
    color: colors.black,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 12,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.black
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 5,
    alignItems: 'flex-start'
  },
  infoKey: {
    fontSize: 9,
    fontWeight: 400,
    color: colors.mediumGray,
    width: 80
  },
  infoValue: {
    fontSize: 9,
    fontWeight: 500,
    color: colors.black,
    flex: 1
  },
  patientName: {
    fontSize: 12,
    fontWeight: 700,
    color: colors.black,
    marginBottom: 8
  },
  // Section dividers
  sectionHeader: {
    marginBottom: 12,
    marginTop: 8
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: 700,
    color: colors.black,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.black
  },
  // Table with clean borders
  table: {
    marginBottom: 28
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 0,
    borderTopWidth: 2,
    borderTopColor: colors.black,
    borderBottomWidth: 1,
    borderBottomColor: colors.black
  },
  tableHeaderText: {
    fontSize: 9,
    fontWeight: 700,
    color: colors.black,
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight
  },
  tableRowLast: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 0,
    borderBottomWidth: 2,
    borderBottomColor: colors.black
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
    fontWeight: 500,
    color: colors.black
  },
  tableText: {
    fontSize: 10,
    fontWeight: 400,
    color: colors.darkGray
  },
  // Summary section
  summarySection: {
    flexDirection: 'row',
    justifyContent: 'flex-end'
  },
  summaryBox: {
    width: 260
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: 400,
    color: colors.mediumGray
  },
  summaryValue: {
    fontSize: 10,
    fontWeight: 500,
    color: colors.black
  },
  totalDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.black,
    marginTop: 8
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: colors.black,
    marginTop: 2
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: 700,
    color: colors.black,
    textTransform: 'uppercase',
    letterSpacing: 1
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 700,
    color: colors.black
  },
  paidSection: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    borderStyle: 'dashed'
  },
  paidRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4
  },
  paidLabel: {
    fontSize: 9,
    fontWeight: 400,
    color: colors.mediumGray
  },
  paidValue: {
    fontSize: 9,
    fontWeight: 500,
    color: colors.black
  },
  balanceLabel: {
    fontSize: 10,
    fontWeight: 700,
    color: colors.black
  },
  balanceValue: {
    fontSize: 10,
    fontWeight: 700,
    color: colors.black
  },
  // Footer with top border
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 40,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.black
  },
  footerText: {
    fontSize: 8,
    fontWeight: 400,
    color: colors.mediumGray
  },
  footerThankYou: {
    fontSize: 10,
    fontWeight: 500,
    color: colors.black,
    fontStyle: 'italic'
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

function getStatusText(props: InvoicePDFProps): string {
  if (props.data.isPaid) return 'PAID';
  if (props.data.isPartiallyPaid) return 'PARTIAL';
  return 'PENDING';
}

export function InvoicePDF(props: InvoicePDFProps) {
  const balance = props.data.total - (props.data.paidAmount ?? 0);
  const appointmentCount = props.data.appointments.length;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header with double bottom border */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <Text style={styles.clinicName}>{props.data.clinicName}</Text>
              <Text style={styles.invoiceTitle}>Invoice</Text>
            </View>
            <View style={styles.headerRight}>
              <Text style={styles.invoiceNumberLabel}>Invoice No.</Text>
              <Text style={styles.invoiceNumber}>
                {props.data.invoice.invoiceNumber}
              </Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>{getStatusText(props)}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Content */}
        <View style={styles.content}>
          {/* Info Section */}
          <View style={styles.infoSection}>
            <View style={styles.infoBlock}>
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
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>Billed To</Text>
              <Text style={styles.patientName}>{props.data.patientName}</Text>
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Clinic</Text>
                <Text style={styles.infoValue}>{props.data.clinicName}</Text>
              </View>
            </View>
          </View>

          {/* Appointments Table */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Appointments</Text>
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
            {props.data.appointments.map((appointment, index) => {
              const isLast = index === appointmentCount - 1;
              return (
                <View
                  key={appointment.id}
                  style={isLast ? styles.tableRowLast : styles.tableRow}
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
              );
            })}
          </View>

          {/* Summary Section */}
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

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Invoice {props.data.invoice.invoiceNumber} •{' '}
            {formatDate(props.data.invoiceDate)}
          </Text>
          <Text style={styles.footerThankYou}>Thank you for your visit</Text>
        </View>
      </Page>
    </Document>
  );
}
