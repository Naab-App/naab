import {
  Buildings,
  CheckIcon,
  SpinnerIcon,
  StethoscopeIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { SwitchClinicModalHook } from '@/hooks/pages/_app/side-bar/switch-clinic-modal';
import { cn } from '@/utils/common';

interface ClinicListProps {
  switchClinicModal: SwitchClinicModalHook;
}

interface ClinicCardProps {
  id: string;
  name: string;
  ownerName: string | null;
  isSelected: boolean;
  isActive: boolean;
  onSelect: (id: string) => void;
}

interface ClinicCardComponentProps {
  props: ClinicCardProps;
}

function ClinicCard(props: ClinicCardComponentProps) {
  const { t } = useTranslation();
  const cardProps = props.props;

  return (
    <button
      type="button"
      onClick={() => cardProps.onSelect(cardProps.id)}
      className={cn(
        'flex items-center outline-none justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 transition-colors duration-150 text-start w-full',
        cardProps.isSelected
          ? 'border-border-dark cursor-default bg-base'
          : 'cursor-pointer hover:bg-background-surface active:bg-background-surface/70 focus-within:bg-background-elevated/80 focus-visible:border-border-dark'
      )}
    >
      <div className="flex items-center gap-x-3">
        <div className="flex size-11 rounded-full bg-background-elevated full-center">
          <StethoscopeIcon
            className="size-6 text-text-secondary"
            weight="regular"
          />
        </div>
        <div className="flex flex-col gap-y-1">
          <p className="text-text-primary text-sm font-medium flex gap-x-1">
            {cardProps.name}
            {cardProps.isActive && (
              <span className="text-xs text-text-tertiary bg-background-elevated px-2 py-0.5 rounded-full">
                {t('switchClinic.modal.currentLabel')}
              </span>
            )}
          </p>
          <p className="text-text-secondary text-xs">
            {cardProps.ownerName
              ? t('switchClinic.clinicOwner', { name: cardProps.ownerName })
              : t('switchClinic.noOwner')}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-x-2">
        {cardProps.isSelected && (
          <CheckIcon weight="regular" className="size-5" />
        )}
      </div>
    </button>
  );
}

export function ClinicList(props: ClinicListProps) {
  const { t } = useTranslation();

  return (
    <ScrollArea className="max-h-[300px] px-6">
      {props.switchClinicModal.isLoading ? (
        <Empty className="border-0 p-0 py-8">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="mx-auto">
              <SpinnerIcon className="size-5 animate-spin" />
            </EmptyMedia>
            <EmptyTitle>{t('commandPalette.loading')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : props.switchClinicModal.clinics.length === 0 ? (
        <Empty className="border-0 p-0 py-8">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="mx-auto">
              <Buildings className="size-5" />
            </EmptyMedia>
            <EmptyTitle>{t('createClinic.profileCard.noClinics')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-y-3">
          {props.switchClinicModal.clinics.map((clinic) => (
            <ClinicCard
              key={clinic.id}
              props={{
                id: clinic.id!,
                name: clinic.name,
                ownerName: clinic.ownerName,
                isSelected:
                  props.switchClinicModal.selectedClinicId === clinic.id,
                isActive: props.switchClinicModal.activeClinicId === clinic.id,
                onSelect: props.switchClinicModal.handleSelect
              }}
            />
          ))}
        </div>
      )}
    </ScrollArea>
  );
}
