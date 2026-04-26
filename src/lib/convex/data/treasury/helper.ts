import type {
  TreasuryQueryParams,
  TreasurySummaryResponse
} from '@/lib/convex/data/treasury/types';

export function mapConvexTreasurySummaryToResponse(
  raw: TreasurySummaryResponse
): TreasurySummaryResponse {
  return {
    totalRevenue: raw.totalRevenue,
    clinicRevenue: raw.clinicRevenue,
    dentistPayouts: raw.dentistPayouts,
    totalExpenses: raw.totalExpenses,
    netClinicRevenue: raw.netClinicRevenue,
    byDentist: raw.byDentist.map((dentist) => ({
      dentistId: dentist.dentistId,
      dentistName: dentist.dentistName,
      commissionRate: dentist.commissionRate,
      totalEarnings: dentist.totalEarnings,
      procedureCount: dentist.procedureCount
    })),
    recentTransactions: raw.recentTransactions.map((transaction) => ({
      paymentId: transaction.paymentId,
      invoiceId: transaction.invoiceId,
      invoiceNumber: transaction.invoiceNumber,
      patientName: transaction.patientName,
      totalAmount: transaction.totalAmount,
      clinicShare: transaction.clinicShare,
      dentistShare: transaction.dentistShare,
      receivedAt: transaction.receivedAt
    }))
  };
}

export function buildTreasurySummaryConvexArgs(params?: TreasuryQueryParams) {
  return {
    ...(params?.startDate !== undefined ? { startDate: params.startDate } : {}),
    ...(params?.endDate !== undefined ? { endDate: params.endDate } : {}),
    ...(params?.search !== undefined ? { search: params.search } : {}),
    ...(params?.filter !== undefined ? { filter: params.filter } : {}),
    ...(params?.dentistSortBy !== undefined
      ? { dentistSortBy: params.dentistSortBy }
      : {}),
    ...(params?.dentistSortOrder !== undefined
      ? { dentistSortOrder: params.dentistSortOrder }
      : {}),
    ...(params?.transactionSortBy !== undefined
      ? { transactionSortBy: params.transactionSortBy }
      : {}),
    ...(params?.transactionSortOrder !== undefined
      ? { transactionSortOrder: params.transactionSortOrder }
      : {})
  };
}
