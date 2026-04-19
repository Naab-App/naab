import type { QueryClient } from '@tanstack/react-query';
import { treasuryKeys } from './keys';
import type { TreasuryBalanceResponse, TreasurySummaryResponse } from './types';
import { parseNumeric } from '@/utils/common/currency';

export function invalidateTreasuryQueries(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: treasuryKeys.all });
}

export interface TreasuryOptimisticContext {
  previousBalanceQueries: Map<string, TreasuryBalanceResponse>;
  previousSummaryQueries: Map<string, TreasurySummaryResponse>;
}

export function saveTreasuryQueries(
  queryClient: QueryClient
): TreasuryOptimisticContext {
  const balanceQueries = queryClient.getQueriesData<TreasuryBalanceResponse>({
    queryKey: [...treasuryKeys.all, 'balance']
  });

  const summaryQueries = queryClient.getQueriesData<TreasurySummaryResponse>({
    queryKey: [...treasuryKeys.all, 'summary']
  });

  return {
    previousBalanceQueries: new Map(
      balanceQueries
        .filter(([, data]) => data !== undefined)
        .map(([key, data]) => [
          JSON.stringify(key),
          data as TreasuryBalanceResponse
        ])
    ),
    previousSummaryQueries: new Map(
      summaryQueries
        .filter(([, data]) => data !== undefined)
        .map(([key, data]) => [
          JSON.stringify(key),
          data as TreasurySummaryResponse
        ])
    )
  };
}

export function restoreTreasuryQueries(
  queryClient: QueryClient,
  context: TreasuryOptimisticContext | undefined
): void {
  if (!context) return;

  for (const [keyStr, data] of context.previousBalanceQueries) {
    queryClient.setQueryData(JSON.parse(keyStr), data);
  }

  for (const [keyStr, data] of context.previousSummaryQueries) {
    queryClient.setQueryData(JSON.parse(keyStr), data);
  }
}

export function optimisticallyAdjustTreasuryTotals(
  queryClient: QueryClient,
  paymentAmount: number,
  commissionRate: number
): void {
  const dentistShare =
    Math.round(((paymentAmount * commissionRate) / 100) * 100) / 100;
  const clinicShare = Math.round((paymentAmount - dentistShare) * 100) / 100;

  queryClient.setQueriesData<TreasuryBalanceResponse>(
    { queryKey: [...treasuryKeys.all, 'balance'] },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        totalRevenue: String(parseNumeric(old.totalRevenue) + paymentAmount),
        clinicRevenue: String(parseNumeric(old.clinicRevenue) + clinicShare),
        dentistPayouts: String(parseNumeric(old.dentistPayouts) + dentistShare),
        netClinicRevenue: String(
          parseNumeric(old.netClinicRevenue) + clinicShare
        )
      };
    }
  );

  queryClient.setQueriesData<TreasurySummaryResponse>(
    { queryKey: [...treasuryKeys.all, 'summary'] },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        totalRevenue: String(parseNumeric(old.totalRevenue) + paymentAmount),
        clinicRevenue: String(parseNumeric(old.clinicRevenue) + clinicShare),
        dentistPayouts: String(parseNumeric(old.dentistPayouts) + dentistShare),
        netClinicRevenue: String(
          parseNumeric(old.netClinicRevenue) + clinicShare
        )
      };
    }
  );
}

export function optimisticallyReduceTreasuryTotals(
  queryClient: QueryClient,
  paymentAmount: number,
  commissionRate: number
): void {
  const dentistShare =
    Math.round(((paymentAmount * commissionRate) / 100) * 100) / 100;
  const clinicShare = Math.round((paymentAmount - dentistShare) * 100) / 100;

  queryClient.setQueriesData<TreasuryBalanceResponse>(
    { queryKey: [...treasuryKeys.all, 'balance'] },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        totalRevenue: String(
          Math.max(0, parseNumeric(old.totalRevenue) - paymentAmount)
        ),
        clinicRevenue: String(
          Math.max(0, parseNumeric(old.clinicRevenue) - clinicShare)
        ),
        dentistPayouts: String(
          Math.max(0, parseNumeric(old.dentistPayouts) - dentistShare)
        ),
        netClinicRevenue: String(
          parseNumeric(old.netClinicRevenue) - clinicShare
        )
      };
    }
  );

  queryClient.setQueriesData<TreasurySummaryResponse>(
    { queryKey: [...treasuryKeys.all, 'summary'] },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        totalRevenue: String(
          Math.max(0, parseNumeric(old.totalRevenue) - paymentAmount)
        ),
        clinicRevenue: String(
          Math.max(0, parseNumeric(old.clinicRevenue) - clinicShare)
        ),
        dentistPayouts: String(
          Math.max(0, parseNumeric(old.dentistPayouts) - dentistShare)
        ),
        netClinicRevenue: String(
          parseNumeric(old.netClinicRevenue) - clinicShare
        )
      };
    }
  );
}

export function optimisticallyUpdateDentistCommission(
  queryClient: QueryClient,
  dentistId: string,
  newCommissionRate: number
): void {
  queryClient.setQueriesData<TreasurySummaryResponse>(
    { queryKey: [...treasuryKeys.all, 'summary'] },
    (old) => {
      if (!old) return old;

      const updatedByDentist = old.byDentist.map((dentist) => {
        if (dentist.dentistId !== dentistId) return dentist;

        return {
          ...dentist,
          commissionRate: newCommissionRate
        };
      });

      return {
        ...old,
        byDentist: updatedByDentist
      };
    }
  );
}
