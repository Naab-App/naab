import { BuildingsIcon, CaretUpDownIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import { useDirection } from '@/hooks/common/use-direction';
import { useMouseImmediatePress } from '@/hooks/common/use-mouse-immediate-press';
import type { ClinicSwitcherHook } from '@/hooks/pages/_app/side-bar';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { cn } from '@/utils/common/cn';

interface ClinicSwitcherProps {
  sidebar: SidebarHook;
  clinicSwitcher: ClinicSwitcherHook;
}

export function ClinicSwitcher(props: ClinicSwitcherProps) {
  const { t } = useTranslation();
  const direction = useDirection();
  const tooltipSide = direction === 'rtl' ? 'left' : 'right';
  const { bindPress } = useMouseImmediatePress();
  const switchClinicPress = useMemo(
    () => bindPress(() => props.clinicSwitcher.handleSwitchClinic()),
    [bindPress, props.clinicSwitcher.handleSwitchClinic]
  );

  const switcherButton = (
    <button
      type="button"
      onPointerDown={switchClinicPress.onPointerDown}
      onPointerUp={switchClinicPress.onPointerUp}
      onPointerCancel={switchClinicPress.onPointerCancel}
      onClick={switchClinicPress.onClick}
      onPointerEnter={props.clinicSwitcher.handlePrefetchSelectClinic}
      onFocusCapture={props.clinicSwitcher.handlePrefetchSelectClinic}
      className="flex justify-start items-center gap-x-3 border-t bg-background-base py-3 px-[13px] overflow-hidden transition-[background-color] duration-300 mt-auto hover:bg-background-surface cursor-pointer"
    >
      {props.clinicSwitcher.isActiveClinicLoading ? (
        <Skeleton className="size-10 rounded-full shrink-0" />
      ) : (
        <Avatar className="size-10 shrink-0">
          {props.clinicSwitcher.activeClinic?.logo && (
            <AvatarImage
              src={props.clinicSwitcher.activeClinic.logo}
              alt={props.clinicSwitcher.activeClinic?.name ?? ''}
              onLoadingStatusChange={(status) => {
                props.clinicSwitcher.setClinicImageLoadingStatus(
                  status as 'idle' | 'loading' | 'loaded' | 'error'
                );
              }}
            />
          )}
          {props.clinicSwitcher.shouldShowClinicImageSkeleton ? (
            <Skeleton
              aria-hidden="true"
              className="absolute inset-0 rounded-full"
            />
          ) : (
            <AvatarFallback className="bg-background-elevated relative">
              <AnimatePresence initial={false}>
                {props.sidebar.isOpen ? (
                  <motion.span
                    key="buildings"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={props.clinicSwitcher.iconTransition}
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
                    transition={props.clinicSwitcher.iconTransition}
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
          )}
        </Avatar>
      )}
      <div
        className={cn(
          'flex flex-col gap-x-1 whitespace-nowrap min-w-0 flex-1 text-start transition-opacity duration-300',
          props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
        )}
      >
        {props.clinicSwitcher.isActiveClinicLoading ? (
          <Skeleton className="h-4 w-28" />
        ) : (
          <TruncateText as="p" className="text-sm max-w-40">
            {props.clinicSwitcher.activeClinic?.name ?? '...'}
          </TruncateText>
        )}
        {props.clinicSwitcher.isBranchCountLoading ? (
          <Skeleton className="h-3 w-[55px]" />
        ) : (
          <TruncateText as="p" className="text-xs text-text-tertiary max-w-40">
            {props.clinicSwitcher.t('settings.billing.limits.branches', {
              count: props.clinicSwitcher.branchCount
            })}
          </TruncateText>
        )}
      </div>
      <AnimatePresence initial={false}>
        {props.sidebar.isOpen && (
          <motion.div
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={props.clinicSwitcher.iconTransition}
            className="text-text-tertiary shrink-0"
          >
            <CaretUpDownIcon className="size-4" weight="regular" />
          </motion.div>
        )}
      </AnimatePresence>
    </button>
  );

  return (
    <Tooltip disabled={props.sidebar.isOpen}>
      <TooltipTrigger className="w-full" render={switcherButton} />
      <TooltipPopup
        side={tooltipSide}
        sideOffset={8}
        className="max-w-xs whitespace-normal"
      >
        {t('switchClinic.modal.switchButton')}
      </TooltipPopup>
    </Tooltip>
  );
}
