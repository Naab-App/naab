import { useCallback, useMemo } from 'react';
import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { BranchListResponse } from '@/lib/convex/data/branches';
import {
  BuildingsIcon,
  CheckCircleIcon,
  MinusCircleIcon,
  PlusIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { CopyableText } from '@/components/common/copyable-text';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useAddBranchDialog } from '@/hooks/pages/_app/branches/add-branch-dialog';
import { formatDate } from '@/utils/common/date-format';
import { getTrimmedName } from '@/utils/common/trimmed-string';

type BranchStatus = 'active' | 'inactive';
export type BranchTabFilter = 'all' | BranchStatus;

interface Branch {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  isActive: boolean;
  status: BranchStatus;
  createdAt: string;
}

interface BranchesPropsHook {
  branchesData: BranchListResponse;
  isBranchCatalogEmpty: boolean;
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: BranchTabFilter;
  onTabFilterChange: (value: BranchTabFilter) => void;
}

function mapBranch(branch: BranchListResponse['data'][number]): Branch {
  return {
    id: branch.id,
    name: branch.name,
    phone: branch.phone,
    address: branch.address,
    isActive: branch.isActive,
    status: branch.isActive ? 'active' : 'inactive',
    createdAt: branch.createdAt
  };
}

export type BranchesHook = ReturnType<typeof useBranches>;

export function useBranches(props: BranchesPropsHook) {
  const { t, i18n } = useTranslation();
  const { tabFilter, onTabFilterChange: handleTabFilterChange } = props;
  const permissions = usePermissions();
  const canCreateBranches =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.BRANCHES_CREATE);
  const canUpdateBranches =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.BRANCHES_UPDATE);

  const rawBranches = useMemo(
    () => props.branchesData.data ?? [],
    [props.branchesData.data]
  );

  const addBranchDialog = useAddBranchDialog({
    isPermissionsReady: permissions.isPermissionsReady,
    canCreateBranches,
    canUpdateBranches,
    localBranches: rawBranches
  });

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
          const value = info.getValue<string | null>();
          if (!value?.trim()) {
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
          const value = info.getValue<string | null>();
          const display = getTrimmedName(value);

          return (
            <TruncateText
              className={display ? 'text-text-primary' : 'text-text-tertiary'}
            >
              {display ?? '-'}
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
      onClick: () => addBranchDialog.openDialog()
    }),
    [addBranchDialog, t]
  );

  const labels = useMemo(
    () => ({
      allTabLabel: t('branches.tabs.all'),
      entriesKey: 'branches.labels.entries',
      documentsKey: 'branches.labels.documents',
      entriesIcon: BuildingsIcon,
      emptyTitle: props.isBranchCatalogEmpty
        ? t('branches.labels.emptyMessage')
        : t('branches.labels.criteriaEmptyTitle'),
      emptyDescription: props.isBranchCatalogEmpty
        ? t('branches.labels.emptyDescription')
        : t('branches.labels.criteriaEmptyDescription'),
      emptyIcon: BuildingsIcon,
      searchPlaceholder: t('common.dataTable.searchPlaceholders.branches')
    }),
    [props.isBranchCatalogEmpty, t]
  );

  const handleRowClick = useCallback(
    (branch: Branch) => {
      if (!canUpdateBranches) {
        return;
      }

      const originalBranch = originalBranchesMap.get(branch.id);
      if (originalBranch) {
        addBranchDialog.openDialog(originalBranch);
      }
    },
    [addBranchDialog, canUpdateBranches, originalBranchesMap]
  );

  return {
    columns,
    data,
    tabs,
    action,
    labels,
    addBranchDialog,
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    canUpdateBranches,
    tabFilter,
    handleTabFilterChange,
    handleRowClick
  };
}
