import { CaretDownIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { useDynamicPopoverTrigger } from '@/components/ui/dynamic-popover';
import { Skeleton } from '@/components/ui/skeleton';

interface AppHeaderProfileTriggerProps {
  userName: string;
  userImage: string | null;
  userRole: string;
  isUserRoleLoading?: boolean;
}

export function AppHeaderProfileTrigger(props: AppHeaderProfileTriggerProps) {
  const { t } = useTranslation();
  const { ref, toggle, triggerProps } = useDynamicPopoverTrigger('profile', 1);

  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      type="button"
      className="h-14 md:h-16 p-0 hover:bg-primary/5 rounded-none active:bg-primary/8 px-2.5 md:ps-3 md:pe-5 flex min-w-0 items-center gap-2 cursor-pointer outline-none group overflow-hidden"
      onClick={(e) => e.button === 0 && toggle()}
      onKeyDown={(e) =>
        (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle())
      }
      {...triggerProps}
    >
      <UserAvatar
        name={props.userName}
        imageUrl={props.userImage}
        size="md"
        showSkeletonWhileImageLoading
      />
      <div className="hidden md:flex min-w-0 max-w-32 flex-col items-start overflow-hidden">
        <TruncateText
          as="p"
          className="w-full min-w-0 max-w-full text-sm group-hover:text-primary duration-200 transition-colors"
        >
          {props.userName || t('settings.profile.noName')}
        </TruncateText>
        {props.isUserRoleLoading ? (
          <Skeleton className="h-3 w-[55px]" />
        ) : (
          <TruncateText
            as="p"
            className="w-full min-w-0 max-w-full text-xs text-text-tertiary group-hover:text-text-secondary duration-200 transition-colors text-start"
          >
            {t(`settings.profile.roles.${props.userRole}`, props.userRole)}
          </TruncateText>
        )}
      </div>
      <CaretDownIcon className="hidden md:block size-4.5 shrink-0 text-text-tertiary ms-1.5 group-hover:text-text-secondary duration-200 transition-colors" />
    </button>
  );
}
