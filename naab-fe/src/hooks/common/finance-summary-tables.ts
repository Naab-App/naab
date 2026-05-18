import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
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

interface BuildFinanceSummaryQueryParamsOptions<
  TDentistSortBy extends string,
  TTransactionSortBy extends string
> {
  isDentistTabActive: boolean;
  dentistSearch: string;
  transactionSearch: string;
  dentistFilter?: string;
  transactionFilter?: string;
  dentistSortParams: TableSortParams<TDentistSortBy>;
  transactionSortParams: TableSortParams<TTransactionSortBy>;
}

interface BuildFinanceDataTablePropsOptions<TData> {
  tableId: string;
  columns: DataTablePageProps<TData, unknown>['columns'];
  data: TData[];
  isSourceEmpty?: boolean;
  isLoading: boolean;
  isFetching: boolean;
  labels: NonNullable<DataTablePageProps<TData, unknown>['labels']>;
  advancedFilters: DataTablePageProps<TData, unknown>['advancedFilters'];
  onSearchChange: NonNullable<
    DataTablePageProps<TData, unknown>['onSearchChange']
  >;
  columnSortMapping: ColumnSortMapping;
  onSortingChange: NonNullable<
    DataTablePageProps<TData, unknown>['onSortingChange']
  >;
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
  TTransactionSortBy extends string,
  TParams extends FinanceSummaryQueryParams<TDentistSortBy, TTransactionSortBy>
>(
  options: BuildFinanceSummaryQueryParamsOptions<
    TDentistSortBy,
    TTransactionSortBy
  >
): TParams | undefined {
  const params: FinanceSummaryQueryParams<TDentistSortBy, TTransactionSortBy> =
    {};
  const activeSearch = options.isDentistTabActive
    ? options.dentistSearch
    : options.transactionSearch;
  const activeFilter = options.isDentistTabActive
    ? options.dentistFilter
    : options.transactionFilter;

  if (activeSearch) {
    params.search = activeSearch;
  }
  if (activeFilter) {
    params.filter = activeFilter;
  }
  if (options.dentistSortParams.sortBy) {
    params.dentistSortBy = options.dentistSortParams.sortBy;
    params.dentistSortOrder = options.dentistSortParams.sortOrder;
  }
  if (options.transactionSortParams.sortBy) {
    params.transactionSortBy = options.transactionSortParams.sortBy;
    params.transactionSortOrder = options.transactionSortParams.sortOrder;
  }

  return Object.keys(params).length > 0 ? (params as TParams) : undefined;
}

export function buildFinanceDataTableProps<TData>(
  options: BuildFinanceDataTablePropsOptions<TData>
): DataTablePageProps<TData, unknown> {
  return {
    tableId: options.tableId,
    columns: options.columns,
    data: options.data,
    isSourceEmpty: options.isSourceEmpty,
    isLoading: options.isLoading,
    isFetching: options.isFetching,
    labels: options.labels,
    advancedFilters: options.advancedFilters,
    onSearchChange: options.onSearchChange,
    columnSortMapping: options.columnSortMapping,
    onSortingChange: options.onSortingChange
  };
}
