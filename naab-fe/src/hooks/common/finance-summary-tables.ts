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
>(
  options: BuildFinanceSummaryQueryParamsOptions<
    TDentistSortBy,
    TTransactionSortBy
  >
): FinanceSummaryQueryParams<TDentistSortBy, TTransactionSortBy> | undefined {
  const params: FinanceSummaryQueryParams<TDentistSortBy, TTransactionSortBy> =
    {};
  const search = options.isDentistTabActive
    ? options.dentistSearch
    : options.transactionSearch;
  const filter = options.isDentistTabActive
    ? options.dentistFilter
    : options.transactionFilter;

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
