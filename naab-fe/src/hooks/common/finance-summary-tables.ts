import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type {
  ColumnSortMapping,
  SortOrder,
  TableSortParams
} from '@/hooks/common/sorting';

type FinanceDentistSortBy =
  | 'dentistName'
  | 'commissionRate'
  | 'visitCount'
  | 'totalEarnings';

type FinanceTransactionSortBy =
  | 'invoiceNumber'
  | 'totalAmount'
  | 'clinicShare'
  | 'dentistShare'
  | 'receivedAt';

interface FinanceSummaryQueryParams<
  TDentistSortBy extends string,
  TTransactionSortBy extends string
> {
  search?: string;
  filter?: string;
  dentistSortBy?: TDentistSortBy;
  dentistSortOrder?: SortOrder;
  transactionSortBy?: TTransactionSortBy;
  transactionSortOrder?: SortOrder;
}

export const FINANCE_DENTIST_SORT_MAPPING: ColumnSortMapping<FinanceDentistSortBy> =
  {
    dentistName: 'dentistName',
    commissionRate: { field: 'commissionRate', type: 'number' },
    procedureCount: { field: 'visitCount', type: 'number' },
    totalEarnings: { field: 'totalEarnings', type: 'number' }
  };

export const FINANCE_TRANSACTION_SORT_MAPPING: ColumnSortMapping<FinanceTransactionSortBy> =
  {
    invoiceNumber: 'invoiceNumber',
    totalAmount: { field: 'totalAmount', type: 'number' },
    clinicShare: { field: 'clinicShare', type: 'number' },
    dentistShare: { field: 'dentistShare', type: 'number' },
    receivedAt: { field: 'receivedAt', type: 'date' }
  };

export function buildFinanceSummaryQueryParams<
  TDentistSortBy extends string,
  TTransactionSortBy extends string
>(options: {
  isDentistTabActive: boolean;
  dentistSearch: string;
  transactionSearch: string;
  dentistFilter?: string;
  transactionFilter?: string;
  dentistSortParams: TableSortParams<TDentistSortBy>;
  transactionSortParams: TableSortParams<TTransactionSortBy>;
}): FinanceSummaryQueryParams<TDentistSortBy, TTransactionSortBy> | undefined {
  const search = options.isDentistTabActive
    ? options.dentistSearch
    : options.transactionSearch;
  const filter = options.isDentistTabActive
    ? options.dentistFilter
    : options.transactionFilter;

  const params: FinanceSummaryQueryParams<
    TDentistSortBy,
    TTransactionSortBy
  > = {};

  if (search) {
    params.search = search;
  }
  if (filter) {
    params.filter = filter;
  }
  if (options.dentistSortParams.sortBy) {
    params.dentistSortBy = options.dentistSortParams.sortBy;
    params.dentistSortOrder = options.dentistSortParams.sortOrder;
  }
  if (options.transactionSortParams.sortBy) {
    params.transactionSortBy = options.transactionSortParams.sortBy;
    params.transactionSortOrder = options.transactionSortParams.sortOrder;
  }

  return Object.keys(params).length > 0 ? params : undefined;
}

type FinanceDataTablePageLabels = NonNullable<
  DataTablePageProps<unknown, unknown>['labels']
>;

export function buildFinanceDataTableProps<TData, TValue>(options: {
  tableId: string;
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  isSourceEmpty: boolean;
  isError: boolean;
  onRetry: () => void;
  isLoading: boolean;
  isFetching: boolean;
  labels: FinanceDataTablePageLabels;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  columnSortMapping: ColumnSortMapping;
  onSortingChange: (sorting: SortingState) => void;
}): DataTablePageProps<TData, unknown> {
  return {
    tableId: options.tableId,
    columns: options.columns,
    data: options.data,
    isSourceEmpty: options.isSourceEmpty,
    isError: options.isError,
    onRetry: options.onRetry,
    isLoading: options.isLoading,
    isFetching: options.isFetching,
    labels: options.labels,
    advancedFilters: options.advancedFilters,
    onSearchChange: options.onSearchChange,
    columnSortMapping: options.columnSortMapping,
    onSortingChange: options.onSortingChange
  };
}
