import { Buildings, CheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/utils/common/cn';

interface ClinicCardProps {
  id: string;
  name: string;
  logo: string | null;
  ownerName: string | null;
  role?: string | null;
  isSelected: boolean;
  hasAccess: boolean;
  onSelect: (id: string) => void;
}

export function ClinicCard(props: ClinicCardProps) {
  const { t } = useTranslation();
  const isDisabled = !props.hasAccess;

  return (
    <button
      type="button"
      data-select-clinic-card=""
      onClick={() => !isDisabled && props.onSelect(props.id)}
      disabled={isDisabled}
      className={cn(
        'flex min-w-0 items-center outline-none justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 transition-colors duration-150 text-start w-full overflow-hidden',
        isDisabled
          ? 'cursor-not-allowed opacity-60'
          : props.isSelected
            ? 'border-border-dark cursor-default'
            : 'cursor-pointer hover:bg-background-surface active:bg-background-surface/70 focus-within:bg-background-elevated/80 focus-visible:border-border-dark'
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-x-3 overflow-hidden">
        <Avatar className="size-11 shrink-0">
          {props.logo && <AvatarImage src={props.logo} alt={props.name} />}
          <AvatarFallback className="bg-background-elevated">
            <Buildings
              className="size-6 text-text-secondary"
              weight="regular"
            />
          </AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-y-1 min-w-0">
          <div className="flex items-center gap-x-2 min-w-0 overflow-hidden">
            <TruncateText
              as="p"
              className="!max-w-[140px] text-text-primary text-sm font-medium"
            >
              {props.name}
            </TruncateText>
          </div>
          <TruncateText
            as="p"
            className="text-text-secondary text-xs max-w-[220px] text-start"
          >
            {props.role
              ? t('selectClinic.invitations.roleLabel', {
                  role: t(`staff.roles.${props.role}`)
                })
              : props.ownerName
                ? t('switchClinic.clinicOwner', { name: props.ownerName })
                : t('switchClinic.noOwner')}
          </TruncateText>
        </div>
      </div>
      <div className="flex items-center gap-x-2 shrink-0">
        {props.isSelected && props.hasAccess && (
          <CheckIcon weight="regular" className="size-5" />
        )}
      </div>
    </button>
  );
}
