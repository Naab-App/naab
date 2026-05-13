import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { StaffListItem } from '@/components/pages/_app/staff-detail/staff-list-item';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail/staff-detail';

interface StaffListPanelProps {
  staffDetail: UseStaffDetailHook;
}

export function StaffListPanel(props: StaffListPanelProps) {
  const { t } = useTranslation();
  const staffDetail = props.staffDetail;
  const hasEditableMembers = staffDetail.allMembers.some(
    (member) => member.role !== 'owner'
  );

  return (
    <div className="flex flex-col h-full border-e border-border-default bg-background-base">
      <div className="p-4 border-b border-border-default">
        <Input
          type="text"
          placeholder={t('staffPermissions.searchPlaceholder')}
          value={staffDetail.searchQuery}
          onChange={(e) => staffDetail.setSearchQuery(e.target.value)}
          prefixIcon={
            <MagnifyingGlassIcon className="size-4" weight="regular" />
          }
        />
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2 flex flex-col gap-0.5">
          {staffDetail.filteredMembers.map((member) => {
            const memberId = member.id;

            return (
              <StaffListItem
                key={memberId}
                staffListItem={{
                  member,
                  isSelected: memberId === staffDetail.selectedMemberId,
                  onClick: () => staffDetail.selectMember(memberId)
                }}
              />
            );
          })}
          {staffDetail.filteredMembers.length === 0 && (
            <div className="py-8 text-center text-text-tertiary text-sm">
              {staffDetail.searchQuery.trim() && hasEditableMembers
                ? t('common.dataTable.criteriaEmptyDescription')
                : t('staffPermissions.noMembers')}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
