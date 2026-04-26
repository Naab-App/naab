import { queries as clinicQueries } from '@/lib/convex/data/clinic/queries';
import type {
  ClinicQueryOptions,
  GetClinicExpensesQueryParams,
  GetTreasurySummaryQueryParams
} from '@/lib/convex/data/clinic/types';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

export const hooks = {
  useGetTreasurySummary: (
    params?: GetTreasurySummaryQueryParams,
    options?: ClinicQueryOptions
  ) => {
    const query = useQuery({
      ...clinicQueries.summary(params, options?.enabled),
      placeholderData: keepPreviousData
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetClinicExpenses: (
    params?: GetClinicExpensesQueryParams,
    options?: ClinicQueryOptions
  ) => {
    const query = useQuery({
      ...clinicQueries.expenses(params, options?.enabled),
      placeholderData: keepPreviousData
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  }
};

export const clinic = hooks;
export const useGetTreasurySummary = hooks.useGetTreasurySummary;
export const useGetClinicExpenses = hooks.useGetClinicExpenses;
