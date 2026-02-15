import { Buildings } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { ClinicCard } from '@/components/dialogts/pages/_app/side-bar/switch-clinic-modal/clinic-card';
import { InvitationCard } from '@/components/dialogts/pages/_app/side-bar/switch-clinic-modal/invitation-card';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { SwitchClinicModalHook } from '@/hooks/pages/_app/side-bar/switch-clinic-modal';

interface ClinicListProps {
  switchClinicModal: SwitchClinicModalHook;
}

export function ClinicList(props: ClinicListProps) {
  const { t } = useTranslation();
  const { switchClinicModal } = props;

  const isEmpty = switchClinicModal.unifiedList.length === 0;

  if (isEmpty) {
    return (
      <div className="px-6">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Buildings className="size-5" />
            </EmptyMedia>
            <EmptyTitle>{t('createClinic.profileCard.noClinics')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      </div>
    );
  }

  return (
    <ScrollArea className="max-h-[50dvh] md:max-h-[300px] px-6 overflow-y-auto">
      <div className="flex min-w-0 flex-col gap-y-3 overflow-hidden">
        {switchClinicModal.unifiedList.map((item) => {
          if (item.type === 'invitation') {
            return (
              <InvitationCard
                key={`invitation-${item.id}`}
                item={item}
                isAccepting={
                  switchClinicModal.acceptingInvitationId === item.id
                }
                isRejecting={
                  switchClinicModal.rejectingInvitationId === item.id
                }
                isLeaving={switchClinicModal.leavingIds.has(item.id)}
                onAccept={switchClinicModal.handleAcceptInvitation}
                onReject={switchClinicModal.handleRejectInvitation}
                onExitComplete={() =>
                  switchClinicModal.handleRemoveFromLeaving(item.id)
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
              isSelected={switchClinicModal.selectedClinicId === item.id}
              isActive={switchClinicModal.activeClinicId === item.id}
              onSelect={switchClinicModal.handleSelect}
            />
          );
        })}
      </div>
    </ScrollArea>
  );
}
