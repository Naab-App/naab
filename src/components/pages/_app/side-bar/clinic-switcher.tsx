import { BuildingOfficeIcon, CaretUpDownIcon } from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import type { SidebarHook } from '@/hooks/pages/_app';
import { useSwitchClinicModal } from '@/hooks/pages/_app/side-bar/switch-clinic-modal';
import { cn } from '@/utils/common';

interface ClinicSwitcherProps {
  sidebar: SidebarHook;
}

export function ClinicSwitcher(props: ClinicSwitcherProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const switchClinicModal = useSwitchClinicModal();

  const handleSwitchClinic = () => {
    navigate({ to: '/select-clinic' });
  };

  return (
    <button
      type="button"
      onClick={handleSwitchClinic}
      className={cn(
        'flex gap-x-3 justify-end items-center border-t bg-background-base py-3 transition-all duration-300 mt-auto hover:bg-background-surface cursor-pointer',
        props.sidebar.isOpen ? 'px-3' : 'px-4'
      )}
    >
      <div className="flex gap-x-3 items-center flex-1">
        <div className="bg-background-elevated p-2 rounded-full">
          <BuildingOfficeIcon
            className="size-6 text-text-secondary"
            weight="regular"
          />
        </div>
        <div
          className={cn(
            'flex flex-col gap-x-1 whitespace-nowrap transition-opacity duration-300 text-start',
            props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
          )}
        >
          <TruncateText
            as="p"
            className="text-sm max-w-40"
          >
            {switchClinicModal.activeClinic?.name ?? '...'}
          </TruncateText>
          <TruncateText
            as="p"
            className="text-xs text-text-tertiary max-w-40"
          >
            {t('settings.billing.limits.branches', {
              count: switchClinicModal.branchCount
            })}
          </TruncateText>
        </div>
      </div>
      <div
        className={cn(
          'text-text-tertiary transition-opacity duration-300',
          props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
        )}
      >
        <CaretUpDownIcon className="size-5" weight="regular" />
      </div>
    </button>
  );
}
