import type { ConvexTreasurySummary } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { apiClient } from '../openapi-instance';
import type {
  TreasuryBalanceResponse,
  TreasuryQueryParams,
  TreasurySummaryResponse
} from './types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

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
export function buildTreasurySummaryConvexArgs(
  params?: TreasuryQueryParams
) {
  return {
    ...(params?.startDate !== undefined
      ? { startDate: params.startDate }
      : {}),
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

async function getTreasuryBalanceFn(
  params?: TreasuryQueryParams
): Promise<TreasuryBalanceResponse> {
  const response = await apiClient.GET('/api/v1/treasury', {
    params: { query: params }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get treasury balance');
  }

  return response.data as TreasuryBalanceResponse;
}

async function getTreasurySummaryFn(
  params?: TreasuryQueryParams
): Promise<TreasurySummaryResponse> {
  const args = buildTreasurySummaryConvexArgs(params);
  const raw: ConvexTreasurySummary = await requireConvexClient().query(
    convexApi.treasury.getSummary,
    args
  );
  return mapConvexTreasurySummaryToResponse(raw);
}

export const functions = {
  getTreasuryBalance: getTreasuryBalanceFn,
  getTreasurySummary: getTreasurySummaryFn
};

export { getTreasuryBalanceFn, getTreasurySummaryFn };
