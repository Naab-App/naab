import type { PrescriptionPDFData } from '@/@types/pages/_app/patient-detail/prescription-pdf/prescription-pdf';
import { getDirection, resolveLocale } from '@/integrations/i18n/config';
import { Document, Image, Page, StyleSheet, View } from '@react-pdf/renderer';
import { PdfTruncateText as Text } from '@/components/common/pdf-truncate-text';
import { formatDateLongDayFirst } from '@/utils/common/date-format';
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
  textDirection: {},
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
  colDrug: {
    width: '24%'
  },
  colDosage: {
    width: '14%'
  },
  colRoute: {
    width: '14%'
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
const rtlStyles = StyleSheet.create({
  page: {
    direction: 'rtl'
  },
  text: {
    direction: 'rtl',
    textAlign: 'right'
  },
  header: {
    flexDirection: 'row-reverse'
  },
  headerLeft: {
    alignItems: 'flex-end'
  },
  headerRight: {
    alignItems: 'flex-start'
  },
  infoSection: {
    flexDirection: 'row-reverse'
  },
  infoColumn: {
    paddingLeft: 0,
    paddingRight: 16
  },
  infoColumnFirst: {
    paddingRight: 0
  },
  infoColumnBorder: {
    borderLeftWidth: 0,
    borderRightWidth: 1,
    borderRightColor: '#cccccc',
    paddingLeft: 0,
    paddingRight: 16
  },
  tableHeader: {
    flexDirection: 'row-reverse'
  },
  tableRow: {
    flexDirection: 'row-reverse'
  },
  footer: {
    flexDirection: 'row-reverse'
  },
  footerNote: {
    textAlign: 'right'
  }
});

type PrescriptionMedication = PrescriptionPDFData['medications'][number];
type PrescriptionPdfStyleKey = keyof typeof styles;

const PRESCRIPTION_TABLE_HEADERS = [
  ['drugName', 'colDrug'],
  ['dosage', 'colDosage'],
  ['route', 'colRoute'],
  ['frequency', 'colFrequency'],
  ['duration', 'colDuration'],
  ['instructions', 'colInstructions']
] as const satisfies readonly [
  keyof PrescriptionPDFData['labels'],
  PrescriptionPdfStyleKey
][];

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

function formatPrescriptionDate(language: string, date: Date): string {
  return formatDateLongDayFirst(resolveLocale(language), date);
}

interface PrescriptionPDFProps {
  data: PrescriptionPDFData;
}

export function PrescriptionPDF(props: PrescriptionPDFProps) {
  const { data } = props;
  const resolvedLocale = resolveLocale(data.language);
  const isRtl = getDirection(resolvedLocale) === 'rtl';
  const td = isRtl ? rtlStyles.text : styles.textDirection;
  const pageStyle = isRtl ? [styles.page, rtlStyles.page] : styles.page;
  const headerStyle = isRtl ? [styles.header, rtlStyles.header] : styles.header;
  const headerStartStyle = isRtl
    ? [styles.headerLeft, rtlStyles.headerLeft]
    : styles.headerLeft;
  const headerEndStyle = isRtl
    ? [styles.headerRight, rtlStyles.headerRight]
    : styles.headerRight;
  const infoSectionStyle = isRtl
    ? [styles.infoSection, rtlStyles.infoSection]
    : styles.infoSection;
  const firstInfoColumnStyle = isRtl
    ? [styles.infoColumn, styles.infoColumnFirst, rtlStyles.infoColumnFirst]
    : [styles.infoColumn, styles.infoColumnFirst];
  const borderedInfoColumnStyle = isRtl
    ? [styles.infoColumn, styles.infoColumnBorder, rtlStyles.infoColumnBorder]
    : [styles.infoColumn, styles.infoColumnBorder];
  const tableHeaderStyle = isRtl
    ? [styles.tableHeader, rtlStyles.tableHeader]
    : styles.tableHeader;
  const tableRowStyle = isRtl
    ? [styles.tableRow, rtlStyles.tableRow]
    : styles.tableRow;
  const tableRowBorderStyle = isRtl
    ? [styles.tableRow, rtlStyles.tableRow, styles.tableRowBorder]
    : [styles.tableRow, styles.tableRowBorder];
  const footerStyle = isRtl ? [styles.footer, rtlStyles.footer] : styles.footer;
  const footerNoteStyle = isRtl
    ? [styles.footerNote, rtlStyles.footerNote]
    : [styles.footerNote];
  const patientInfo = data.patientInfo ?? '';
  const medicationCount = data.medications.length;

  return (
    <Document>
      <Page size="A4" style={pageStyle}>
        <View style={headerStyle}>
          <View style={headerStartStyle}>
            <Text style={[styles.headerLabel, td]}>
              {data.labels.documentType}
            </Text>
            <Text style={[styles.headerValue, td]}>
              {data.labels.prescription}
            </Text>
          </View>
          <View style={styles.headerCenter}>
            {data.clinicLogo ? (
              <Image src={data.clinicLogo} style={styles.logoImage} />
            ) : (
              <Text style={[styles.clinicName, td]}>
                {truncatePdfText(data.clinicName, MAX_CLINIC_NAME_LENGTH)}
              </Text>
            )}
          </View>
          <View style={headerEndStyle}>
            <Text style={[styles.headerLabel, td]}>
              {data.labels.issueDate}
            </Text>
            <Text style={[styles.headerValue, td]}>
              {formatPrescriptionDate(data.language, data.prescriptionDate)}
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={infoSectionStyle}>
          <View style={firstInfoColumnStyle}>
            <Text style={[styles.infoLabel, td]}>{data.labels.patient}</Text>
            <Text style={[styles.infoTextBold, td]}>{data.patientName}</Text>
            {patientInfo ? (
              <Text style={[styles.infoText, td]}>{patientInfo}</Text>
            ) : null}
            {data.patientPhone ? (
              <Text style={[styles.infoText, td]}>{data.patientPhone}</Text>
            ) : null}
          </View>
          <View style={borderedInfoColumnStyle}>
            <Text style={[styles.infoLabel, td]}>
              {data.labels.prescribingDentist}
            </Text>
            <Text style={[styles.infoTextBold, td]}>
              {data.dentistName || FALLBACK_VALUE}
            </Text>
            <Text style={[styles.infoText, td]}>
              {data.medicationCountLabel}
            </Text>
          </View>
          <View style={borderedInfoColumnStyle}>
            <Text style={[styles.infoLabel, td]}>
              {data.labels.clinicalDiagnosis}
            </Text>
            <Text style={[styles.infoText, td]}>
              {data.clinicalDiagnosis || FALLBACK_VALUE}
            </Text>
          </View>
        </View>
        <View style={styles.table}>
          <View style={tableHeaderStyle}>
            {PRESCRIPTION_TABLE_HEADERS.map(([labelKey, columnStyle]) => (
              <Text
                key={labelKey}
                style={[styles.tableHeaderText, styles[columnStyle], td]}
              >
                {data.labels[labelKey]}
              </Text>
            ))}
          </View>
          {data.medications.map((medication, index) => (
            <View
              key={medication.id}
              style={
                index < medicationCount - 1
                  ? tableRowBorderStyle
                  : tableRowStyle
              }
            >
              {PRESCRIPTION_MEDICATION_CELLS.map(
                ({ columnStyle, textStyle, getValue }) => (
                  <View key={columnStyle} style={styles[columnStyle]}>
                    <Text style={[styles[textStyle], td]}>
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
            <Text style={[styles.notesLabel, td]}>
              {data.labels.additionalNotes}
            </Text>
            <Text style={[styles.notesText, td]}>{data.notes}</Text>
          </View>
        ) : null}
        <View style={footerStyle}>
          <Text style={[footerNoteStyle, td]}>{data.labels.footerNote}</Text>
          <View style={styles.signatureBlock}>
            <View style={styles.signatureLine} />
            <Text style={[styles.signatureLabel, td]}>
              {data.labels.signatureLabel}
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
