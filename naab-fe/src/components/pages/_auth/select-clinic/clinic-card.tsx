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
  onSelect: (id: string) => void;
}

export function ClinicCard(props: ClinicCardProps) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      data-select-clinic-card=""
      onClick={() => props.onSelect(props.id)}
      className={cn(
        'flex min-w-0 items-center outline-none justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 transition-colors duration-150 text-start w-full overflow-hidden',
        props.isSelected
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
        <div className="flex min-w-0 flex-1 flex-col items-start gap-y-1 overflow-hidden">
          <div className="flex min-w-0 items-center gap-x-2 overflow-hidden">
            <TruncateText
              as="p"
              className="w-fit min-w-0 max-w-64 text-start text-sm font-medium text-text-primary"
            >
              {props.name}
            </TruncateText>
          </div>
          <TruncateText
            as="p"
            className="w-fit min-w-0 max-w-64 text-start text-xs text-text-secondary"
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
        {props.isSelected && <CheckIcon weight="regular" className="size-5" />}
      </div>
    </button>
  );
}
