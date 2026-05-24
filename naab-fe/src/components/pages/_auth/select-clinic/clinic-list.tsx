import { Buildings } from '@phosphor-icons/react';
import { ScrollableListContainer } from '@/components/common/scrollable-list-container';
import { ClinicCard } from '@/components/pages/_auth/select-clinic/clinic-card';
import { InvitationCard } from '@/components/pages/_auth/select-clinic/invitation-card';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import type { SelectClinicHook } from '@/hooks/pages/_auth/select-clinic';
import { useClinicList } from '@/hooks/pages/_auth/select-clinic/clinic-list';

interface ClinicListProps {
  selectClinic: SelectClinicHook;
}

export function ClinicList(props: ClinicListProps) {
  const clinicList = useClinicList(props);

  if (clinicList.isEmpty) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Buildings className="size-5" />
          </EmptyMedia>
          <EmptyTitle>{clinicList.emptyTitle}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="max-h-[258px]">
      <ScrollableListContainer
        className="max-h-[258px] min-w-0"
        containerRef={props.selectClinic.scrollContainerRef}
      >
        <div className="flex min-w-0 flex-col gap-y-3">
          {props.selectClinic.unifiedList.map((item) => {
            if (item.type === 'invitation') {
              return (
                <InvitationCard
                  key={`invitation-${item.id}`}
                  item={item}
                  onAccept={props.selectClinic.handleAcceptInvitation}
                  onReject={props.selectClinic.handleRejectInvitation}
                  onCardClick={props.selectClinic.acceptInvitationDialog.open}
                  isAccepting={props.selectClinic.acceptingId === item.id}
                  isRejecting={props.selectClinic.rejectingId === item.id}
                  isLeaving={props.selectClinic.leavingIds.has(item.id)}
                  isHighlighted={
                    props.selectClinic.highlightedInvitationId === item.id
                  }
                  onExitComplete={() =>
                    props.selectClinic.handleRemoveFromLeaving(item.id)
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
                role={item.role}
                isSelected={props.selectClinic.selectedClinicId === item.id}
                onSelect={props.selectClinic.handleSelect}
              />
            );
          })}
        </div>
      </ScrollableListContainer>
    </div>
  );
}
