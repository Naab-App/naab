import { apiClient } from '@/api/openapi-instance';

import type {
  TreasuryBalanceResponse,
  TreasuryQueryParams,
  TreasurySummaryResponse
} from './types';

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
  const response = await apiClient.GET('/api/v1/treasury/summary', {
    params: { query: params }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get treasury summary');
  }

  return {
    ...response.data,
    byDentist: response.data.byDentist.map((dentist) => ({
      ...dentist,
      procedureCount: dentist.visitCount
    }))
  };
}

export const functions = {
  getTreasuryBalance: getTreasuryBalanceFn,
  getTreasurySummary: getTreasurySummaryFn
};

export { getTreasuryBalanceFn, getTreasurySummaryFn };
