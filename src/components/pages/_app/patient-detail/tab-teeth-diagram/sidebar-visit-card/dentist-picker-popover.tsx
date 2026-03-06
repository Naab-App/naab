import type { VisitResponse } from '@/api/visits/types';
import { CheckIcon, UserIcon } from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';

interface DentistPickerPopoverProps {
  visit: VisitResponse;
  dentists: TeethDiagramHook['dentistOptions'];
  currentDentist: TeethDiagramHook['dentistOptions'][number] | undefined;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (dentistId: string) => void;
  t: TFunction;
}

export function DentistPickerPopover(props: DentistPickerPopoverProps) {
  return (
    <Popover open={props.isOpen} onOpenChange={props.onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={
            props.currentDentist?.user.name ?? props.t('common.unknownDoctor')
          }
          className="flex h-11 w-full min-w-0 items-center justify-start gap-2 overflow-hidden rounded-lg py-1 ps-1 pe-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 hover:bg-secondary cursor-pointer"
          onClick={(event) => event.stopPropagation()}
        >
          {props.currentDentist ? (
            <UserAvatar
              name={props.currentDentist.user.name}
              imageUrl={props.currentDentist.user.image}
              size="sm"
              className="size-9 shrink-0"
            />
          ) : (
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background-surface">
              <UserIcon
                size={18}
                weight="duotone"
                className="text-text-tertiary"
                aria-hidden="true"
              />
            </span>
          )}
          <div className="min-w-0 flex-1 overflow-hidden">
            <TruncateText
              as="p"
              className="max-w-full text-sm font-medium text-text-primary"
            >
              {props.currentDentist?.user.name ??
                props.visit.dentistName ??
                props.t('common.unknownDoctor')}
            </TruncateText>
            <TruncateText
              as="p"
              className="max-w-full text-xs text-text-tertiary"
            >
              {props.t('common.dentist')}
            </TruncateText>
          </div>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="p-1.5 w-56"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex flex-col gap-0.5">
          {props.dentists.map((dentist) => (
            <button
              key={dentist.id}
              type="button"
              className={cn(
                'flex min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-start transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                'hover:bg-background-surface',
                dentist.id === props.visit.dentistId && 'bg-primary/5'
              )}
              onClick={(event) => {
                event.stopPropagation();
                props.onSelect(dentist.id);
              }}
            >
              <UserAvatar
                name={dentist.user.name}
                imageUrl={dentist.user.image}
                size="sm"
              />
              <TruncateText className="min-w-0 max-w-full text-sm font-medium text-text-primary">
                {dentist.user.name}
              </TruncateText>
              {dentist.id === props.visit.dentistId && (
                <CheckIcon
                  size={16}
                  weight="bold"
                  className="text-primary shrink-0 ms-auto"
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
