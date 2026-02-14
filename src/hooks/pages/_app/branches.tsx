import { useCallback, useEffect, useMemo } from 'react';

import {
  BuildingsIcon,
  CheckCircleIcon,
  MinusCircleIcon,
  PlusIcon
} from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';

import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { BranchListResponse } from '@/api/branches';
import { CopyableText } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import { formatDate } from '@/utils/common';

import { useAddBranchDialog } from './branches/add-branch-dialog';

export type BranchStatus = 'active' | 'inactive';

export interface Branch {
  id: string;
  name: string;
  phone: string;
  address: string;
  isActive: boolean;
  status: BranchStatus;
  createdAt: string;
}

const DEFAULT_TAB_FILTER = 'all';

interface UseBranchesParams {
  branchesData: BranchListResponse;
  isFetching?: boolean;
  onSearchChange?: (value: string) => void;
  onSortingChange?: (sorting: SortingState) => void;
  initialSorting?: SortingState;
  serverPagination?: ServerPaginationConfig;
}

export type BranchesHook = ReturnType<typeof useBranches>;

export function useBranches(params: UseBranchesParams) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/branches' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;

  const addBranchDialog = useAddBranchDialog();
  const branchLimit = useSubscriptionLimit('branches');
  const { hasPermission } = usePermissions();
  const canCreateBranch = hasPermission(PERMISSIONS.BRANCHES_CREATE);
  const canUpdateBranch = hasPermission(PERMISSIONS.BRANCHES_UPDATE);

  const data: Branch[] =
    params.branchesData.data?.map((branch) => {
      return {
        id: branch.id,
        name: branch.name,
        phone: branch.phone ?? '',
        address: branch.address ?? '',
        isActive: branch.isActive,
        status: branch.isActive ? 'active' : 'inactive',
        createdAt: branch.createdAt
      };
    }) ?? [];

  const originalBranchesMap = useMemo(
    () =>
      new Map(
        params.branchesData.data?.map((branch) => [branch.id, branch]) ?? []
      ),
    [params.branchesData.data]
  );

  const columns: ColumnDef<Branch>[] = [
    {
      accessorKey: 'name',
      header: t('branches.columns.name'),
      cell: (info) => {
        const branch = info.row.original;
        return (
          <span className="font-medium text-text-primary">{branch.name}</span>
        );
      }
    },
    {
      accessorKey: 'phone',
      header: t('branches.columns.phone'),
      meta: { align: 'center' },
      cell: (info) => {
        const value = info.getValue<string>();
        if (!value) {
          return <span className="text-text-tertiary">-</span>;
        }
        return <CopyableText value={value} textClassName="text-text-primary" />;
      }
    },
    {
      accessorKey: 'address',
      header: t('branches.columns.address'),
      cell: (info) => {
        const value = info.getValue<string>();
        return (
          <span className={value ? 'text-text-primary' : 'text-text-tertiary'}>
            {value || '-'}
          </span>
        );
      }
    },
    {
      accessorKey: 'createdAt',
      header: t('branches.columns.createdAt'),
      meta: { align: 'center' },
      cell: (info) => (
        <span className="text-text-primary">
          {formatDate(i18n.language, info.getValue<string>())}
        </span>
      )
    },
    {
      accessorKey: 'status',
      header: t('branches.columns.status'),
      meta: { align: 'center' },
      cell: (info) => {
        const branch = info.row.original;
        return (
          <Badge
            variant={branch.isActive ? 'success' : 'secondary'}
            icon={
              branch.isActive ? (
                <CheckCircleIcon weight="bold" />
              ) : (
                <MinusCircleIcon weight="bold" />
              )
            }
            className="uppercase tracking-wide"
          >
            {branch.isActive
              ? t('branches.status.active')
              : t('branches.status.inactive')}
          </Badge>
        );
      }
    }
  ];

  const tabs: DataTableTabsConfig<Branch> = {
    field: 'status',
    tabs: [
      { label: t('branches.tabs.active'), value: 'active' },
      { label: t('branches.tabs.inactive'), value: 'inactive' }
    ]
  };

  const action: DataTableAction | null = canCreateBranch
    ? {
        label: t('branches.action.addBranch'),
        icon: PlusIcon,
        onClick: () => addBranchDialog.openDialog(),
        disabled: !branchLimit.allowed,
        disabledReason: branchLimit.message ?? undefined,
        permission: PERMISSIONS.BRANCHES_CREATE
      }
    : null;

  const labels = {
    allTabLabel: t('branches.tabs.all'),
    entriesKey: 'branches.labels.entries',
    documentsKey: 'branches.labels.documents',
    entriesIcon: BuildingsIcon,
    previousLabel: t('branches.labels.previous'),
    nextLabel: t('branches.labels.next'),
    emptyTitle: t('branches.labels.emptyMessage'),
    emptyDescription: t('branches.labels.emptyDescription'),
    emptyIcon: BuildingsIcon,
    searchPlaceholder: t('branches.labels.searchPlaceholder')
  };

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/branches',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const handleTabFilterChange = (value: 'all' | 'active' | 'inactive') => {
    navigate({ to: '/branches', search: (prev) => ({ ...prev, tab: value }) });
  };

  const handleRowClick = useCallback(
    (branch: Branch) => {
      if (!canUpdateBranch) return;
      const originalBranch = originalBranchesMap.get(branch.id);
      if (originalBranch) {
        addBranchDialog.openDialog(originalBranch);
      }
    },
    [addBranchDialog, originalBranchesMap, canUpdateBranch]
  );

  const filterFields: FilterFieldDefinition[] = [
    { id: 'name', label: t('branches.columns.name'), type: 'string' },
    { id: 'phone', label: t('branches.columns.phone'), type: 'string' },
    { id: 'address', label: t('branches.columns.address'), type: 'string' },
    {
      id: 'status',
      label: t('branches.columns.status'),
      type: 'enum',
      options: [
        { label: t('branches.status.active'), value: 'active' },
        { label: t('branches.status.inactive'), value: 'inactive' }
      ]
    }
  ];

  return {
    columns,
    data,
    tabs,
    action,
    labels,
    filterFields,
    addBranchDialog,
    isFetching: params.isFetching ?? false,
    tabFilter,
    handleTabFilterChange,
    handleRowClick: canUpdateBranch ? handleRowClick : undefined,
    onSearchChange: params.onSearchChange,
    onSortingChange: params.onSortingChange,
    initialSorting: params.initialSorting,
    serverPagination: params.serverPagination
  };
}
