import type { VisitResponse } from '@/lib/convex/data/visits';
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

  triggerClassName?: string;
  interactionDisabled?: boolean;
}

export function DentistPickerPopover(props: DentistPickerPopoverProps) {
  return (
    <Popover
      open={props.isOpen}
      onOpenChange={(open) => {
        if (props.interactionDisabled && open) {
          return;
        }
        props.onOpenChange(open);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={props.interactionDisabled}
          className={cn(
            'flex w-full min-w-0 cursor-pointer items-center gap-1 overflow-hidden border-0 shadow-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 hover:bg-foreground/4',
            props.triggerClassName ?? 'rounded-md bg-transparent py-0'
          )}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
        >
          {props.currentDentist ? (
            <UserAvatar
              name={props.currentDentist.user.name}
              imageUrl={props.currentDentist.user.image}
              size="sm"
              className="size-4 shrink-0 sm:size-4"
              fallbackClassName="bg-visit-card-doctor-avatar text-[0.5rem] leading-none text-text-primary"
            />
          ) : (
            <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-visit-card-doctor-avatar sm:size-4">
              <UserIcon
                size={12}
                weight="duotone"
                className="text-text-primary"
              />
            </span>
          )}
          <TruncateText
            as="p"
            className="w-fit min-w-0 max-w-full text-start text-sm leading-4 font-medium text-text-primary"
          >
            {props.currentDentist?.user.name ??
              props.visit.dentistName ??
              props.t('common.unknownDoctor')}
          </TruncateText>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) max-w-(--radix-popover-trigger-width) min-w-0 overflow-x-hidden p-1.5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex min-w-0 flex-col gap-0.5">
          {props.dentists.map((dentist) => (
            <button
              key={dentist.id}
              type="button"
              className={cn(
                'flex w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-lg px-2.5 py-2 text-start transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                'hover:bg-background-surface',
                dentist.id === props.visit.dentistId && 'bg-primary/5'
              )}
              onPointerDown={(event) => event.stopPropagation()}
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
              <TruncateText className="w-fit min-w-0 max-w-full text-start text-sm font-medium text-text-primary">
                {dentist.user.name}
              </TruncateText>
              {dentist.id === props.visit.dentistId && (
                <CheckIcon
                  size={16}
                  weight="bold"
                  className="text-primary shrink-0 ms-auto"
                />
              )}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
