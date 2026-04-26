import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type TreasurySummaryResponse = FunctionReturnType<
  typeof api.treasury.getSummary
>;
export type DentistEarning = TreasurySummaryResponse['byDentist'][number];
export type RecentTransaction =
  TreasurySummaryResponse['recentTransactions'][number];

export type GetTreasurySummaryQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.treasury.getSummary>
>;
export type DentistSortBy = NonNullable<
  GetTreasurySummaryQueryParams['dentistSortBy']
>;
export type TransactionSortBy = NonNullable<
  GetTreasurySummaryQueryParams['transactionSortBy']
>;

export type ExpenseListResponse = FunctionReturnType<
  typeof api.expenses.listDetailedPage
>;
export type Expense = ExpenseListResponse['data'][number];

export type GetClinicExpensesQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.expenses.listDetailedPage>
>;
export type ExpenseSortBy = NonNullable<GetClinicExpensesQueryParams['sortBy']>;

export interface ClinicQueryOptions {
  enabled?: boolean;
}
