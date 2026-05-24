import { TranslateIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useGuestQuickActions } from '@/hooks/pages/_auth/guest-quick-actions';
import { cn } from '@/utils/common/cn';

export function GuestQuickActions() {
  const { t } = useTranslation();
  const guestQuickActions = useGuestQuickActions();

  return (
    <div className="flex gap-x-2 absolute top-3 start-3 z-20">
      <div className="relative">
        <button
          ref={guestQuickActions.buttonRef}
          type="button"
          onClick={guestQuickActions.handleClick}
          onPointerDown={guestQuickActions.handlePointerDown}
          onPointerUp={guestQuickActions.handlePointerEnd}
          onPointerCancel={guestQuickActions.handlePointerEnd}
          onPointerLeave={guestQuickActions.handlePointerEnd}
          onContextMenu={guestQuickActions.handleContextMenu}
          className="peer relative inline-flex shrink-0 size-9 p-0 items-center justify-center rounded-lg border border-transparent text-sm outline-none cursor-pointer overflow-hidden transition-all duration-100 hover:text-secondary-foreground hover:bg-secondary active:bg-secondary-active focus-visible:bg-secondary focus-visible:ring-0.4 touch-manipulation select-none"
        >
          <TranslateIcon weight="regular" className="size-5 shrink-0" />
        </button>
        <span
          role="tooltip"
          data-pinned={guestQuickActions.isTooltipPinned ? 'true' : undefined}
          className={cn(
            'pointer-events-none absolute top-full start-0 z-50 mt-1 whitespace-nowrap rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md shadow-black/5 opacity-0',
            !guestQuickActions.isLanguageChanging &&
              'origin-top-left rtl:origin-top-right scale-[0.98] transition-[opacity,scale] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] peer-hover:scale-100 peer-hover:opacity-100 peer-focus-visible:scale-100 peer-focus-visible:opacity-100 data-[pinned=true]:scale-100 data-[pinned=true]:opacity-100'
          )}
        >
          {t('common.tooltips.changeLanguage')}
        </span>
      </div>
    </div>
  );
}
