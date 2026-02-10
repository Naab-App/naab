import { useEffect, useState } from 'react';

import {
  BuildingsIcon,
  CaretDownIcon,
  CheckIcon,
  PackageIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import { TruncateText } from '@/components/common';
import { DialogWrapper } from '@/components/common/dialog-wrapper';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import type { useRestockDialog } from '@/hooks/pages/_app/stock';
import { cn, formatCurrency } from '@/utils/common';

import { ProductPicker } from './product-picker';
import { RestockTable } from './restock-table';

interface Branch {
  id: string;
  name: string;
  code: string;
  address?: string | null;
}

interface BranchSelectorProps {
  branches: Branch[];
  selectedBranchId: string;
  onSelect: (branchId: string) => void;
  hasError?: boolean;
}

function BranchSelector(props: BranchSelectorProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const selectedBranch = props.branches.find(
    (b) => b.id === props.selectedBranchId
  );

  const handleSelect = (branchId: string) => {
    props.onSelect(branchId);
    setIsOpen(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex items-center gap-3 border rounded-xl px-4 py-3 w-full text-start cursor-pointer transition-colors hover:bg-secondary/30',
            props.hasError ? 'border-error' : 'border-border-default'
          )}
        >
          <div
            className={cn(
              'size-10 rounded-lg flex items-center justify-center shrink-0',
              props.hasError ? 'bg-error/10' : 'bg-secondary'
            )}
          >
            <BuildingsIcon
              className="size-5 text-text-secondary"
              weight="duotone"
            />
          </div>
          <div className="flex-1 min-w-0">
            {selectedBranch ? (
              <>
                <TruncateText
                  as="p"
                  className="text-sm font-medium text-text-primary"
                >
                  {selectedBranch.name}
                </TruncateText>
                <TruncateText as="p" className="text-xs text-text-tertiary">
                  {selectedBranch.address || t('switchClinic.modal.noAddress')}
                </TruncateText>
              </>
            ) : (
              <p className="text-sm text-text-tertiary">
                {t('stock.restockDialog.selectBranch')}
              </p>
            )}
          </div>
          <CaretDownIcon
            className={cn(
              'size-5 shrink-0 transition-transform',
              isOpen && 'rotate-180',
              props.hasError ? 'text-error' : 'text-text-tertiary'
            )}
            weight="bold"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-1">
        <div className="flex flex-col">
          {props.branches.map((branch) => {
            const isSelected = branch.id === props.selectedBranchId;
            return (
              <button
                key={branch.id}
                type="button"
                onClick={() => handleSelect(branch.id)}
                className={cn(
                  'flex items-center cursor-pointer gap-3 px-3 py-2.5 rounded-lg transition-colors text-start',
                  isSelected ? 'bg-secondary/40' : 'hover:bg-secondary/40'
                )}
              >
                <div className="size-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                  <BuildingsIcon
                    className="size-4 text-text-secondary"
                    weight="duotone"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <TruncateText
                    as="p"
                    className="text-sm font-medium text-text-primary"
                  >
                    {branch.name}
                  </TruncateText>
                  <TruncateText as="p" className="text-xs text-text-tertiary">
                    {branch.address || t('switchClinic.modal.noAddress')}
                  </TruncateText>
                </div>
                {isSelected && (
                  <CheckIcon
                    className="size-4 text-primary shrink-0"
                    weight="bold"
                  />
                )}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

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

  const selectedIds = new Set(restockDialog.itemsMap.keys());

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
            <ProductPicker
              branchId={restockDialog.selectedBranchId}
              selectedIds={selectedIds}
              onSelect={restockDialog.addItem}
              onRemove={restockDialog.removeItem}
            />
          </div>
          {restockDialog.items.length > 0 ? (
            <div className="border border-border-default rounded-xl overflow-hidden max-h-64 overflow-y-auto">
              <RestockTable
                items={restockDialog.items}
                onUpdateQuantity={restockDialog.updateQuantity}
              />
            </div>
          ) : (
            <div className="border border-border-default rounded-xl p-8 text-center">
              <PackageIcon className="size-8 mx-auto text-text-tertiary mb-2" />
              <p className="text-sm text-text-tertiary">
                {t('stock.restockDialog.noProductsAdded')}
              </p>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-border-default p-4">
          <Checkbox
            id="recordExpense"
            checked={restockDialog.recordExpense}
            onCheckedChange={(checked) =>
              restockDialog.setRecordExpense(checked === true)
            }
          />
          <Label htmlFor="recordExpense" className="cursor-pointer font-medium">
            {restockDialog.totalExpenseAmount > 0
              ? t('stock.restockDialog.recordExpenseWithAmount', {
                  amount: formatCurrency(restockDialog.totalExpenseAmount)
                })
              : t('stock.restockDialog.recordExpense')}
          </Label>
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
