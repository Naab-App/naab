import { useMemo } from 'react';
import type { Expense } from '@/lib/convex/data/clinic';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { useSingleBranchMode } from '@/hooks/common/default-branch';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { formatDateTime } from '@/utils/common/date-format';

interface ClinicExpenseColumnsPropsHook {
  translationPrefix: string;
}

function getExpenseCategoryLabelKey(
  translationPrefix: string,
  category: Expense['category']
): string {
  if (category === 'stock_purchase') {
    return `${translationPrefix}.categoryStockPurchase`;
  }

  return `${translationPrefix}.categoryOther`;
}

function formatExpenseBranchLabel(
  expense: Pick<Expense, 'branchName' | 'isAllBranches'>,
  allBranchesLabel: string
): string | undefined {
  if (expense.isAllBranches) {
    return [expense.branchName, `(${allBranchesLabel})`].filter(Boolean).join(' ');
  }

  return expense.branchName;
}

export function useClinicExpenseColumns(props: ClinicExpenseColumnsPropsHook) {
  const { t, i18n } = useTranslation();
  const { translationPrefix: prefix } = props;
  const { isSingleBranchMode } = useSingleBranchMode();

  return useMemo<ColumnDef<Expense>[]>(
    () => [
      {
        accessorKey: 'category',
        header: t(`${prefix}.columns.category`),
        size: 150,
        meta: {
          filterType: 'enum',
          filterOptions: [
            {
              label: t(`${prefix}.categoryStockPurchase`),
              value: 'stock_purchase'
            },
            {
              label: t(`${prefix}.categoryOther`),
              value: 'other'
            }
          ]
        },
        cell: (info) => {
          const expense = info.row.original;
          const categoryKey = getExpenseCategoryLabelKey(prefix, expense.category);
          const branchLabel = formatExpenseBranchLabel(
            expense,
            t('stock.filters.allBranches')
          );

          return (
            <div className="flex flex-col min-w-0">
              <TruncateText className="font-medium text-text-primary">
                {t(categoryKey)}
              </TruncateText>
              {!isSingleBranchMode && branchLabel && (
                <TruncateText className="text-xs text-text-secondary">
                  {branchLabel}
                </TruncateText>
              )}
            </div>
          );
        }
      },
      {
        accessorKey: 'totalAmount',
        header: t(`${prefix}.columns.amount`),
        size: 150,
        meta: { align: 'center', filterType: 'number' },
        cell: (info) => (
          <span className="font-medium text-error">
            {formatCurrency(
              Math.abs(parseNumeric(info.getValue<string>()))
            )}
          </span>
        )
      },
      {
        accessorKey: 'createdAt',
        header: t(`${prefix}.columns.date`),
        size: 180,
        meta: { align: 'start', filterType: 'date' },
        cell: (info) => (
          <span className="text-sm text-text-secondary">
            {formatDateTime(i18n.language, info.getValue<string>())}
          </span>
        )
      },
      {
        accessorKey: 'notes',
        header: t(`${prefix}.columns.notes`),
        size: 200,
        meta: { filterType: 'string' },
        cell: (info) => (
          <TruncateText className="text-text-secondary">
            {info.getValue<string>() || '-'}
          </TruncateText>
        )
      }
    ],
    [i18n.language, isSingleBranchMode, prefix, t]
  );
}
