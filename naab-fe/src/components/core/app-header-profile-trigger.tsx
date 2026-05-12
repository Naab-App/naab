import { useCallback, useRef } from 'react';
import { CaretDownIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { useDynamicPopoverTrigger } from '@/components/ui/dynamic-popover';
import { Skeleton } from '@/components/ui/skeleton';

interface AppHeaderProfileTriggerProps {
  userName: string;
  userImage: string | null;
  userColor?: string | null;
  userRole: string;
  isUserRoleLoading?: boolean;
}

export function AppHeaderProfileTrigger(props: AppHeaderProfileTriggerProps) {
  const { t } = useTranslation();
  const { ref, toggle, triggerProps } = useDynamicPopoverTrigger('profile', 1);
  const pointerToggleRef = useRef(false);

  const handleToggle = useCallback(() => {
    toggle();
  }, [toggle]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) {
        return;
      }

      pointerToggleRef.current = true;
      handleToggle();
    },
    [handleToggle]
  );

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (pointerToggleRef.current) {
        pointerToggleRef.current = false;

        return;
      }

      if (event.button === 0) {
        handleToggle();
      }
    },
    [handleToggle]
  );

  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      type="button"
      className="h-14 md:h-16 p-0 hover:bg-primary/5 rounded-none active:bg-primary/8 px-2.5 md:ps-3 md:pe-5 flex min-w-0 items-center gap-2 cursor-pointer outline-none group overflow-hidden"
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      onKeyDown={(e) =>
        (e.key === 'Enter' || e.key === ' ') &&
        (e.preventDefault(), handleToggle())
      }
      {...triggerProps}
    >
      <UserAvatar
        name={props.userName}
        imageUrl={props.userImage}
        color={props.userColor}
        size="md"
        showSkeletonWhileImageLoading
      />
      <div className="hidden min-w-0 max-w-32 flex-col items-start md:flex">
        <TruncateText
          as="p"
          className="w-fit min-w-0 max-w-32 text-start text-sm group-hover:text-primary duration-200 transition-colors"
        >
          {props.userName || t('settings.profile.noName')}
        </TruncateText>
        {props.isUserRoleLoading ? (
          <Skeleton className="h-3 w-[55px]" />
        ) : (
          <TruncateText
            as="p"
            className="w-fit min-w-0 max-w-32 text-start text-xs text-text-tertiary group-hover:text-text-secondary duration-200 transition-colors"
          >
            {t(`settings.profile.roles.${props.userRole}`, props.userRole)}
          </TruncateText>
        )}
      </div>
      <CaretDownIcon className="hidden md:block size-4.5 shrink-0 text-text-tertiary ms-1.5 group-hover:text-text-secondary duration-200 transition-colors" />
    </button>
  );
}
