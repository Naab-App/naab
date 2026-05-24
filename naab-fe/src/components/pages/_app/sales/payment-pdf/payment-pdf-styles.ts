import { StyleSheet } from '@react-pdf/renderer';

const CLINIC_LOGO_SIZE = 56;

export function createPaymentPdfStyles(isRtl: boolean) {
  const dir = isRtl ? 'rtl' : 'ltr';
  const rowDirection = isRtl ? ('row-reverse' as const) : ('row' as const);
  const startAlign = isRtl ? ('right' as const) : ('left' as const);
  const endAlign = isRtl ? ('left' as const) : ('right' as const);
  const flexStart = isRtl ? ('flex-end' as const) : ('flex-start' as const);
  const flexEnd = isRtl ? ('flex-start' as const) : ('flex-end' as const);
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

  return StyleSheet.create({
    page: {
      fontFamily: 'Tajawal',
      fontSize: 10,
      padding: 40,
      backgroundColor: '#ffffff',
      color: '#000000',
      direction: dir
    },
    textDirection: {
      direction: dir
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
      textAlign: 'center',
      color: '#000000',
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
      textAlign: startAlign
    },
    headerValue: {
      fontSize: 11,
      color: '#000000',
      textAlign: startAlign,
      marginTop: 2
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
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 0,
      minWidth: 0,
      ...(isRtl ? { paddingRight: 16 } : { paddingLeft: 16 })
    },
    infoColumnBorder: sectionBorder,
    sectionLabel: {
      fontSize: 10,
      fontWeight: 700,
      color: '#000000',
      textAlign: startAlign,
      marginBottom: 8
    },
    textStrong: {
      fontSize: 10,
      fontWeight: 500,
      color: '#000000',
      textAlign: startAlign,
      marginBottom: 2
    },
    textStrongInline: {
      fontSize: 9,
      color: '#333333',
      marginBottom: 0
    },
    infoInvoiceNumberRow: {
      width: '100%'
    },
    invoiceNumberText: {
      width: '100%',
      textAlign: startAlign,
      flexShrink: 1
    },
    invoiceNumberValue: {
      direction: 'ltr'
    },
    summarySection: {
      marginTop: 32,
      width: '100%',
      alignItems: 'flex-end'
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
      textAlign: startAlign,
      maxWidth: '58%',
      ...(isRtl ? { marginLeft: 16 } : { marginRight: 16 }),
      flexShrink: 1
    },
    summaryValue: {
      fontSize: 10,
      color: '#000000',
      textAlign: endAlign,
      flexShrink: 0,
      minWidth: 72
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
      textAlign: startAlign,
      maxWidth: '58%',
      ...(isRtl ? { marginLeft: 16 } : { marginRight: 16 }),
      flexShrink: 1
    },
    totalValue: {
      fontSize: 14,
      fontWeight: 700,
      color: '#000000',
      textAlign: endAlign,
      flexShrink: 0,
      minWidth: 72
    },
    notesSection: {
      marginBottom: 24,
      borderTopWidth: 1,
      borderTopColor: '#d4d4d8',
      paddingTop: 12
    },
    notesText: {
      fontSize: 9,
      color: '#333333',
      lineHeight: 1.5,
      textAlign: startAlign
    }
  });
}
