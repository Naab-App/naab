import type { VisitResponse } from '@/lib/convex/data/visits';
import { CheckIcon, UserIcon } from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { Combobox } from '@/components/ui/combobox';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';

interface DentistPickerPopoverProps {
  visit: VisitResponse;
  dentists: TeethDiagramHook['dentistOptions'];
  currentDentist: TeethDiagramHook['dentistOptions'][number] | undefined;
  isLoading?: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (dentistId: string) => void;
  t: TFunction;

  triggerClassName?: string;
  contentAlign?: 'start' | 'center' | 'end';
  contentClassName?: string;
  interactionDisabled?: boolean;
}

export function DentistPickerPopover(props: DentistPickerPopoverProps) {
  return (
    <Combobox
      open={props.isOpen}
      onOpenChange={(open) => {
        if (props.interactionDisabled && open) {
          return;
        }
        props.onOpenChange(open);
      }}
      disabled={props.interactionDisabled}
      items={props.dentists}
      value={props.visit.dentistId}
      onValueChange={props.onSelect}
      getItemValue={(dentist) => dentist.id}
      getItemLabel={(dentist) => dentist.user.name}
      isLoading={props.isLoading}
      loadingLabel={props.t('common.loading')}
      emptyLabel={props.t('teethDiagram.noDentistsToShow')}
      matchTriggerWidth
      align={props.contentAlign ?? 'start'}
      contentClassName={cn('overflow-x-hidden', props.contentClassName)}
      itemClassName="rounded-lg px-2.5 py-2 gap-2.5"
      motionKey="visit-dentist-picker-highlight"
      stopPropagation
      renderTrigger={() => (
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
              color={props.currentDentist.color}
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
            className="min-w-0 flex-1 w-fit max-w-fit text-start text-sm leading-4 font-medium text-text-primary"
          >
            {props.currentDentist?.user.name ??
              props.visit.dentistName ??
              props.t('common.unknownDoctor')}
          </TruncateText>
        </button>
      )}
      renderOption={(dentist, ctx) => (
        <>
          <UserAvatar
            name={dentist.user.name}
            imageUrl={dentist.user.image}
            color={dentist.color}
            size="sm"
          />
          <TruncateText className="w-fit min-w-0 max-w-full text-start text-sm font-medium text-text-primary">
            {dentist.user.name}
          </TruncateText>
          {ctx.selected && (
            <CheckIcon
              size={16}
              weight="bold"
              className="text-primary shrink-0 ms-auto"
            />
          )}
        </>
      )}
    />
  );
}
