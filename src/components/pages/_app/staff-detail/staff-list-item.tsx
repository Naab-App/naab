import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail/staff-detail';
import { cn } from '@/utils/common/cn';

interface StaffListItemProps {
  staffListItem: {
    member: UseStaffDetailHook['filteredMembers'][number];
    isSelected: boolean;
    onClick: () => void;
  };
}

export function StaffListItem(props: StaffListItemProps) {
  const { t } = useTranslation();
  const { staffListItem } = props;
  const { member } = staffListItem;

  return (
    <button
      type="button"
      onClick={staffListItem.onClick}
      className={cn(
        'w-full flex items-center gap-3 px-3 cursor-pointer py-2.5 rounded-lg transition-colors text-start',
        staffListItem.isSelected
          ? 'bg-primary/10 border border-primary/20'
          : 'hover:bg-background-surface border border-transparent'
      )}
    >
      <UserAvatar
        name={member.name}
        imageUrl={member.image}
        size="sm"
        variant={staffListItem.isSelected ? 'default' : 'soft'}
      />
      <div className="flex-1 min-w-0">
        <TruncateText
          as="p"
          className={cn(
            'font-medium text-sm',
            staffListItem.isSelected ? 'text-primary' : 'text-text-primary'
          )}
        >
          {member.name}
        </TruncateText>
        <div className="flex items-center gap-1.5 mt-0.5">
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
            {t(`staff.roles.${member.role}`)}
          </Badge>
          {member.isDentist && member.role !== 'dentist' && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
              {t('staff.roles.dentist')}
            </Badge>
          )}
        </div>
      </div>
    </button>
  );
}
