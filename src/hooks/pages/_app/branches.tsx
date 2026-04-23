import { useCallback, useMemo } from 'react';
import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { BranchListResponse } from '@/lib/convex/api';
import {
  BuildingsIcon,
  CheckCircleIcon,
  MinusCircleIcon,
  PlusIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { CopyableText } from '@/components/common/copyable-text/copyable-text';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { useSubscriptionLimit } from '@/hooks/common/subscription-limit';
import { useEntityActions } from '@/hooks/core/entity-actions';
import { useAddBranchDialog } from '@/hooks/pages/_app/branches/add-branch-dialog';
import { formatDate } from '@/utils/common/date-format';

export type BranchStatus = 'active' | 'inactive';
export type BranchTabFilter = 'all' | BranchStatus;

export interface Branch {
  id: string;
  name: string;
  phone: string;
  address: string;
  isActive: boolean;
  status: BranchStatus;
  createdAt: string;
}

interface UseBranchesOptions {
  branchesData: BranchListResponse;
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: BranchTabFilter;
  onTabFilterChange: (value: BranchTabFilter) => void;
}

function mapBranch(branch: BranchListResponse['data'][number]): Branch {
  return {
    id: branch.id,
    name: branch.name,
    phone: branch.phone ?? '',
    address: branch.address ?? '',
    isActive: branch.isActive,
    status: branch.isActive ? 'active' : 'inactive',
    createdAt: branch.createdAt
  };
}

export type BranchesHook = ReturnType<typeof useBranches>;

export function useBranches(options: UseBranchesOptions) {
  const { t, i18n } = useTranslation();
  const { tabFilter, onTabFilterChange: handleTabFilterChange } = options;

  const addBranchDialog = useAddBranchDialog();
  const branchLimit = useSubscriptionLimit('branches');
  const entityActions = useEntityActions('branches');

  const rawBranches = useMemo(
    () => options.branchesData.data ?? [],
    [options.branchesData.data]
  );
  const data = useMemo<Branch[]>(
    () => rawBranches.map(mapBranch),
    [rawBranches]
  );

  const originalBranchesMap = useMemo(() => {
    return new Map(rawBranches.map((branch) => [branch.id, branch]));
  }, [rawBranches]);

  const columns = useMemo<ColumnDef<Branch>[]>(() => {
    return [
      {
        accessorKey: 'name',
        header: t('branches.columns.name'),
        cell: (info) => {
          const branch = info.row.original;

          return (
            <TruncateText className="font-medium text-text-primary">
              {branch.name}
            </TruncateText>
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

          return (
            <CopyableText value={value} textClassName="text-text-primary" />
          );
        }
      },
      {
        accessorKey: 'address',
        header: t('branches.columns.address'),
        cell: (info) => {
          const value = info.getValue<string>();

          return (
            <TruncateText
              className={value ? 'text-text-primary' : 'text-text-tertiary'}
            >
              {value || '-'}
            </TruncateText>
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
  }, [i18n.language, t]);

  const tabs = useMemo<DataTableTabsConfig<Branch>>(
    () => ({
      field: 'status',
      tabs: [
        { label: t('branches.tabs.active'), value: 'active' },
        { label: t('branches.tabs.inactive'), value: 'inactive' }
      ]
    }),
    [t]
  );

  const action = useMemo<DataTableAction>(
    () => ({
      label: t('branches.action.addBranch'),
      icon: PlusIcon,
      onClick: () => addBranchDialog.openDialog(),
      disabled: !branchLimit.allowed,
      disabledReason: branchLimit.message ?? undefined
    }),
    [addBranchDialog, branchLimit.allowed, branchLimit.message, t]
  );

  const labels = useMemo(
    () => ({
      allTabLabel: t('branches.tabs.all'),
      entriesKey: 'branches.labels.entries',
      documentsKey: 'branches.labels.documents',
      entriesIcon: BuildingsIcon,
      previousLabel: t('branches.labels.previous'),
      nextLabel: t('branches.labels.next'),
      emptyTitle: t('branches.labels.emptyMessage'),
      emptyDescription: t('branches.labels.emptyDescription'),
      emptyIcon: BuildingsIcon,
      searchPlaceholder: t('common.dataTable.searchPlaceholders.branches')
    }),
    [t]
  );

  const handleRowClick = useCallback(
    (branch: Branch) => {
      const originalBranch = originalBranchesMap.get(branch.id);
      if (originalBranch) {
        addBranchDialog.openDialog(originalBranch);
      }
    },
    [addBranchDialog, originalBranchesMap]
  );

  const handleRowHover = useCallback(
    (branch: Branch) => {
      entityActions.prefetch({ id: branch.id, name: branch.name });
    },
    [entityActions]
  );

  return {
    columns,
    data,
    tabs,
    action,
    labels,
    addBranchDialog,
    isLoading: options.isLoading ?? false,
    isFetching: options.isFetching ?? false,
    tabFilter,
    handleTabFilterChange,
    handleRowClick,
    handleRowHover
  };
}
