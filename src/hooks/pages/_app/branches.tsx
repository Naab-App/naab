import { useCallback, useEffect, useMemo } from 'react';

import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { BranchListResponse } from '@/api/branches';
import { BuildingsIcon, CheckCircle, MinusCircle } from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';

import { useAddBranchDialog } from './branches/add-branch-dialog';
import { Badge } from '@/components/ui/badge';
import { useSubscriptionUsageStore } from '@/stores/subscription-usage';
import { formatDate } from '@/utils/common';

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
}

export type BranchesHook = ReturnType<typeof useBranches>;

export function useBranches(params: UseBranchesParams) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/branches' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;

  const addBranchDialog = useAddBranchDialog();
  const usage = useSubscriptionUsageStore((state) => state.usage);
  const branchLimit = useMemo(() => {
    if (!usage) {
      return { allowed: true, message: null };
    }
    const detail = usage.branches;
    if (!detail || detail.unlimited) {
      return { allowed: true, message: null };
    }
    const allowed = detail.remaining > 0;
    return {
      allowed,
      message: allowed
        ? null
        : t('subscriptionLimits.branches', {
            used: detail.used,
            limit: detail.limit
          })
    };
  }, [usage, t]);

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

  // Keep original branch data for edit dialog
  const originalBranchesMap = new Map(
    params.branchesData.data?.map((branch) => [branch.id, branch]) ?? []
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
        return (
          <span
            dir="ltr"
            className={value ? 'text-text-primary' : 'text-text-tertiary'}
          >
            {value || '-'}
          </span>
        );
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
                <CheckCircle weight="bold" />
              ) : (
                <MinusCircle weight="bold" />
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

  const action: DataTableAction = {
    label: t('branches.action.addBranch'),
    onClick: () => addBranchDialog.openDialog(),
    disabled: !branchLimit.allowed,
    disabledReason: branchLimit.message ?? undefined
  };

  const labels = {
    allTabLabel: t('branches.tabs.all'),
    entriesLabel: t('branches.labels.entries'),
    entriesIcon: BuildingsIcon,
    previousLabel: t('branches.labels.previous'),
    nextLabel: t('branches.labels.next'),
    emptyTitle: t('branches.labels.emptyMessage'),
    emptyDescription: t('branches.labels.emptyDescription'),
    emptyIcon: BuildingsIcon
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
      const originalBranch = originalBranchesMap.get(branch.id);
      if (originalBranch) {
        addBranchDialog.openDialog(originalBranch);
      }
    },
    [addBranchDialog, originalBranchesMap]
  );

  return {
    columns,
    data,
    tabs,
    action,
    labels,
    addBranchDialog,
    tabFilter,
    handleTabFilterChange,
    handleRowClick
  };
}
