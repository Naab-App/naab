import { useCallback, useMemo } from 'react';
import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { BranchListResponse } from '@/api/branches/types';
import {
  BuildingsIcon,
  CheckCircleIcon,
  MinusCircleIcon,
  PlusIcon
} from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { CopyableText } from '@/components/common/copyable-text/copyable-text';
import { DATA_TABLE_SKELETONS } from '@/components/common/data-table/data-table-skeleton-presets';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import { useEntityActions } from '@/hooks/core/entity-actions';
import { useAddBranchDialog } from '@/hooks/pages/_app/branches/add-branch-dialog';
import { formatDate } from '@/utils/common/date-format';

export type BranchStatus = 'active' | 'inactive';
type BranchTabFilter = 'all' | BranchStatus;

const DEFAULT_TAB_FILTER: BranchTabFilter = 'all';
const TAB_FILTERS: BranchTabFilter[] = ['all', 'active', 'inactive'];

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
}

function toBranchTabFilter(value: string | undefined): BranchTabFilter {
  if (value && TAB_FILTERS.includes(value as BranchTabFilter)) {
    return value as BranchTabFilter;
  }

  return DEFAULT_TAB_FILTER;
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
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/branches' });
  const tabFilter = toBranchTabFilter(tab);

  const addBranchDialog = useAddBranchDialog();
  const branchLimit = useSubscriptionLimit('branches');
  const { hasPermission } = usePermissions();
  const canCreateBranch = hasPermission(PERMISSIONS.BRANCHES_CREATE);
  const canUpdateBranch = hasPermission(PERMISSIONS.BRANCHES_UPDATE);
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
        meta: DATA_TABLE_SKELETONS.text(['64%']),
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
        meta: {
          align: 'center',
          ...DATA_TABLE_SKELETONS.text(['5.5rem'])
        },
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
        meta: DATA_TABLE_SKELETONS.text(['72%']),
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
        meta: {
          align: 'center',
          ...DATA_TABLE_SKELETONS.text(['5.75rem'])
        },
        cell: (info) => (
          <span className="text-text-primary">
            {formatDate(i18n.language, info.getValue<string>())}
          </span>
        )
      },
      {
        accessorKey: 'status',
        header: t('branches.columns.status'),
        meta: {
          align: 'center',
          ...DATA_TABLE_SKELETONS.badge(['5rem'])
        },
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

  const action = useMemo<DataTableAction | null>(() => {
    if (!canCreateBranch) {
      return null;
    }

    return {
      label: t('branches.action.addBranch'),
      icon: PlusIcon,
      onClick: () => addBranchDialog.openDialog(),
      disabled: !branchLimit.allowed,
      disabledReason: branchLimit.message ?? undefined,
      permission: PERMISSIONS.BRANCHES_CREATE
    };
  }, [
    addBranchDialog,
    branchLimit.allowed,
    branchLimit.message,
    canCreateBranch,
    t
  ]);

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

  const handleTabFilterChange = useCallback(
    (value: BranchTabFilter) => {
      if (value === tabFilter) {
        return;
      }

      navigate({
        to: '/branches',
        search: (previousSearch) => ({
          ...previousSearch,
          tab: value === DEFAULT_TAB_FILTER ? undefined : value
        })
      });
    },
    [navigate, tabFilter]
  );

  const handleRowClick = useCallback(
    (branch: Branch) => {
      if (!canUpdateBranch) return;
      const originalBranch = originalBranchesMap.get(branch.id);
      if (originalBranch) {
        addBranchDialog.openDialog(originalBranch);
      }
    },
    [addBranchDialog, canUpdateBranch, originalBranchesMap]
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
    handleRowClick: canUpdateBranch ? handleRowClick : undefined,
    handleRowHover
  };
}
