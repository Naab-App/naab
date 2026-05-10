import type { PrescriptionPDFData } from '@/@types/pages/_app/patient-detail/prescription-pdf/prescription-pdf';
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View
} from '@react-pdf/renderer';
import { formatDateLong } from '@/utils/common/date-format';
import { registerTajawalFonts, truncatePdfText } from '@/utils/common/pdf';

export type { PrescriptionPDFData } from '@/@types/pages/_app/patient-detail/prescription-pdf/prescription-pdf';
export { registerTajawalFonts as registerPrescriptionFonts };

const FALLBACK_VALUE = '\u2014';
const MAX_CLINIC_NAME_LENGTH = 30;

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
  }
});

type PrescriptionMedication = PrescriptionPDFData['medications'][number];
type PrescriptionPdfStyleKey = keyof typeof styles;

const PRESCRIPTION_TABLE_HEADERS = [
  ['#', 'colNum'],
  ['Drug Name', 'colDrug'],
  ['Dosage', 'colDosage'],
  ['Route', 'colRoute'],
  ['Frequency', 'colFrequency'],
  ['Duration', 'colDuration'],
  ['Instructions', 'colInstructions']
] as const satisfies readonly [string, PrescriptionPdfStyleKey][];

const PRESCRIPTION_MEDICATION_CELLS = [
  {
    columnStyle: 'colDrug',
    textStyle: 'cellTextBold',
    getValue: (medication: PrescriptionMedication) => medication.drugName
  },
  {
    columnStyle: 'colDosage',
    textStyle: 'cellText',
    getValue: (medication: PrescriptionMedication) =>
      medication.dosage || FALLBACK_VALUE
  },
  {
    columnStyle: 'colRoute',
    textStyle: 'cellText',
    getValue: (medication: PrescriptionMedication) =>
      medication.route || FALLBACK_VALUE
  },
  {
    columnStyle: 'colFrequency',
    textStyle: 'cellText',
    getValue: (medication: PrescriptionMedication) =>
      medication.frequency || FALLBACK_VALUE
  },
  {
    columnStyle: 'colDuration',
    textStyle: 'cellText',
    getValue: (medication: PrescriptionMedication) =>
      medication.duration || FALLBACK_VALUE
  },
  {
    columnStyle: 'colInstructions',
    textStyle: 'cellTextMuted',
    getValue: (medication: PrescriptionMedication) =>
      medication.specialInstructions || FALLBACK_VALUE
  }
] as const satisfies readonly {
  columnStyle: PrescriptionPdfStyleKey;
  textStyle: PrescriptionPdfStyleKey;
  getValue: (medication: PrescriptionMedication) => string;
}[];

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
  const { data } = props;
  const patientInfo = getPatientInfoLine(data.patientAge, data.patientGender);
  const medicationCount = data.medications.length;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerLabel}>Document Type</Text>
            <Text style={styles.headerValue}>Prescription</Text>
          </View>
          <View style={styles.headerCenter}>
            {data.clinicLogo ? (
              <Image src={data.clinicLogo} style={styles.logoImage} />
            ) : (
              <Text style={styles.clinicName}>
                {truncatePdfText(data.clinicName, MAX_CLINIC_NAME_LENGTH)}
              </Text>
            )}
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.headerLabel}>Issue Date</Text>
            <Text style={styles.headerValue}>
              {formatPrescriptionDate(data.prescriptionDate)}
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoSection}>
          <View style={[styles.infoColumn, styles.infoColumnFirst]}>
            <Text style={styles.infoLabel}>Patient</Text>
            <Text style={styles.infoTextBold}>{data.patientName}</Text>
            {patientInfo ? (
              <Text style={styles.infoText}>{patientInfo}</Text>
            ) : null}
            {data.patientPhone ? (
              <Text style={styles.infoText}>{data.patientPhone}</Text>
            ) : null}
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={styles.infoLabel}>Prescribing Dentist</Text>
            <Text style={styles.infoTextBold}>
              {data.dentistName || FALLBACK_VALUE}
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
              {data.clinicalDiagnosis || FALLBACK_VALUE}
            </Text>
          </View>
        </View>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            {PRESCRIPTION_TABLE_HEADERS.map(([label, columnStyle]) => (
              <Text
                key={label}
                style={[styles.tableHeaderText, styles[columnStyle]]}
              >
                {label}
              </Text>
            ))}
          </View>
          {data.medications.map((medication, index) => (
            <View
              key={medication.id}
              style={
                index < medicationCount - 1
                  ? [styles.tableRow, styles.tableRowBorder]
                  : styles.tableRow
              }
            >
              <View style={styles.colNum}>
                <Text style={styles.numText}>{String(index + 1)}</Text>
              </View>
              {PRESCRIPTION_MEDICATION_CELLS.map(
                ({ columnStyle, textStyle, getValue }) => (
                  <View key={columnStyle} style={styles[columnStyle]}>
                    <Text style={styles[textStyle]}>
                      {getValue(medication)}
                    </Text>
                  </View>
                )
              )}
            </View>
          ))}
        </View>
        {data.notes ? (
          <View style={styles.notesSection}>
            <Text style={styles.notesLabel}>Additional Notes</Text>
            <Text style={styles.notesText}>{data.notes}</Text>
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
