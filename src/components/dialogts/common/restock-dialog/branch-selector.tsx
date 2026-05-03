import { useState } from 'react';
import type { Branch } from '@/@types/pages/_app/stock/restock-dialog/branch-selector';
import { BuildingsIcon, CaretDownIcon, CheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { cn } from '@/utils/common/cn';

export type { Branch } from '@/@types/pages/_app/stock/restock-dialog/branch-selector';

interface BranchSelectorProps {
  branches: Branch[];
  selectedBranchId: string;
  onSelect: (branchId: string) => void;
  hasError?: boolean;
}

export function BranchSelector(props: BranchSelectorProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const selectedBranch = props.branches.find(
    (branch) => branch.id === props.selectedBranchId
  );

  const handleSelect = (branchId: string) => {
    props.onSelect(branchId);
    setIsOpen(false);
  };

  if (props.branches.length === 1) {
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
                {selectedBranch.address || t('switchClinic.modal.noAddress')}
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
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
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
                  'flex w-full min-w-0 cursor-pointer items-center gap-3 overflow-hidden rounded-lg px-3 py-2.5 text-start transition-colors',
                  isSelected ? 'bg-secondary/40' : 'hover:bg-secondary/40'
                )}
              >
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
