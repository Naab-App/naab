import { useEffect } from 'react';
import { api } from '@/api';
import { PackageIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  type Branch,
  BranchSelector
} from '@/components/dialogts/pages/_app/stock/restock-dialog/branch-selector';
import { ProductPicker } from '@/components/dialogts/pages/_app/stock/restock-dialog/product-picker';
import { RestockTable } from '@/components/dialogts/pages/_app/stock/restock-dialog/restock-table';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { useRestockDialog } from '@/hooks/pages/_app/stock/restock-dialog';
import { formatCurrency } from '@/utils/common/currency';

interface RestockDialogProps {
  restockDialog: ReturnType<typeof useRestockDialog>;
  branches?: Branch[];
}

export function RestockDialog(props: RestockDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const restockDialog = props.restockDialog;
  const hasPreloadedBranches = props.branches !== undefined;

  const { data: branchesData } = api.branches.hooks.useGetBranches(undefined, {
    enabled: restockDialog.isOpen && !hasPreloadedBranches
  });
  const branches = props.branches ?? branchesData?.data ?? [];

  useEffect(() => {
    if (restockDialog.isOpen && restockDialog.selectedBranchId) {
      queryClient.prefetchQuery(
        api.stock.queryOptions.list({
          branchId: restockDialog.selectedBranchId,
          limit: 100
        })
      );
    }
  }, [queryClient, restockDialog.isOpen, restockDialog.selectedBranchId]);

  return (
    <DialogWrapper
      open={restockDialog.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          restockDialog.handleClose();
        }
      }}
      title={t('stock.restockDialog.title')}
      icon={PackageIcon}
      isLoading={restockDialog.isLoading}
      maxWidth="sm:max-w-[500px]"
      cancelLabel={t('stock.restockDialog.cancel')}
      confirmLabel={t('stock.restockDialog.confirm')}
      onConfirm={restockDialog.handleSubmit}
      confirmDisabled={!restockDialog.canSubmit}
    >
      <div className="flex flex-col gap-4 px-6">
        <BranchSelector
          branches={branches}
          selectedBranchId={restockDialog.selectedBranchId}
          onSelect={restockDialog.handleSelectBranch}
          hasError={restockDialog.showBranchError}
        />
        <div className="h-px bg-[repeating-linear-gradient(90deg,var(--border-default)_0px,var(--border-default)_5px,transparent_5px,transparent_9px)]" />
        <div className="flex flex-col gap-y-3">
          <div className="flex items-center justify-between">
            <Label>{t('stock.restockDialog.products')}</Label>
            <ProductPicker restockDialog={restockDialog} />
          </div>
          <div className="border border-border-default rounded-xl overflow-hidden">
            <RestockTable
              items={restockDialog.items}
              onUpdateQuantity={restockDialog.updateQuantity}
            />
          </div>
        </div>
        <div
          className="flex items-center gap-3 rounded-lg border border-border-default p-4 cursor-pointer transition-colors hover:bg-secondary/30"
          onMouseDown={() =>
            restockDialog.setRecordExpense(!restockDialog.recordExpense)
          }
        >
          <Checkbox
            checked={restockDialog.recordExpense}
            onCheckedChange={(checked) =>
              restockDialog.setRecordExpense(checked === true)
            }
            onClick={(e) => e.stopPropagation()}
          />
          <span className="select-none font-medium">
            {restockDialog.totalExpenseAmount > 0
              ? t('stock.restockDialog.recordExpenseWithAmount', {
                  amount: formatCurrency(restockDialog.totalExpenseAmount)
                })
              : t('stock.restockDialog.recordExpense')}
          </span>
        </div>
        <div className="flex flex-col gap-2">
          <Label>{t('stock.restockDialog.notes')}</Label>
          <Textarea
            value={restockDialog.notes}
            onChange={(e) => restockDialog.setNotes(e.target.value)}
            placeholder={t('stock.restockDialog.notesPlaceholder')}
            rows={3}
          />
        </div>
      </div>
    </DialogWrapper>
  );
}
