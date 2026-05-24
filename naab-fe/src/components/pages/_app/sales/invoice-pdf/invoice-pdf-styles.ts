import { StyleSheet } from '@react-pdf/renderer';

const CLINIC_LOGO_SIZE = 56;

export function createInvoicePdfStyles(isRtl: boolean) {
  const direction = isRtl ? ('rtl' as const) : ('ltr' as const);
  const textStart = isRtl ? ('right' as const) : ('left' as const);
  const textEnd = isRtl ? ('left' as const) : ('right' as const);
  const flexStart = isRtl ? ('flex-end' as const) : ('flex-start' as const);
  const flexEnd = isRtl ? ('flex-start' as const) : ('flex-end' as const);
  const rowDirection = isRtl ? ('row-reverse' as const) : ('row' as const);
  const columnStartPadding = isRtl
    ? { paddingRight: 16 }
    : { paddingLeft: 16 };
  const sectionBorder = isRtl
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
  const summaryLabelGap = isRtl
    ? { marginLeft: 16 }
    : { marginRight: 16 };
  const textAtStart = { textAlign: textStart };
  const textAtEnd = { textAlign: textEnd };

  return StyleSheet.create({
    page: {
      fontFamily: 'Tajawal',
      fontSize: 10,
      padding: 40,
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
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 0,
      minWidth: 0,
      alignItems: flexStart
    },
    headerCenter: {
      flexGrow: 2,
      flexShrink: 1,
      flexBasis: 0,
      minWidth: 0,
      alignItems: 'center',
      paddingHorizontal: 16
    },
    headerEnd: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 0,
      minWidth: 0,
      alignItems: flexEnd
    },
    clinicName: {
      fontSize: 16,
      fontWeight: 700,
      color: '#000000',
      textAlign: 'center',
      width: '100%'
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
      ...textAtStart
    },
    headerValue: {
      fontSize: 11,
      color: '#000000',
      marginTop: 2,
      ...textAtStart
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
      ...columnStartPadding
    },
    infoColumnBorder: sectionBorder,
    infoLabel: {
      fontSize: 10,
      fontWeight: 700,
      color: '#000000',
      marginBottom: 8,
      ...textAtStart
    },
    infoText: {
      fontSize: 9,
      color: '#333333',
      marginBottom: 2,
      ...textAtStart
    },
    infoTextBold: {
      fontSize: 10,
      fontWeight: 500,
      color: '#000000',
      marginBottom: 2,
      ...textAtStart
    },
    infoBadge: {
      alignSelf: flexStart,
      fontSize: 8,
      fontWeight: 700,
      color: '#000000',
      borderWidth: 1,
      borderColor: '#000000',
      borderRadius: 999,
      paddingVertical: 2,
      paddingHorizontal: 6,
      marginBottom: 4
    },
    table: {
      marginBottom: 24,
      borderTopWidth: 1,
      borderTopColor: '#000000',
      flexGrow: 0
    },
    tableHeader: {
      flexDirection: rowDirection,
      alignItems: 'flex-start',
      alignSelf: 'stretch',
      flexGrow: 0,
      borderBottomWidth: 1,
      borderBottomColor: '#000000',
      paddingTop: 7,
      paddingBottom: 12,
      marginBottom: 2
    },
    tableHeaderCol1: {
      width: '70%',
      flexGrow: 0,
      flexShrink: 0,
      alignSelf: 'flex-start'
    },
    tableHeaderCol2: {
      width: '30%',
      flexGrow: 0,
      flexShrink: 0,
      alignSelf: 'flex-start'
    },
    tableHeaderLabelCol1: {
      width: '100%',
      ...textAtStart
    },
    tableHeaderLabelCol2: {
      width: '100%',
      ...textAtEnd
    },
    tableHeaderText: {
      fontSize: 10,
      fontWeight: 700,
      lineHeight: 1.15,
      color: '#000000'
    },
    tableEmptyRow: {
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: '#cccccc',
      width: '100%'
    },
    tableEmptyMessage: {
      fontSize: 10,
      color: '#666666',
      textAlign: 'center',
      width: '100%'
    },
    tableRow: {
      flexDirection: rowDirection,
      paddingVertical: 8
    },
    tableRowBorder: {
      borderBottomWidth: 1,
      borderBottomColor: '#cccccc'
    },
    tableCol1: {
      width: '70%',
      ...textAtStart
    },
    tableCol2: {
      width: '30%',
      ...textAtEnd
    },
    itemName: {
      fontSize: 10,
      color: '#000000',
      ...textAtStart
    },
    tableText: {
      fontSize: 10,
      color: '#000000'
    },
    summarySection: {
      marginTop: 32,
      width: '100%',
      alignItems: flexEnd
    },
    summaryTable: {
      width: 280,
      borderTopWidth: 1,
      borderTopColor: '#000000',
      paddingTop: 14
    },
    summaryRow: {
      flexDirection: rowDirection,
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'nowrap',
      width: '100%',
      paddingBottom: 12
    },
    summaryLabel: {
      fontSize: 10,
      color: '#000000',
      maxWidth: '58%',
      ...summaryLabelGap,
      flexShrink: 1,
      ...textAtStart
    },
    summaryValue: {
      fontSize: 10,
      color: '#000000',
      flexShrink: 0,
      minWidth: 72,
      ...textAtEnd
    },
    totalRow: {
      flexDirection: rowDirection,
      justifyContent: 'space-between',
      alignItems: 'center',
      width: '100%',
      paddingTop: 12,
      borderTopWidth: 2,
      borderTopColor: '#000000'
    },
    totalLabel: {
      fontSize: 12,
      fontWeight: 700,
      color: '#000000',
      maxWidth: '58%',
      ...summaryLabelGap,
      flexShrink: 1,
      ...textAtStart
    },
    totalValue: {
      fontSize: 14,
      fontWeight: 700,
      color: '#000000',
      flexShrink: 0,
      minWidth: 72,
      ...textAtEnd
    }
  });
}
