import { queries as clinicQueries } from '@/lib/convex/data/clinic/queries';
import type {
  ClinicQueryOptions,
  GetClinicDentistInformationQueryParams,
  GetClinicFinancialExpensesQueryParams,
  GetClinicFinancialSummaryQueryParams
} from '@/lib/convex/data/clinic/types';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

const hooks = {
  useGetDentistInformation: (
    params?: GetClinicDentistInformationQueryParams,
    options?: ClinicQueryOptions
  ) => {
    const query = useQuery({
      ...clinicQueries.dentistInformation(params, options?.enabled),
      placeholderData: keepPreviousData,
      ...(options?.errorDisplay
        ? { meta: { errorDisplay: options.errorDisplay } }
        : {})
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetFinancialSummary: (
    params?: GetClinicFinancialSummaryQueryParams,
    options?: ClinicQueryOptions
  ) => {
    const query = useQuery({
      ...clinicQueries.financialSummary(params, options?.enabled),
      placeholderData: keepPreviousData,
      ...(options?.errorDisplay
        ? { meta: { errorDisplay: options.errorDisplay } }
        : {})
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetFinancialExpenses: (
    params?: GetClinicFinancialExpensesQueryParams,
    options?: ClinicQueryOptions
  ) => {
    const query = useQuery({
      ...clinicQueries.financialExpenses(params, options?.enabled),
      placeholderData: keepPreviousData,
      ...(options?.errorDisplay
        ? { meta: { errorDisplay: options.errorDisplay } }
        : {})
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  }
};

export const clinic = hooks;
