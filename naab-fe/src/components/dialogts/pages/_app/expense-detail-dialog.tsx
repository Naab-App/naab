import { BuildingsIcon, ShoppingCartIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { ProductImage } from '@/components/common/product-image';
import { TruncateText } from '@/components/common/truncate-text';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import type { ExpenseDetailDialogHook } from '@/hooks/pages/_app/clinic/expense-detail-dialog';
import { formatCurrency } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';

interface ExpenseDetailDialogProps {
  expenseDetailDialog: ExpenseDetailDialogHook;
}

export function ExpenseDetailDialog(props: ExpenseDetailDialogProps) {
  const { t, i18n } = useTranslation();
  const { expenseDetailDialog } = props;
  const expense = expenseDetailDialog.expense;

  const categoryLabel =
    expense?.category === 'stock_purchase'
      ? t('clinic.tables.expenses.categoryStockPurchase')
      : t('clinic.tables.expenses.categoryOther');
  const branchLabel = expense?.isAllBranches
    ? [expense.branchName, `(${t('stock.filters.allBranches')})`]
        .filter(Boolean)
        .join(' ')
    : expense?.branchName;

  return (
    <DialogWrapper
      open={expenseDetailDialog.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          expenseDetailDialog.handleClose();
        }
      }}
      title={t('clinic.expenseDetail.title')}
      icon={ShoppingCartIcon}
      isLoading={expenseDetailDialog.isLoading}
      showContentLoadingOverlay
      maxWidth="md:max-w-[500px]"
      hideFooter
    >
      {expense && (
        <div className="flex flex-col gap-4 px-6 pb-6">
          <div className="flex items-center gap-3 rounded-xl border border-border-default px-4 py-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary">
              <BuildingsIcon
                className="size-5 text-text-secondary"
                weight="duotone"
              />
            </div>
            <div className="min-w-0 flex-1">
              <TruncateText
                as="p"
                className="text-sm font-medium text-text-primary"
              >
                {branchLabel || t('clinic.expenseDetail.noBranch')}
              </TruncateText>
              <TruncateText as="p" className="text-xs text-text-tertiary">
                {categoryLabel}
              </TruncateText>
            </div>
            <div className="text-end">
              <p className="text-sm font-semibold text-error">
                {formatCurrency(expense.totalAmount)}
              </p>
              <p className="text-xs text-text-tertiary">
                {formatDate(i18n.language, expense.createdAt)}
              </p>
            </div>
          </div>
          {expense.notes && (
            <div className="rounded-lg bg-secondary/50 p-3 overflow-hidden">
              <p className="text-sm text-text-secondary break-words">
                {expense.notes}
              </p>
            </div>
          )}
          {expense.items && expense.items.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-text-primary">
                {t('clinic.expenseDetail.items')}
              </p>
              <div className="overflow-hidden rounded-xl border border-border-default">
                <Table className="w-full table-fixed min-w-0!">
                  <TableHeader className="block w-full">
                    <TableRow className="flex w-full">
                      <TableHead className="flex-1 text-start flex items-center">
                        {t('clinic.expenseDetail.itemName')}
                      </TableHead>
                      <TableHead className="w-16 text-center flex items-center justify-center">
                        {t('clinic.expenseDetail.quantity')}
                      </TableHead>
                      <TableHead className="w-24 text-center flex items-center justify-center">
                        {t('clinic.expenseDetail.unitPrice')}
                      </TableHead>
                      <TableHead className="w-24 text-center flex items-center justify-center">
                        {t('clinic.expenseDetail.totalPrice')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="block max-h-[160px] overflow-y-auto w-full">
                    {expense.items.map((item) => (
                      <TableRow key={item.id} className="flex w-full">
                        <TableCell className="flex-1 flex items-center">
                          <div className="flex items-center gap-2 min-w-0">
                            <ProductImage
                              name={item.stockItemName ?? ''}
                              size="xs"
                            />
                            <TruncateText className="text-sm text-text-primary">
                              {item.stockItemName}
                            </TruncateText>
                          </div>
                        </TableCell>
                        <TableCell className="w-16 flex items-center justify-center">
                          <span className="text-sm text-text-secondary">
                            {item.quantity}
                          </span>
                        </TableCell>
                        <TableCell className="w-24 flex items-center justify-center">
                          <span className="text-sm text-text-secondary">
                            {formatCurrency(item.unitPrice)}
                          </span>
                        </TableCell>
                        <TableCell className="w-24 flex items-center justify-center">
                          <span className="text-sm font-medium text-text-primary">
                            {formatCurrency(item.totalPrice)}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </div>
      )}
    </DialogWrapper>
  );
}
