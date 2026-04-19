import type {
  BranchSortBy,
  GetBranchesQueryParams
} from '@/api/branches/types';
import type { ColumnSortMapping } from '@/hooks/common/sorting';

const BRANCHES_SORT_MAPPING: ColumnSortMapping<BranchSortBy> = {
  name: 'name',
  phone: 'phone',
  address: 'address',
  createdAt: 'createdAt',
  status: 'isActive'
};

function buildBranchesQueryParams(
  tab: string,
  search: string | undefined,
  filter: string | undefined
): GetBranchesQueryParams {
  const params: GetBranchesQueryParams = {};
  if (tab === 'active') params.isActive = true;
  if (tab === 'inactive') params.isActive = false;
  if (search) params.search = search;
  if (filter) params.filter = filter;

  return params;
}
