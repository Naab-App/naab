import { useState } from 'react';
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

  return (
    <div className="absolute top-3 start-3 z-20 flex gap-2">
      <IconButtonTooltipGroup handle={tooltipHandle} side="bottom">
        {props.showSignOut && props.onSignOut ? (
          <IconButton
            variant="lightDestructive"
            size="equal"
            onClick={props.onSignOut}
            icon={SignOutIcon}
            tooltip={t('common.tooltips.signOut')}
            loading={props.isSigningOut}
          />
        ) : null}
        <IconButton
          variant="ghost"
          size="equal"
          onClick={() => {
            tooltipHandle.close();
            toggleLanguage();
          }}
          icon={TranslateIcon}
          tooltip={t('common.tooltips.changeLanguage')}
        />
      </IconButtonTooltipGroup>
    </div>
  );
}
