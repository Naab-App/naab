import { Buildings, CheckIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useClinicCard } from '@/hooks/pages/_auth/select-clinic/clinic-card';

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
  const clinicCard = useClinicCard(props);

  return (
    <button
      type="button"
      data-select-clinic-card=""
      onClick={clinicCard.handleSelect}
      className={clinicCard.rootClassName}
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
            {clinicCard.subtitle}
          </TruncateText>
        </div>
      </div>
      <div className="flex items-center gap-x-2 shrink-0">
        {props.isSelected && <CheckIcon weight="regular" className="size-5" />}
      </div>
    </button>
  );
}
