import { useCallback, useState } from 'react';
import { ENFORCE_ENGLISH_ONLY } from '@/config/feature-flags';
import { SignOutIcon, TranslateIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { createDynamicTooltipHandle } from '@/components/common/dynamic-tooltip-stable';
import {
  IconButton,
  IconButtonTooltipGroup
} from '@/components/ui/icon-button';
import { useAuth } from '@/hooks/_auth';

interface QuickActionsProps {
  showSignOut?: boolean;
  onSignOut?: () => void;
  isSigningOut?: boolean;
}

export function QuickActions(props: QuickActionsProps) {
  const { t } = useTranslation();
  const { toggleLanguage } = useAuth();
  const [tooltipHandle] = useState(createDynamicTooltipHandle);

  const handleToggleLanguage = useCallback(() => {
    tooltipHandle.close();
    toggleLanguage();
  }, [toggleLanguage, tooltipHandle]);

  return (
    <div className="absolute top-3 start-3 z-20 flex gap-x-2">
      <IconButtonTooltipGroup handle={tooltipHandle} side="bottom">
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
            onClick={handleToggleLanguage}
            icon={TranslateIcon}
            iconProps={{ weight: 'regular' }}
            tooltip={t('common.tooltips.changeLanguage')}
          />
        )}
      </IconButtonTooltipGroup>
    </div>
  );
}
