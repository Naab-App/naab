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

type BuildFinanceDataTablePropsOptions<TData> = Required<
  Pick<
    DataTablePageProps<TData, unknown>,
    | 'columns'
    | 'data'
    | 'isLoading'
    | 'isFetching'
    | 'labels'
    | 'advancedFilters'
    | 'onSearchChange'
    | 'columnSortMapping'
    | 'onSortingChange'
  >
> &
  Pick<
    DataTablePageProps<TData, unknown>,
    'tableId' | 'isSourceEmpty' | 'isError' | 'onRetry'
  >;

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
  const { search, filter } = options.isDentistTabActive
    ? { search: options.dentistSearch, filter: options.dentistFilter }
    : { search: options.transactionSearch, filter: options.transactionFilter };
  const params = {
    ...(search && { search }),
    ...(filter && { filter }),
    ...(options.dentistSortParams.sortBy && {
      dentistSortBy: options.dentistSortParams.sortBy,
      dentistSortOrder: options.dentistSortParams.sortOrder
    }),
    ...(options.transactionSortParams.sortBy && {
      transactionSortBy: options.transactionSortParams.sortBy,
      transactionSortOrder: options.transactionSortParams.sortOrder
    })
  };

  return Object.keys(params).length > 0 ? (params as TParams) : undefined;
}

export function buildFinanceDataTableProps<TData>(
  options: BuildFinanceDataTablePropsOptions<TData>
): DataTablePageProps<TData, unknown> {
  return options;
}
