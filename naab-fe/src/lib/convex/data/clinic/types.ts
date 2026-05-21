import type { QueryErrorDisplayMode } from '@/lib/convex/client';
import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

type ClinicDentistInformationResponse = FunctionReturnType<
  typeof api.clinicOverview.getDentistInformation
>;
export type ClinicFinancialSummaryResponse = FunctionReturnType<
  typeof api.clinicOverview.getFinancialSummary
>;
export type DentistEarning =
  ClinicDentistInformationResponse['byDentist'][number];
export type RecentTransaction =
  ClinicFinancialSummaryResponse['recentTransactions'][number];

export type GetClinicDentistInformationQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.clinicOverview.getDentistInformation>
>;
export type GetClinicFinancialSummaryQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.clinicOverview.getFinancialSummary>
>;
export type DentistSortBy = NonNullable<
  GetClinicDentistInformationQueryParams['dentistSortBy']
>;
export type TransactionSortBy = NonNullable<
  GetClinicFinancialSummaryQueryParams['transactionSortBy']
>;

type ExpenseListResponse = FunctionReturnType<
  typeof api.clinicOverview.listFinancialExpenses
>;
export type Expense = ExpenseListResponse['data'][number];

export type GetClinicFinancialExpensesQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.clinicOverview.listFinancialExpenses>
>;
export type ExpenseSortBy = NonNullable<
  GetClinicFinancialExpensesQueryParams['sortBy']
>;

export interface ClinicQueryOptions {
  enabled?: boolean;
  errorDisplay?: QueryErrorDisplayMode;
}
