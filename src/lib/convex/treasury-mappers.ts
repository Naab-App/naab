import type { ConvexTreasurySummary } from '@/lib/convex/api';
import type {
  TreasuryQueryParams,
  TreasurySummaryResponse
} from '@/lib/convex/api-types';

export function mapConvexTreasurySummaryToResponse(
  raw: ConvexTreasurySummary
): TreasurySummaryResponse {
  return {
    totalRevenue: raw.totalRevenue,
    clinicRevenue: raw.clinicRevenue,
    dentistPayouts: raw.dentistPayouts,
    totalExpenses: raw.totalExpenses,
    netClinicRevenue: raw.netClinicRevenue,
    byDentist: raw.byDentist.map((d) => ({
      dentistId: d.dentistId,
      dentistName: d.dentistName,
      commissionRate: d.commissionRate,
      totalEarnings: d.totalEarnings,
      procedureCount: d.procedureCount
    })),
    recentTransactions: raw.recentTransactions.map((t) => ({
      paymentId: t.paymentId,
      invoiceId: t.invoiceId,
      invoiceNumber: t.invoiceNumber,
      patientName: t.patientName,
      totalAmount: t.totalAmount,
      clinicShare: t.clinicShare,
      dentistShare: t.dentistShare,
      receivedAt: t.receivedAt
    }))
  };
}

/** Convex `getSummary` args; omits undefined keys for a stable query identity. */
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
