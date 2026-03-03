import { useState } from 'react';
import { BuildingsIcon, CaretDownIcon, CheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { cn } from '@/utils/common/cn';

export interface Branch {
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
                  className="w-full max-w-full text-sm font-medium text-text-primary"
                >
                  {selectedBranch.name}
                </TruncateText>
                <TruncateText
                  as="p"
                  className="w-full max-w-full text-xs text-text-tertiary"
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
                    className="w-full max-w-full text-sm font-medium text-text-primary"
                  >
                    {branch.name}
                  </TruncateText>
                  <TruncateText
                    as="p"
                    className="w-full max-w-full text-xs text-text-tertiary"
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
