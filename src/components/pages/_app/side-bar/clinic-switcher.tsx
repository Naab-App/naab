import { api } from '@/api';
import { Buildings, CaretUpDownIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useSwitchClinicModal } from '@/hooks/pages/_app/side-bar/switch-clinic-modal';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { cn } from '@/utils/common/cn';

interface ClinicSwitcherProps {
  sidebar: SidebarHook;
}

export function ClinicSwitcher(props: ClinicSwitcherProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const switchClinicModal = useSwitchClinicModal();

  const handleSwitchClinic = () => {
    navigate({ to: '/select-clinic' });
  };

  const handlePrefetchUserInvitations = () => {
    void queryClient.ensureQueryData(
      api.clinics.queryOptions.userInvitations()
    );
  };

  return (
    <button
      type="button"
      onClick={handleSwitchClinic}
      onMouseEnter={handlePrefetchUserInvitations}
      onFocus={handlePrefetchUserInvitations}
      className={cn(
        'flex gap-x-3 justify-end items-center border-t bg-background-base py-3 transition-[padding,background-color] duration-300 mt-auto hover:bg-background-surface cursor-pointer',
        props.sidebar.isOpen ? 'px-3' : 'px-4'
      )}
    >
      <div className="flex gap-x-3 items-center flex-1">
        <Avatar className="size-10">
          {switchClinicModal.activeClinic?.logo && (
            <AvatarImage
              src={switchClinicModal.activeClinic.logo}
              alt={switchClinicModal.activeClinic?.name ?? ''}
            />
          )}
          <AvatarFallback className="bg-background-elevated">
            <Buildings
              className="size-5 text-text-secondary"
              weight="regular"
            />
          </AvatarFallback>
        </Avatar>
        <div
          className={cn(
            'flex flex-col gap-x-1 whitespace-nowrap transition-opacity duration-300 text-start',
            props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
          )}
        >
          <TruncateText as="p" className="text-sm max-w-40">
            {switchClinicModal.activeClinic?.name ?? '...'}
          </TruncateText>
          <TruncateText as="p" className="text-xs text-text-tertiary max-w-40">
            {t('settings.billing.limits.branches', {
              count: switchClinicModal.branchCount
            })}
          </TruncateText>
        </div>
      </div>
      <div
        className={cn(
          'text-text-tertiary transition-opacity duration-300',
          !props.sidebar.isOpen && 'translate-x-2'
        )}
      >
        <CaretUpDownIcon className="size-5" weight="regular" />
      </div>
    </button>
  );
}
