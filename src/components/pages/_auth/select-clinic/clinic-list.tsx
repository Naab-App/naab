import { Buildings, CheckIcon, StethoscopeIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { SelectClinicHook } from '@/hooks/pages/_auth/select-clinic';
import { cn } from '@/utils/common';

interface ClinicListProps {
  selectClinic: SelectClinicHook;
}

interface ClinicCardProps {
  id: string;
  name: string;
  ownerName: string | null;
  isSelected: boolean;
  hasAccess: boolean;
  onSelect: (id: string) => void;
}

function ClinicCard(props: ClinicCardProps) {
  const { t } = useTranslation();
  // const isDisabled = !props.hasAccess;
  const isDisabled = false;
  return (
    <button
      type="button"
      onClick={() => !isDisabled && props.onSelect(props.id)}
      disabled={isDisabled}
      className={cn(
        'flex items-center outline-none justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 transition-colors duration-150 text-start w-full',
        isDisabled
          ? 'cursor-not-allowed opacity-60'
          : props.isSelected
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
          <div className="flex items-center gap-x-2">
            <p className="text-text-primary text-sm font-medium">
              {props.name}
            </p>
            {/* {!props.hasAccess && (
              <Badge variant="destructive" className="text-[10px] px-1.5 py-0.5 h-auto">
                {t('switchClinic.subscriptionExpired')}
              </Badge>
            )} */}
          </div>
          <p className="text-text-secondary text-xs">
            {props.ownerName
              ? t('switchClinic.clinicOwner', { name: props.ownerName })
              : t('switchClinic.noOwner')}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-x-2">
        {props.isSelected && props.hasAccess && (
          <CheckIcon weight="regular" className="size-5" />
        )}
      </div>
    </button>
  );
}

export function ClinicList(props: ClinicListProps) {
  const { t } = useTranslation();

  if (
    props.selectClinic.isLoadingInvitations ||
    props.selectClinic.clinics.length === 0
  ) {
    return null;
  }

  return (
    <ScrollArea className="max-h-[300px]">
      {props.selectClinic.clinics.length === 0 ? (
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
          {props.selectClinic.clinics.map((clinic) => (
            <ClinicCard
              key={clinic.id}
              id={clinic.id!}
              name={clinic.name}
              ownerName={clinic.ownerName}
              hasAccess={clinic.hasAccess}
              isSelected={props.selectClinic.selectedClinicId === clinic.id}
              onSelect={props.selectClinic.handleSelect}
            />
          ))}
        </div>
      )}
    </ScrollArea>
  );
}
