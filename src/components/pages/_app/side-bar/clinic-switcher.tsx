import { api } from '@/api';
import { BuildingsIcon, CaretUpDownIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useSwitchClinicModal } from '@/hooks/pages/_app/side-bar/switch-clinic-modal';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';

interface ClinicSwitcherProps {
  sidebar: SidebarHook;
}

export function ClinicSwitcher(props: ClinicSwitcherProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const switchClinicModal = useSwitchClinicModal();
  const reduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const iconTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.3, ease: [0.4, 0, 0.2, 1] as const };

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
      onMouseDown={handleSwitchClinic}
      onMouseEnter={handlePrefetchUserInvitations}
      onFocus={handlePrefetchUserInvitations}
      className="flex justify-start items-center gap-x-3 border-t bg-background-base py-3 px-[13px] overflow-hidden transition-[background-color] duration-300 mt-auto hover:bg-background-surface cursor-pointer"
    >
      <Avatar className="size-10 shrink-0">
        {switchClinicModal.activeClinic?.logo && (
          <AvatarImage
            src={switchClinicModal.activeClinic.logo}
            alt={switchClinicModal.activeClinic?.name ?? ''}
          />
        )}
        <AvatarFallback className="bg-background-elevated relative">
          <AnimatePresence initial={false}>
            {props.sidebar.isOpen ? (
              <motion.span
                key="buildings"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={iconTransition}
                className="absolute inset-0 flex items-center justify-center"
              >
                <BuildingsIcon
                  className="size-4 text-text-secondary"
                  weight="regular"
                />
              </motion.span>
            ) : (
              <motion.span
                key="caret"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={iconTransition}
                className="absolute inset-0 flex items-center justify-center"
              >
                <CaretUpDownIcon
                  className="size-4 text-text-secondary"
                  weight="regular"
                />
              </motion.span>
            )}
          </AnimatePresence>
        </AvatarFallback>
      </Avatar>
      <div
        className={cn(
          'flex flex-col gap-x-1 whitespace-nowrap min-w-0 flex-1 text-start transition-opacity duration-300',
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
      <AnimatePresence initial={false}>
        {props.sidebar.isOpen && (
          <motion.div
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={iconTransition}
            className="text-text-tertiary shrink-0"
          >
            <CaretUpDownIcon className="size-4" weight="regular" />
          </motion.div>
        )}
      </AnimatePresence>
    </button>
  );
}
