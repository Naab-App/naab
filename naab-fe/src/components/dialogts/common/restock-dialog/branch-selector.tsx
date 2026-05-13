import type { Branch } from '@/@types/pages/_app/stock/restock-dialog/branch-selector';
import { BuildingsIcon, CaretDownIcon, CheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Combobox } from '@/components/ui/combobox';
import { ALL_BRANCH_STOCK_SCOPE_VALUE } from '@/stores/stock-branch-scope';
import { cn } from '@/utils/common/cn';

export type { Branch } from '@/@types/pages/_app/stock/restock-dialog/branch-selector';

interface BranchSelectorProps {
  branches: Branch[];
  selectedBranchId: string;
  onSelect: (branchId: string) => void;
  hasError?: boolean;
  isLoading?: boolean;
}

export function BranchSelector(props: BranchSelectorProps) {
  const { t } = useTranslation();
  const shouldShowAllBranchesOption =
    props.branches.length > 1 ||
    props.selectedBranchId === ALL_BRANCH_STOCK_SCOPE_VALUE;
  const branchOptions: Branch[] = shouldShowAllBranchesOption
    ? [
        {
          id: ALL_BRANCH_STOCK_SCOPE_VALUE,
          name: t('stock.filters.allBranches'),
          code: 'ALL',
          address: t('stock.restockDialog.allBranchesDescription')
        },
        ...props.branches
      ]
    : props.branches;

  const selectedBranch = branchOptions.find(
    (branch) => branch.id === props.selectedBranchId
  );

  const handleSelect = (branchId: string) => {
    props.onSelect(branchId);
  };

  const getBranchSubtitle = (branch: Branch) => {
    if (branch.id === ALL_BRANCH_STOCK_SCOPE_VALUE) {
      return t('stock.restockDialog.allBranchesDescription');
    }

    return branch.address || t('switchClinic.modal.noAddress');
  };

  if (branchOptions.length === 1) {
    return (
      <div
        className={cn(
          'flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-xl border px-4 py-3 text-start',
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
        <div className="flex min-w-0 flex-1 flex-col items-start overflow-hidden">
          {selectedBranch ? (
            <>
              <TruncateText
                as="p"
                className="w-fit min-w-0 max-w-80 text-start text-sm font-medium text-text-primary"
              >
                {selectedBranch.name}
              </TruncateText>
              <TruncateText
                as="p"
                className="w-fit min-w-0 max-w-80 text-start text-xs text-text-tertiary"
              >
                {getBranchSubtitle(selectedBranch)}
              </TruncateText>
            </>
          ) : (
            <p className="text-sm text-text-tertiary">
              {t('stock.restockDialog.selectBranch')}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <Combobox
      items={branchOptions}
      value={props.selectedBranchId}
      onValueChange={handleSelect}
      getItemValue={(branch) => branch.id}
      getItemLabel={(branch) => branch.name}
      isLoading={props.isLoading}
      loadingLabel={t('common.loading')}
      emptyLabel={t('stock.restockDialog.noBranchesToShow')}
      align="end"
      matchTriggerWidth={false}
      contentClassName="w-72"
      listClassName="max-h-64 p-1"
      itemClassName="rounded-lg px-3 py-2.5"
      motionKey="restock-branch-selector-highlight"
      renderTrigger={({ open }) => (
        <button
          type="button"
          className={cn(
            'flex w-full min-w-0 cursor-pointer items-center gap-3 overflow-hidden rounded-xl border px-4 py-3 text-start transition-colors hover:bg-secondary/30',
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
          <div className="flex min-w-0 flex-1 flex-col items-start overflow-hidden">
            {selectedBranch ? (
              <>
                <TruncateText
                  as="p"
                  className="w-fit min-w-0 max-w-80 text-start text-sm font-medium text-text-primary"
                >
                  {selectedBranch.name}
                </TruncateText>
                <TruncateText
                  as="p"
                  className="w-fit min-w-0 max-w-80 text-start text-xs text-text-tertiary"
                >
                  {getBranchSubtitle(selectedBranch)}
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
              open && 'rotate-180',
              props.hasError ? 'text-error' : 'text-text-tertiary'
            )}
            weight="bold"
          />
        </button>
      )}
      renderOption={(branch, ctx) => (
        <>
          <div className="size-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
            <BuildingsIcon
              className="size-4 text-text-secondary"
              weight="duotone"
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-start overflow-hidden">
            <TruncateText
              as="p"
              className="w-fit min-w-0 max-w-44 text-start text-sm font-medium text-text-primary"
            >
              {branch.name}
            </TruncateText>
            <TruncateText
              as="p"
              className="w-fit min-w-0 max-w-44 text-start text-xs text-text-tertiary"
            >
              {getBranchSubtitle(branch)}
            </TruncateText>
          </div>
          {ctx.selected && (
            <CheckIcon className="size-4 text-primary shrink-0" weight="bold" />
          )}
        </>
      )}
    />
  );
}
