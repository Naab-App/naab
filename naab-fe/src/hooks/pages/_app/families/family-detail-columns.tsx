import { CrownIcon } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { CopyableText } from '@/components/common/copyable-text';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import type { FamilyDetailMemberRow } from '@/hooks/pages/_app/families/family-detail-member-row';
import { cn } from '@/utils/common/cn';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@naab/shared/phone';

const FAMILY_DETAIL_MEMBER_ACTIONS_COLUMN: ColumnDef<FamilyDetailMemberRow> = {
  id: 'actions',
  header: '',
  meta: { actionsWidth: 48, align: 'end' }
};

function formatInteger(value: number): string {
  return value.toLocaleString('en-US', {
    maximumFractionDigits: 0
  });
}

function formatNullableDate(language: string, value: string | null): string {
  return value ? formatDate(language, value) : '-';
}

export function buildFamilyDetailColumns(
  t: TFunction,
  language: string,
  canManageMembers: boolean
): ColumnDef<FamilyDetailMemberRow>[] {
  const baseColumns: ColumnDef<FamilyDetailMemberRow>[] = [
    {
      accessorKey: 'name',
      header: t('families.detail.columns.member'),
      cell: (info) => {
        const member = info.row.original;

        return (
          <div className="flex min-w-0 items-center gap-3">
            <UserAvatar
              name={member.name}
              imageUrl={member.avatar}
              size="md"
              variant={member.isHead ? 'default' : 'soft'}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <TruncateText className="font-medium text-text-primary">
                  {member.name}
                </TruncateText>
                {member.isHead ? (
                  <span
                    className="inline-flex size-6 shrink-0 items-center justify-center rounded-md border border-amber-200/70 bg-amber-50 text-amber-700"
                    title={t('families.dialog.head')}
                  >
                    <CrownIcon className="size-3.5" weight="fill" />
                  </span>
                ) : null}
              </div>
              {member.customId ? (
                <TruncateText className="text-xs text-text-tertiary">
                  {member.customId}
                </TruncateText>
              ) : null}
            </div>
          </div>
        );
      }
    },
    {
      accessorKey: 'phone',
      header: t('families.detail.columns.phone'),
      cell: (info) => {
        const phone = info.getValue<string | null>();
        if (!phone?.trim()) {
          return <span className="text-text-primary">-</span>;
        }
        const displayPhone =
          formatIsraelPalestinePhoneForLocalListDisplay(phone);

        return (
          <CopyableText
            value={displayPhone}
            textClassName="text-text-primary"
          />
        );
      }
    },
    {
      accessorKey: 'totalInvoiced',
      header: t('families.detail.columns.totalInvoiced'),
      meta: { align: 'center' },
      cell: (info) => (
        <span dir="ltr" className="font-medium text-text-primary">
          {formatCurrency(parseNumeric(info.getValue<number>()))}
        </span>
      )
    },
    {
      accessorKey: 'totalPaid',
      header: t('families.detail.columns.totalPaid'),
      meta: { align: 'center' },
      cell: (info) => (
        <span dir="ltr" className="font-medium text-success">
          {formatCurrency(parseNumeric(info.getValue<number>()))}
        </span>
      )
    },
    {
      accessorKey: 'totalUnpaid',
      header: t('families.detail.columns.outstanding'),
      meta: { align: 'center' },
      cell: (info) => {
        const value = parseNumeric(info.getValue<number>());

        return (
          <span
            dir="ltr"
            className={cn(
              'font-medium',
              value > 0 ? 'text-error' : 'text-text-primary'
            )}
          >
            {formatCurrency(value)}
          </span>
        );
      }
    },
    {
      accessorKey: 'visitCount',
      header: t('families.detail.columns.visits'),
      meta: { align: 'center' },
      cell: (info) => (
        <span className="text-text-primary">
          {formatInteger(info.getValue<number>())}
        </span>
      )
    },
    {
      accessorKey: 'lastVisitAt',
      header: t('families.detail.columns.lastVisit'),
      cell: (info) => (
        <span className="text-text-secondary">
          {formatNullableDate(language, info.getValue<string | null>())}
        </span>
      )
    }
  ];

  if (!canManageMembers) {
    return baseColumns;
  }

  return [...baseColumns, FAMILY_DETAIL_MEMBER_ACTIONS_COLUMN];
}
