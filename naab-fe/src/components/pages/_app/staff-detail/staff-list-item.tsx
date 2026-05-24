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
  const member = props.staffListItem.member;

  return (
    <button
      type="button"
      onClick={props.staffListItem.onClick}
      className={cn(
        'w-full flex items-center gap-3 px-3 cursor-pointer py-2.5 rounded-lg transition-colors text-start',
        props.staffListItem.isSelected
          ? 'bg-primary/10 border border-primary/20'
          : 'hover:bg-background-surface border border-transparent'
      )}
    >
      <UserAvatar
        name={member.name}
        imageUrl={member.image}
        color={member.color}
        size="sm"
        variant={props.staffListItem.isSelected ? 'default' : 'soft'}
      />
      <div className="min-w-0">
        <TruncateText
          as="p"
          className={cn(
            'font-medium text-sm',
            props.staffListItem.isSelected
              ? 'text-primary'
              : 'text-text-primary'
          )}
        >
          {member.name}
        </TruncateText>
        <div className="flex items-center gap-1.5 mt-0.5">
          <Badge variant="outline" size="sm">
            {t(`staff.roles.${member.role}`)}
          </Badge>
          {member.isDentist && member.role !== 'dentist' && (
            <Badge variant="secondary" size="sm">
              {t('staff.roles.dentist')}
            </Badge>
          )}
        </div>
      </div>
    </button>
  );
}
