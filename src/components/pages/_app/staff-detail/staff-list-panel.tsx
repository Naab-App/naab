import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail';

import { StaffListItem } from './staff-list-item';

interface StaffListPanelProps {
  staffDetail: UseStaffDetailHook;
}

export function StaffListPanel(props: StaffListPanelProps) {
  const { t } = useTranslation();
  const staffDetail = props.staffDetail;

  return (
    <div className="flex flex-col h-full border-e border-border-default bg-background-base">
      <div className="p-4 border-b border-border-default">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-text-tertiary" />
          <Input
            type="text"
            placeholder={t('staffPermissions.searchPlaceholder')}
            value={staffDetail.searchQuery}
            onChange={(e) => staffDetail.setSearchQuery(e.target.value)}
            className="ps-9"
          />
        </div>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2 flex flex-col gap-0.5">
          {staffDetail.filteredMembers.map((member) => (
            <StaffListItem
              key={member.id}
              id={member.id}
              name={member.name}
              email={member.email}
              image={member.image}
              role={member.role}
              isSelected={member.id === staffDetail.selectedMemberId}
              isDentist={member.isDentist}
              onClick={() => staffDetail.selectMember(member.id)}
            />
          ))}
          {staffDetail.filteredMembers.length === 0 && (
            <div className="py-8 text-center text-text-tertiary text-sm">
              {t('common.noResults')}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
