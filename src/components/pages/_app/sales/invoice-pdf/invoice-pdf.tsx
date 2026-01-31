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
  clinicEmail?: string;
  clinicPhone?: string;
  clinicAddress?: string;
  subtotal: number;
  tax: number;
  total: number;
  invoiceDate: Date;
  dueDate?: Date;
  isPaid?: boolean;
  isPartiallyPaid?: boolean;
  paidAmount?: number;
  bankName?: string;
  bankAccount?: string;
  bankHolder?: string;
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

const colors = {
  background: '#ffffff',
  text: '#000000',
  label: '#000000',
  light: '#000000',
  white: '#ffffff',
  border: '#000000'
};

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Tajawal',
    fontSize: 10,
    paddingTop: 50,
    paddingLeft: 50,
    paddingRight: 50,
    paddingBottom: 80,
    backgroundColor: colors.background,
    color: colors.text
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  headerLeft: {
    flex: 1
  },
  invoiceTitle: {
    fontSize: 32,
    fontWeight: 400,
    color: colors.text,
    marginBottom: 4
  },
  clinicName: {
    fontSize: 14,
    fontWeight: 400,
    color: colors.text
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center'
  },
  logoText: {
    fontSize: 20,
    fontWeight: 700,
    color: colors.white
  },
  infoSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 50,
    gap: 40
  },
  infoColumn: {
    flex: 1
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 4
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: 700,
    color: colors.text,
    width: 90
  },
  infoValue: {
    fontSize: 10,
    fontWeight: 400,
    color: colors.text,
    flex: 1
  },
  table: {
    marginBottom: 30
  },
  tableHeader: {
    flexDirection: 'row',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: 8
  },
  tableHeaderText: {
    fontSize: 9,
    fontWeight: 500,
    color: colors.text
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 10
  },
  colDescription: {
    width: '40%'
  },
  colQuantity: {
    width: '20%',
    textAlign: 'center'
  },
  colUnitPrice: {
    width: '20%',
    textAlign: 'center'
  },
  colTotal: {
    width: '20%',
    textAlign: 'right'
  },
  itemDescription: {
    fontSize: 10,
    fontWeight: 400,
    color: colors.text
  },
  tableText: {
    fontSize: 10,
    fontWeight: 400,
    color: colors.text
  },
  paidInfo: {
    marginTop: 12,
    alignItems: 'flex-end'
  },
  paidRow: {
    flexDirection: 'row',
    marginBottom: 4,
    width: 200
  },
  paidLabel: {
    fontSize: 10,
    fontWeight: 400,
    color: colors.text,
    width: 100
  },
  paidValue: {
    fontSize: 10,
    fontWeight: 500,
    color: colors.text,
    textAlign: 'right',
    flex: 1
  },
  balanceLabel: {
    fontSize: 10,
    fontWeight: 700,
    color: colors.text,
    width: 100
  },
  balanceValue: {
    fontSize: 10,
    fontWeight: 700,
    color: colors.text,
    textAlign: 'right',
    flex: 1
  },
  bankSection: {
    marginTop: 'auto',
    paddingTop: 30
  },
  bankTitle: {
    fontSize: 10,
    fontWeight: 700,
    color: colors.text,
    marginBottom: 8
  },
  bankRow: {
    flexDirection: 'row',
    marginBottom: 2
  },
  bankLabel: {
    fontSize: 9,
    fontWeight: 400,
    color: colors.label,
    width: 100
  },
  bankValue: {
    fontSize: 9,
    fontWeight: 400,
    color: colors.text
  },
  summarySection: {
    alignItems: 'flex-end',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 6,
    width: 200
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: 400,
    color: colors.text,
    flex: 1
  },
  summaryValue: {
    fontSize: 10,
    fontWeight: 400,
    color: colors.text,
    textAlign: 'right',
    width: 80
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    width: 200
  },
  grandTotalLabel: {
    fontSize: 12,
    fontWeight: 700,
    color: colors.text,
    flex: 1
  },
  grandTotalValue: {
    fontSize: 12,
    fontWeight: 700,
    color: colors.text,
    textAlign: 'right',
    width: 80
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 50,
    right: 50,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  footerText: {
    fontSize: 9,
    fontWeight: 400,
    color: colors.text
  },
  pageNumber: {
    fontSize: 9,
    fontWeight: 400,
    color: colors.text
  }
});

function formatCurrency(amount: number): string {
  return amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' ILS';
}

function formatDate(date: Date): string {
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function calculateDurationHours(startTime: string, endTime: string): number {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const durationMs = end.getTime() - start.getTime();
  const hours = durationMs / (1000 * 60 * 60);
  return Math.round(hours * 100) / 100;
}

function calculateAppointmentPrice(
  total: number,
  appointmentCount: number,
  index: number,
  appointmentDurations: number[]
): number {
  const totalDuration = appointmentDurations.reduce((sum, d) => sum + d, 0);
  if (totalDuration === 0) {
    return index === appointmentCount - 1
      ? total - Math.floor(total / appointmentCount) * (appointmentCount - 1)
      : Math.floor(total / appointmentCount);
  }
  const proportion = appointmentDurations[index] / totalDuration;
  if (index === appointmentCount - 1) {
    const previousTotal = appointmentDurations
      .slice(0, -1)
      .reduce(
        (sum, d, _i) =>
          sum + Math.round((d / totalDuration) * total * 100) / 100,
        0
      );
    return Math.round((total - previousTotal) * 100) / 100;
  }
  return Math.round(proportion * total * 100) / 100;
}

interface InvoicePDFProps {
  data: InvoiceData;
}

export function InvoicePDF(props: InvoicePDFProps) {
  const balance = props.data.total - (props.data.paidAmount ?? 0);
  const appointmentCount = props.data.appointments.length;

  const appointmentDurations = props.data.appointments.map((apt) =>
    calculateDurationHours(apt.startTime, apt.endTime)
  );

  const clinicInitial = props.data.clinicName.charAt(0).toUpperCase();

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.invoiceTitle}>Invoice</Text>
            <Text style={styles.clinicName}>{props.data.clinicName}</Text>
          </View>
          <View style={styles.logo}>
            <Text style={styles.logoText}>{clinicInitial}</Text>
          </View>
        </View>

        <View style={styles.infoSection}>
          <View style={styles.infoColumn}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Email:</Text>
              <Text style={styles.infoValue}>
                {props.data.clinicEmail || '-'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Phone:</Text>
              <Text style={styles.infoValue}>
                {props.data.clinicPhone || '-'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Address:</Text>
              <Text style={styles.infoValue}>
                {props.data.clinicAddress || '-'}
              </Text>
            </View>
          </View>

          <View style={styles.infoColumn}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Invoice to:</Text>
              <Text style={styles.infoValue}>{props.data.patientName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Invoice ID:</Text>
              <Text style={styles.infoValue}>
                {props.data.invoice.invoiceNumber}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Date of issue:</Text>
              <Text style={styles.infoValue}>
                {formatDate(props.data.invoiceDate)}
              </Text>
            </View>
            {props.data.dueDate && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Payment due:</Text>
                <Text style={styles.infoValue}>
                  {formatDate(props.data.dueDate)}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.colDescription]}>
              Description
            </Text>
            <Text style={[styles.tableHeaderText, styles.colQuantity]}>
              Quantity
            </Text>
            <Text style={[styles.tableHeaderText, styles.colUnitPrice]}>
              Hourly price
            </Text>
            <Text style={[styles.tableHeaderText, styles.colTotal]}>Total</Text>
          </View>

          {props.data.appointments.map((appointment, index) => {
            const duration = appointmentDurations[index];
            const itemTotal = calculateAppointmentPrice(
              props.data.subtotal,
              appointmentCount,
              index,
              appointmentDurations
            );
            const unitPrice = duration > 0 ? itemTotal / duration : itemTotal;

            return (
              <View key={appointment.id} style={styles.tableRow}>
                <Text style={[styles.itemDescription, styles.colDescription]}>
                  {appointment.title ?? 'Appointment'}
                </Text>
                <Text style={[styles.tableText, styles.colQuantity]}>
                  {duration.toFixed(2)}
                </Text>
                <Text style={[styles.tableText, styles.colUnitPrice]}>
                  {formatCurrency(unitPrice)}/hour
                </Text>
                <Text style={[styles.tableText, styles.colTotal]}>
                  {formatCurrency(itemTotal)}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.summarySection}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal:</Text>
            <Text style={styles.summaryValue}>
              {formatCurrency(props.data.subtotal)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Tax:</Text>
            <Text style={styles.summaryValue}>
              {formatCurrency(props.data.tax)}
            </Text>
          </View>
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>Total:</Text>
            <Text style={styles.grandTotalValue}>
              {formatCurrency(props.data.total)}
            </Text>
          </View>

          {(props.data.isPaid || props.data.isPartiallyPaid) && (
            <View style={styles.paidInfo}>
              <View style={styles.paidRow}>
                <Text style={styles.paidLabel}>Amount paid:</Text>
                <Text style={styles.paidValue}>
                  {formatCurrency(props.data.paidAmount ?? 0)}
                </Text>
              </View>
              {props.data.isPartiallyPaid && balance > 0 && (
                <View style={styles.paidRow}>
                  <Text style={styles.balanceLabel}>Balance due:</Text>
                  <Text style={styles.balanceValue}>
                    {formatCurrency(balance)}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        {(props.data.bankName ||
          props.data.bankAccount ||
          props.data.bankHolder) && (
            <View style={styles.bankSection}>
              <Text style={styles.bankTitle}>Bank details for payment:</Text>
              {props.data.bankName && (
                <View style={styles.bankRow}>
                  <Text style={styles.bankLabel}>Bank:</Text>
                  <Text style={styles.bankValue}>{props.data.bankName}</Text>
                </View>
              )}
              {props.data.bankAccount && (
                <View style={styles.bankRow}>
                  <Text style={styles.bankLabel}>Account number:</Text>
                  <Text style={styles.bankValue}>{props.data.bankAccount}</Text>
                </View>
              )}
              {props.data.bankHolder && (
                <View style={styles.bankRow}>
                  <Text style={styles.bankLabel}>Name:</Text>
                  <Text style={styles.bankValue}>{props.data.bankHolder}</Text>
                </View>
              )}
            </View>
          )}

        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>Thank you for your business</Text>
          <Text
            style={styles.pageNumber}
            render={({ pageNumber, totalPages }) =>
              `Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
