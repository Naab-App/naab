import { useCallback } from 'react';
import {
  BuildingOfficeIcon,
  GearIcon,
  SignOutIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { useInDrawer } from '@/components/ui/drawer';
import { useDynamicPopover } from '@/components/ui/dynamic-popover';
import { cn } from '@/utils/common/cn';

interface AppHeaderProfileMenuContentProps {
  userName: string;
  userEmail: string;
  userImage: string | null;
  onSettings: () => void;
  onSwitchClinic: () => void;
  onSignOut: () => void;
  onPrefetchSettings?: () => void;
}

export function AppHeaderProfileMenuContent(
  props: AppHeaderProfileMenuContentProps
) {
  const { t } = useTranslation();
  const { isMobile, close } = useDynamicPopover();

  const handleSettings = useCallback(() => {
    close();
    props.onSettings();
  }, [close, props]);

  const handleSwitchClinic = useCallback(() => {
    close();
    props.onSwitchClinic();
  }, [close, props]);

  const handleSignOut = useCallback(() => {
    close();
    props.onSignOut();
  }, [close, props]);

  const inDrawer = useInDrawer();

  return (
    <div className="bg-linear-to-b from-background-overlay via-background-overlay to-background-surface/50">
      {isMobile && !inDrawer && (
        <div className="px-4 py-4 border-b border-border">
          <h3 className="text-base font-semibold text-text-primary">
            {t('header.profile')}
          </h3>
        </div>
      )}
      <div
        className={cn(
          'flex items-center gap-3 px-3 py-3 border-b border-border',
          inDrawer && 'pt-0'
        )}
      >
        <UserAvatar
          name={props.userName}
          imageUrl={props.userImage}
          size="lg"
        />
        <div className="flex flex-col">
          <TruncateText
            as="p"
            className="text-base font-medium text-text-primary"
          >
            {props.userName}
          </TruncateText>
          <TruncateText as="p" className="text-sm text-text-tertiary max-w-46">
            {props.userEmail}
          </TruncateText>
        </div>
      </div>
      <div className="p-1.5 flex flex-col">
        <button
          type="button"
          className={cn(
            'flex w-full items-center rounded-lg text-text-primary hover:bg-secondary transition-colors duration-200 cursor-pointer',
            inDrawer
              ? 'gap-3 px-4 py-2.5 text-sm'
              : 'gap-2.5 px-3 py-2 text-sm'
          )}
          onClick={handleSettings}
          onPointerEnter={props.onPrefetchSettings}
        >
          <GearIcon
            className={inDrawer ? 'size-5.5' : 'size-5'}
            weight="duotone"
          />
          {t('header.settings')}
        </button>
        <button
          type="button"
          className={cn(
            'flex w-full items-center rounded-lg text-text-primary hover:bg-secondary transition-colors duration-200 cursor-pointer',
            inDrawer
              ? 'gap-3 px-4 py-2.5 text-sm'
              : 'gap-2.5 px-3 py-2 text-sm'
          )}
          onClick={handleSwitchClinic}
        >
          <BuildingOfficeIcon
            className={inDrawer ? 'size-5.5' : 'size-5'}
            weight="duotone"
          />
          {t('switchClinic.modal.title')}
        </button>
        <button
          type="button"
          className={cn(
            'flex w-full items-center rounded-lg text-error hover:bg-secondary transition-colors duration-200 cursor-pointer',
            inDrawer
              ? 'gap-3 px-4 py-2.5 text-sm'
              : 'gap-2.5 px-3 py-2 text-sm'
          )}
          onClick={handleSignOut}
        >
          <SignOutIcon
            className={inDrawer ? 'size-5.5' : 'size-5'}
          />
          {t('header.signOut')}
        </button>
      </div>
    </div>
  );
}
