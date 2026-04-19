import type { PrescriptionMedicationResponse } from '@/api/prescriptions/types';
import { StyleSheet } from '@react-pdf/renderer';
import { formatDateLong } from '@/utils/common/date-format';

const MAX_CLINIC_NAME_LENGTH = 30;

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;

  return `${text.slice(0, maxLength).trimEnd()}...`;
}

const arePrescriptionFontsRegistered = false;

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
  }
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
