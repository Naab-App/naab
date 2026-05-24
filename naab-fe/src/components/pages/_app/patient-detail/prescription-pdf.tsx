import type { PrescriptionPDFData } from '@/@types/pages/_app/patient-detail/prescription-pdf/prescription-pdf';
import { getDirection, resolveLocale } from '@/integrations/i18n/config';
import { Document, Image, Page, StyleSheet, View } from '@react-pdf/renderer';
import { PdfTruncateText as Text } from '@/components/common/pdf-truncate-text';
import { formatDateLongDayFirst } from '@/utils/common/date-format';
import { truncatePdfText } from '@/utils/common/pdf';

export type { PrescriptionPDFData } from '@/@types/pages/_app/patient-detail/prescription-pdf/prescription-pdf';

const FALLBACK_VALUE = '\u2014';
const MAX_CLINIC_NAME_LENGTH = 30;
const CLINIC_LOGO_SIZE = 56;

type PrescriptionMedication = PrescriptionPDFData['medications'][number];

function createPrescriptionPdfStyles(isRtl: boolean) {
  const direction = isRtl ? ('rtl' as const) : ('ltr' as const);
  const rowDirection = isRtl ? ('row-reverse' as const) : ('row' as const);
  const textStart = isRtl ? ('right' as const) : ('left' as const);
  const flexStart = isRtl ? ('flex-end' as const) : ('flex-start' as const);
  const flexEnd = isRtl ? ('flex-start' as const) : ('flex-end' as const);
  const infoColumnBorder = isRtl
    ? {
        borderRightWidth: 1,
        borderRightColor: '#cccccc',
        paddingRight: 16
      }
    : {
        borderLeftWidth: 1,
        borderLeftColor: '#cccccc',
        paddingLeft: 16
      };

  return StyleSheet.create({
    page: {
      fontFamily: 'Tajawal',
      fontSize: 10,
      padding: 40,
      paddingBottom: 60,
      backgroundColor: '#ffffff',
      color: '#000000',
      direction
    },
    textDirection: {
      direction
    },
    header: {
      flexDirection: rowDirection,
      alignItems: 'center',
      marginBottom: 16
    },
    headerStart: {
      flex: 1,
      alignItems: flexStart
    },
    headerCenter: {
      alignItems: 'center',
      paddingHorizontal: 16,
      maxWidth: 200,
      overflow: 'hidden'
    },
    headerEnd: {
      flex: 1,
      alignItems: flexEnd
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
      color: '#666666',
      textAlign: textStart
    },
    headerValue: {
      fontSize: 11,
      color: '#000000',
      marginTop: 2,
      textAlign: textStart
    },
    divider: {
      height: 3,
      backgroundColor: '#000000',
      marginBottom: 24
    },
    infoSection: {
      flexDirection: rowDirection,
      justifyContent: 'space-between',
      marginBottom: 24
    },
    infoColumn: {
      width: '32%',
      ...(isRtl ? { paddingRight: 16 } : { paddingLeft: 16 })
    },
    infoColumnFirst: {
      ...(isRtl ? { paddingRight: 0 } : { paddingLeft: 0 })
    },
    infoColumnBorder: infoColumnBorder,
    infoLabel: {
      fontSize: 10,
      fontWeight: 700,
      color: '#000000',
      marginBottom: 8,
      textAlign: textStart
    },
    infoText: {
      fontSize: 9,
      color: '#333333',
      marginBottom: 2,
      textAlign: textStart
    },
    infoTextBold: {
      fontSize: 10,
      fontWeight: 500,
      color: '#000000',
      marginBottom: 2,
      textAlign: textStart
    },
    table: {
      marginBottom: 24,
      borderTopWidth: 1,
      borderTopColor: '#000000',
      paddingTop: 10
    },
    tableHeader: {
      flexDirection: rowDirection,
      borderBottomWidth: 1,
      borderBottomColor: '#000000',
      paddingBottom: 8,
      marginBottom: 8
    },
    tableHeaderText: {
      fontSize: 10,
      fontWeight: 700,
      color: '#000000',
      textAlign: textStart
    },
    tableRow: {
      flexDirection: rowDirection,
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
      color: '#000000',
      textAlign: textStart
    },
    cellTextBold: {
      fontSize: 9,
      fontWeight: 500,
      color: '#000000',
      textAlign: textStart
    },
    cellTextMuted: {
      fontSize: 9,
      color: '#666666',
      textAlign: textStart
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
      marginBottom: 6,
      textAlign: textStart
    },
    notesText: {
      fontSize: 9,
      color: '#333333',
      lineHeight: 1.5,
      textAlign: textStart
    },
    footer: {
      position: 'absolute',
      bottom: 40,
      left: 40,
      right: 40,
      flexDirection: rowDirection,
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
      color: '#666666',
      textAlign: textStart
    },
    footerNote: {
      fontSize: 7,
      color: '#666666',
      maxWidth: 200,
      textAlign: textStart
    }
  });
}

type PrescriptionPdfStyleKey = keyof ReturnType<typeof createPrescriptionPdfStyles>;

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
  const resolvedLocale = resolveLocale(props.data.language);
  const isRtl = getDirection(resolvedLocale) === 'rtl';
  const styles = createPrescriptionPdfStyles(isRtl);
  const td = styles.textDirection;
  const patientInfo = props.data.patientInfo ?? '';
  const medicationCount = props.data.medications.length;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerStart}>
            <Text style={[styles.headerLabel, td]}>
              {props.data.labels.documentType}
            </Text>
            <Text style={[styles.headerValue, td]}>
              {props.data.labels.prescription}
            </Text>
          </View>
          <View style={styles.headerCenter}>
            {props.data.clinicLogo ? (
              <Image src={props.data.clinicLogo} style={styles.logoImage} />
            ) : (
              <Text style={[styles.clinicName, td]}>
                {truncatePdfText(
                  props.data.clinicName,
                  MAX_CLINIC_NAME_LENGTH
                )}
              </Text>
            )}
          </View>
          <View style={styles.headerEnd}>
            <Text style={[styles.headerLabel, td]}>
              {props.data.labels.issueDate}
            </Text>
            <Text style={[styles.headerValue, td]}>
              {formatPrescriptionDate(
                props.data.language,
                props.data.prescriptionDate
              )}
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoSection}>
          <View style={[styles.infoColumn, styles.infoColumnFirst]}>
            <Text style={[styles.infoLabel, td]}>
              {props.data.labels.patient}
            </Text>
            <Text style={[styles.infoTextBold, td]}>
              {props.data.patientName}
            </Text>
            {patientInfo ? (
              <Text style={[styles.infoText, td]}>{patientInfo}</Text>
            ) : null}
            {props.data.patientPhone ? (
              <Text style={[styles.infoText, td]}>
                {props.data.patientPhone}
              </Text>
            ) : null}
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={[styles.infoLabel, td]}>
              {props.data.labels.prescribingDentist}
            </Text>
            <Text style={[styles.infoTextBold, td]}>
              {props.data.dentistName || FALLBACK_VALUE}
            </Text>
            <Text style={[styles.infoText, td]}>
              {props.data.medicationCountLabel}
            </Text>
          </View>
          <View style={[styles.infoColumn, styles.infoColumnBorder]}>
            <Text style={[styles.infoLabel, td]}>
              {props.data.labels.clinicalDiagnosis}
            </Text>
            <Text style={[styles.infoText, td]}>
              {props.data.clinicalDiagnosis || FALLBACK_VALUE}
            </Text>
          </View>
        </View>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            {PRESCRIPTION_TABLE_HEADERS.map(([labelKey, columnStyle]) => (
              <Text
                key={labelKey}
                style={[styles.tableHeaderText, styles[columnStyle], td]}
              >
                {props.data.labels[labelKey]}
              </Text>
            ))}
          </View>
          {props.data.medications.map((medication, index) => (
            <View
              key={medication.id}
              style={
                index < medicationCount - 1
                  ? [styles.tableRow, styles.tableRowBorder]
                  : styles.tableRow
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
        {props.data.notes ? (
          <View style={styles.notesSection}>
            <Text style={[styles.notesLabel, td]}>
              {props.data.labels.additionalNotes}
            </Text>
            <Text style={[styles.notesText, td]}>{props.data.notes}</Text>
          </View>
        ) : null}
        <View style={styles.footer}>
          <Text style={[styles.footerNote, td]}>
            {props.data.labels.footerNote}
          </Text>
          <View style={styles.signatureBlock}>
            <View style={styles.signatureLine} />
            <Text style={[styles.signatureLabel, td]}>
              {props.data.labels.signatureLabel}
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
