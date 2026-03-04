import { useRef } from 'react';
import { Buildings, CaretDownIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { ClinicCard } from '@/components/pages/_auth/select-clinic/clinic-card';
import { InvitationCard } from '@/components/pages/_auth/select-clinic/invitation-card';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { useBottomScrollAwareness } from '@/hooks/common/use-bottom-scroll-awareness';
import type { SelectClinicHook } from '@/hooks/pages/_auth/select-clinic';
import { cn } from '@/utils/common/cn';

interface ClinicListProps {
  selectClinic: SelectClinicHook;
}

export function ClinicList(props: ClinicListProps) {
  const { t } = useTranslation();
  const { selectClinic } = props;
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const showBelowAwareness = useBottomScrollAwareness(scrollContainerRef, {
    minOverflowToShow: 1
  });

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
    <div className="relative">
      <div
        ref={scrollContainerRef}
        className="max-h-[258px] min-w-0 overflow-y-auto hide-scrollbar"
      >
        <div className="flex min-w-0 flex-col gap-y-3">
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
      </div>
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-2 z-10 flex justify-center transition-opacity duration-300',
          showBelowAwareness ? 'opacity-100' : 'opacity-0'
        )}
      >
        <CaretDownIcon
          className="size-4 text-text-secondary animate-scroll-hint-down"
          weight="bold"
        />
      </div>
    </div>
  );
}
