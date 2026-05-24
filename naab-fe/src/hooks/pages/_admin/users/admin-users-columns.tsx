import type { AdminUser } from '@/@types/pages/_admin/admin-user';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/utils/common/date-format';

function formatNullableDate(language: string, value: string | null): string {
  return value ? formatDate(language, value) : '-';
}

export function buildAdminUsersColumns(
  t: TFunction,
  language: string
): ColumnDef<AdminUser>[] {
  return [
    {
      accessorKey: 'name',
      header: t('adminUsers.columns.name'),
      cell: (info) => {
        const user = info.row.original;

        return (
          <div className="flex items-center gap-3">
            <UserAvatar name={user.name} imageUrl={user.image} size="md" />
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <TruncateText className="w-fit font-medium text-text-primary">
                  {user.name}
                </TruncateText>
                {user.isSuperAdmin && (
                  <Badge size="sm" variant="purple">
                    {t('adminUsers.roles.superAdmin')}
                  </Badge>
                )}
              </div>
              <TruncateText className="text-sm text-text-secondary">
                {user.email ?? '-'}
              </TruncateText>
            </div>
          </div>
        );
      }
    },
    {
      accessorKey: 'joinedClinicsCount',
      header: t('adminUsers.columns.clinics'),
      meta: { align: 'center', filterable: false },
      cell: (info) => {
        const user = info.row.original;

        return (
          <span className="text-sm font-medium text-text-primary">
            {user.joinedClinicsCount}
          </span>
        );
      }
    },
    {
      accessorKey: 'subscription',
      header: t('adminUsers.columns.plan'),
      meta: { align: 'center', filterable: false },
      cell: (info) => {
        const subscription = info.row.original.subscription;
        const plan = subscription?.plan ?? 'none';

        return (
          <span className="text-sm font-medium text-text-primary">
            {t(`adminUsers.plans.${plan}`)}
          </span>
        );
      }
    },
    {
      accessorKey: 'trialDaysRemaining',
      header: t('adminUsers.columns.trialDaysRemaining'),
      meta: { align: 'center', filterable: false },
      cell: (info) => {
        const trialDaysRemaining = info.getValue<number | null>();

        return (
          <span className="text-sm text-text-secondary">
            {trialDaysRemaining ?? '-'}
          </span>
        );
      }
    },
    {
      accessorKey: 'joinedAt',
      header: t('adminUsers.columns.joinedAt'),
      meta: { align: 'center', filterType: 'date' },
      cell: (info) => (
        <span className="text-sm text-text-secondary">
          {formatDate(language, info.getValue<string>())}
        </span>
      )
    },
    {
      accessorKey: 'lastSeenAt',
      header: t('adminUsers.columns.lastSeenAt'),
      meta: { align: 'center', filterable: false },
      cell: (info) => (
        <span className="text-sm text-text-secondary">
          {formatNullableDate(language, info.getValue<string | null>())}
        </span>
      )
    },
    {
      accessorKey: 'archivedAt',
      header: t('adminUsers.columns.archivedAt'),
      meta: {
        align: 'center',
        filterFieldId: 'isArchived',
        filterType: 'boolean'
      },
      cell: (info) => (
        <span className="text-sm text-text-secondary">
          {formatNullableDate(language, info.getValue<string | null>())}
        </span>
      )
    },
    {
      id: 'actions',
      header: '',
      meta: { align: 'end', filterable: false }
    } as ColumnDef<AdminUser>
  ];
}
