import { Buildings, CheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/utils/common/cn';

interface ClinicCardProps {
  id: string;
  name: string;
  logo: string | null;
  ownerName: string | null;
  isSelected: boolean;
  isActive: boolean;
  onSelect: (id: string) => void;
}

export function ClinicCard(props: ClinicCardProps) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onMouseDown={() => props.onSelect(props.id)}
      className={cn(
        'flex items-center outline-none justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 transition-colors duration-150 text-start w-full',
        props.isSelected
          ? 'border-border-dark cursor-default bg-base'
          : 'cursor-pointer hover:bg-background-surface active:bg-background-surface/70 focus-within:bg-background-elevated/80 focus-visible:border-border-dark'
      )}
    >
      <div className="flex items-center gap-x-3">
        <Avatar className="size-11">
          {props.logo && <AvatarImage src={props.logo} alt={props.name} />}
          <AvatarFallback className="bg-background-elevated">
            <Buildings
              className="size-6 text-text-secondary"
              weight="regular"
            />
          </AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-y-1">
          <p className="text-text-primary text-sm font-medium flex gap-x-1">
            {props.name}
            {props.isActive && (
              <span className="text-xs text-text-tertiary bg-background-elevated px-2 py-0.5 rounded-full">
                {t('switchClinic.modal.currentLabel')}
              </span>
            )}
          </p>
          <p className="text-text-secondary text-xs">
            {props.ownerName
              ? t('switchClinic.clinicOwner', { name: props.ownerName })
              : t('switchClinic.noOwner')}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-x-2">
        {props.isSelected && <CheckIcon weight="regular" className="size-5" />}
      </div>
    </button>
  );
}
