import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/common';

interface StaffListItemProps {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  isSelected: boolean;
  isDentist: boolean;
  onClick: () => void;
}

export function StaffListItem(props: StaffListItemProps) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={props.onClick}
      className={cn(
        'w-full flex items-center gap-3 px-3 cursor-pointer py-2.5 rounded-lg transition-colors text-start',
        props.isSelected
          ? 'bg-primary/10 border border-primary/20'
          : 'hover:bg-background-surface border border-transparent'
      )}
    >
      <UserAvatar
        name={props.name}
        imageUrl={props.image}
        size="sm"
        variant={props.isSelected ? 'default' : 'soft'}
      />
      <div className="flex-1 min-w-0">
        <TruncateText
          as="p"
          className={cn(
            'font-medium text-sm',
            props.isSelected ? 'text-primary' : 'text-text-primary'
          )}
        >
          {props.name}
        </TruncateText>
        <div className="flex items-center gap-1.5 mt-0.5">
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
            {t(`staff.roles.${props.role}`)}
          </Badge>
          {props.isDentist && props.role !== 'dentist' && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
              {t('staff.roles.dentist')}
            </Badge>
          )}
        </div>
      </div>
    </button>
  );
}
