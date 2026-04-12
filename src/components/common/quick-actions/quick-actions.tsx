import { ENFORCE_ENGLISH_ONLY } from '@/config/feature-flags';
import { SignOutIcon, TranslateIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import { useAuth } from '@/hooks/_auth';

interface QuickActionsProps {
  showSignOut?: boolean;
  onSignOut?: () => void;
  isSigningOut?: boolean;
}

export function QuickActions(props: QuickActionsProps) {
  const { t } = useTranslation();
  const { toggleLanguage /* , toggleTheme */ } = useAuth();

  return (
    <div className="flex gap-x-2 absolute top-3 start-3 z-20">
      {props.showSignOut && props.onSignOut && (
        <IconButton
          variant="lightDestructive"
          size="equal"
          onClick={props.onSignOut}
          icon={SignOutIcon}
          iconProps={{ weight: 'regular' }}
          tooltip={t('common.tooltips.signOut')}
          loading={props.isSigningOut}
          disabled={props.isSigningOut}
          loadingProps={{ color: 'default' }}
        />
      )}
      {!ENFORCE_ENGLISH_ONLY && (
        <IconButton
          variant="ghost"
          size="equal"
          onClick={toggleLanguage}
          icon={TranslateIcon}
          iconProps={{ weight: 'regular' }}
          tooltip={t('common.tooltips.changeLanguage')}
        />
      )}
      {/* <IconButton
        variant="ghost"
        size="equal"
        onClick={toggleTheme}
        icon={MoonIcon}
        iconProps={{ weight: 'regular' }}
        tooltip={t('common.tooltips.changeTheme')}
      /> */}
    </div>
  );
}
