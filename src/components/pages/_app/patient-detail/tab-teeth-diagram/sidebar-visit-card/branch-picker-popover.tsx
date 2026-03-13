import type { VisitResponse } from '@/api/visits/types';
import { BuildingsIcon, CheckIcon } from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';

type BranchOption = TeethDiagramHook['branchOptions'][number];

function formatBranchLocation(
  branch: BranchOption | undefined,
  noAddressLabel: string
): string {
  if (!branch) return noAddressLabel;
  const address = branch.address?.trim();
  const city = branch.city?.trim();
  const state = branch.state?.trim();
  const postalCode = branch.postalCode?.trim();
  const country = branch.country?.trim();
  const code = branch.code?.trim();
  if (address) return address;
  const parts = [city, state, postalCode, country].filter(Boolean);
  if (parts.length > 0) return parts.join(', ');
  if (code && code.toUpperCase() !== 'MAIN') return code;
  return noAddressLabel;
}

interface BranchPickerPopoverProps {
  visit: VisitResponse;
  branches: TeethDiagramHook['branchOptions'];
  currentBranch: TeethDiagramHook['branchOptions'][number] | undefined;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (branchId: string) => void;
  t: TFunction;
}

export function BranchPickerPopover(props: BranchPickerPopoverProps) {
  return (
    <Popover open={props.isOpen} onOpenChange={props.onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-11 w-full min-w-0 items-center justify-start gap-2 overflow-hidden rounded-lg py-1 ps-1 pe-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 hover:bg-secondary cursor-pointer"
          onClick={(event) => event.stopPropagation()}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background-elevated">
            <BuildingsIcon
              size={18}
              weight="duotone"
              className="text-text-tertiary"
              aria-hidden="true"
            />
          </span>
          <div className="min-w-0 flex-1 overflow-hidden">
            <TruncateText
              as="p"
              className="max-w-full text-sm font-medium text-text-primary"
            >
              {props.currentBranch?.name ??
                props.t('stock.filters.selectBranch')}
            </TruncateText>
            <TruncateText
              as="p"
              className="max-w-full text-xs text-text-tertiary"
            >
              {formatBranchLocation(
                props.currentBranch,
                props.t('switchClinic.modal.noAddress')
              )}
            </TruncateText>
          </div>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-64 p-1.5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex flex-col gap-0.5">
          {props.branches.map((branch) => (
            <button
              key={branch.id}
              type="button"
              className={cn(
                'flex min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-start transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                'hover:bg-background-surface',
                branch.id === props.visit.branchId && 'bg-primary/5'
              )}
              onClick={(event) => {
                event.stopPropagation();
                props.onSelect(branch.id);
              }}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background-elevated">
                <BuildingsIcon
                  size={18}
                  weight="duotone"
                  className="text-text-tertiary"
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0 flex-1 overflow-hidden">
                <TruncateText
                  as="p"
                  className="max-w-full text-sm font-medium text-text-primary"
                >
                  {branch.name}
                </TruncateText>
                <TruncateText
                  as="p"
                  className="max-w-full text-xs text-text-tertiary"
                >
                  {formatBranchLocation(
                    branch,
                    props.t('switchClinic.modal.noAddress')
                  )}
                </TruncateText>
              </div>
              {branch.id === props.visit.branchId && (
                <CheckIcon
                  size={16}
                  weight="bold"
                  className="ms-auto shrink-0 text-primary"
                  aria-hidden="true"
                />
              )}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
