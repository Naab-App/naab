import { Buildings } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { ClinicCard } from '@/components/pages/_auth/select-clinic/clinic-card';
import { InvitationCard } from '@/components/pages/_auth/select-clinic/invitation-card';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { SelectClinicHook } from '@/hooks/pages/_auth/select-clinic';

interface ClinicListProps {
  selectClinic: SelectClinicHook;
}

export function ClinicList(props: ClinicListProps) {
  const { t } = useTranslation();
  const { selectClinic } = props;

  if (selectClinic.isLoadingInvitations) {
    return null;
  }

  const isEmpty = selectClinic.unifiedList.length === 0;

  if (isEmpty) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Buildings className="size-5" />
          </EmptyMedia>
          <EmptyTitle>{t('createClinic.profileCard.noClinics')}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <ScrollArea className="max-h-[300px]">
      <div className="flex min-w-0 flex-col gap-y-3 overflow-hidden">
        {selectClinic.unifiedList.map((item) => {
          if (item.type === 'invitation') {
            return (
              <InvitationCard
                key={`invitation-${item.id}`}
                item={item}
                onAccept={selectClinic.handleAcceptInvitation}
                onReject={selectClinic.handleRejectInvitation}
                isAccepting={selectClinic.acceptingId === item.id}
                isRejecting={selectClinic.rejectingId === item.id}
                isLeaving={selectClinic.leavingIds.has(item.id)}
                onExitComplete={() =>
                  selectClinic.handleRemoveFromLeaving(item.id)
                }
              />
            );
          }

          return (
            <ClinicCard
              key={item.id}
              id={item.id}
              name={item.name}
              logo={item.logo}
              ownerName={item.ownerName}
              hasAccess={item.hasAccess ?? true}
              isSelected={selectClinic.selectedClinicId === item.id}
              onSelect={selectClinic.handleSelect}
            />
          );
        })}
      </div>
    </ScrollArea>
  );
}
