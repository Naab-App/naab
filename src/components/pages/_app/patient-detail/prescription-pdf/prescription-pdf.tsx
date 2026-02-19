import type { PrescriptionMedicationResponse } from '@/api/prescriptions/types';
import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View
} from '@react-pdf/renderer';
import { formatDateLong } from '@/utils/common/date-format';

const MAX_CLINIC_NAME_LENGTH = 30;

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;

  return `${text.slice(0, maxLength).trimEnd()}...`;
}

let arePrescriptionFontsRegistered = false;

export function registerPrescriptionFonts() {
  if (arePrescriptionFontsRegistered) {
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
  arePrescriptionFontsRegistered = true;
}

export interface PrescriptionPDFData {
  patientName: string;
  patientPhone?: string | null;
  patientAge?: number | null;
  patientGender?: string | null;
  dentistName: string;
  clinicName: string;
  clinicLogo?: string | null;
  clinicalDiagnosis?: string | null;
  notes?: string | null;
  status: string;
  medications: PrescriptionMedicationResponse[];
  prescriptionDate: Date;
}

const CLINIC_LOGO_SIZE = 56;
const styles = StyleSheet.create({
  page: {
    fontFamily: 'Tajawal',
    fontSize: 10,
    padding: 40,
    paddingBottom: 60,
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
  infoColumnFirst: {
    paddingLeft: 0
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
    paddingVertical: 6
  },
  tableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#cccccc'
  },
  colNum: {
    width: '6%',
    textAlign: 'center'
  },
  colDrug: {
    width: '22%'
  },
  colDosage: {
    width: '14%'
  },
  colRoute: {
    width: '12%'
  },
  colFrequency: {
    width: '16%'
  },
  colDuration: {
    width: '12%'
  },
  colInstructions: {
    width: '18%'
  },
  cellText: {
    fontSize: 9,
    color: '#000000'
  },
  cellTextBold: {
    fontSize: 9,
    fontWeight: 500,
    color: '#000000'
  },
  cellTextMuted: {
    fontSize: 9,
    color: '#666666'
  },
  numText: {
    fontSize: 9,
    fontWeight: 700,
    color: '#000000'
  },
  notesSection: {
    marginBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#cccccc',
    paddingTop: 10
  },
  notesLabel: {
    fontSize: 10,
    fontWeight: 700,
    color: '#000000',
    marginBottom: 6
  },
  notesText: {
    fontSize: 9,
    color: '#333333',
    lineHeight: 1.5
  },
  footer: {
    position: 'absolute',
    bottom: 40,
    left: 40,
    right: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end'
  },
  signatureBlock: {
    alignItems: 'center',
    width: 200
  },
  signatureLine: {
    width: '100%',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
    marginBottom: 6
  },
  signatureLabel: {
    fontSize: 9,
    color: '#666666'
  },
  footerNote: {
    fontSize: 7,
    color: '#666666',
    maxWidth: 200
  },
});

function formatPrescriptionDate(date: Date): string {
  return formatDateLong('en', date);
}

function getPatientInfoLine(
  age?: number | null,
  gender?: string | null
): string {
  const parts: string[] = [];
  if (age) {
    parts.push(`${String(age)} yrs`);
  }
  if (gender) {
    parts.push(gender.charAt(0).toUpperCase() + gender.slice(1));
  }

  return parts.join(' / ');
}

interface PrescriptionPDFProps {
  data: PrescriptionPDFData;
}

export function PrescriptionPDF(props: PrescriptionPDFProps) {
  const patientInfo = getPatientInfoLine(
    props.data.patientAge,
    props.data.patientGender
  );
  const medicationCount = props.data.medications.length;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerLabel}>Document Type</Text>
            <Text style={styles.headerValue}>Prescription</Text>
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
              {formatPrescriptionDate(props.data.prescriptionDate)}
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoSection}>
          <View style={[styles.infoColumn, styles.infoColumnFirst]}>
            <Text style={styles.infoLabel}>Patient</Text>
            <Text style={styles.infoTextBold}>{props.data.patientName}</Text>
            {patientInfo ? (
              <Text style={styles.infoText}>{patientInfo}</Text>
            ) : null}
            {props.data.patientPhone ? (
              <Text style={styles.infoText}>{props.data.patientPhone}</Text>
            ) : null}
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.infoLabel}>Prescribing Dentist</Text>
            <Text style={styles.infoTextBold}>
              {props.data.dentistName || '\u2014'}
            </Text>
            <Text style={styles.infoText}>
              {medicationCount === 1
                ? '1 medication'
                : `${String(medicationCount)} medications`}
            </Text>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.infoLabel}>Clinical Diagnosis</Text>
            <Text style={styles.infoText}>
              {props.data.clinicalDiagnosis || '\u2014'}
            </Text>
          </View>
        </View>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.colNum]}>#</Text>
            <Text style={[styles.tableHeaderText, styles.colDrug]}>
              Drug Name
            </Text>
            <Text style={[styles.tableHeaderText, styles.colDosage]}>
              Dosage
            </Text>
            <Text style={[styles.tableHeaderText, styles.colRoute]}>
              Route
            </Text>
            <Text style={[styles.tableHeaderText, styles.colFrequency]}>
              Frequency
            </Text>
            <Text style={[styles.tableHeaderText, styles.colDuration]}>
              Duration
            </Text>
            <Text style={[styles.tableHeaderText, styles.colInstructions]}>
              Instructions
            </Text>
          </View>
          {props.data.medications.map((medication, index) => (
            <View
              key={medication.id}
              style={
                index < props.data.medications.length - 1
                  ? [styles.tableRow, styles.tableRowBorder]
                  : styles.tableRow
              }
            >
              <View style={styles.colNum}>
                <Text style={styles.numText}>{String(index + 1)}</Text>
              </View>
              <View style={styles.colDrug}>
                <Text style={styles.cellTextBold}>{medication.drugName}</Text>
              </View>
              <View style={styles.colDosage}>
                <Text style={styles.cellText}>
                  {medication.dosage || '\u2014'}
                </Text>
              </View>
              <View style={styles.colRoute}>
                <Text style={styles.cellText}>
                  {medication.route || '\u2014'}
                </Text>
              </View>
              <View style={styles.colFrequency}>
                <Text style={styles.cellText}>
                  {medication.frequency || '\u2014'}
                </Text>
              </View>
              <View style={styles.colDuration}>
                <Text style={styles.cellText}>
                  {medication.duration || '\u2014'}
                </Text>
              </View>
              <View style={styles.colInstructions}>
                <Text style={styles.cellTextMuted}>
                  {medication.specialInstructions || '\u2014'}
                </Text>
              </View>
            </View>
          ))}
        </View>
        {props.data.notes ? (
          <View style={styles.notesSection}>
            <Text style={styles.notesLabel}>Additional Notes</Text>
            <Text style={styles.notesText}>{props.data.notes}</Text>
          </View>
        ) : null}
        <View style={styles.footer}>
          <Text style={styles.footerNote}>
            This prescription is valid for the date indicated. Please consult
            your dentist for any changes.
          </Text>
          <View style={styles.signatureBlock}>
            <View style={styles.signatureLine} />
            <Text style={styles.signatureLabel}>Prescribing Dentist</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
