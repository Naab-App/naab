import { MoonIcon, SignOutIcon, TranslateIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useAuth } from '@/hooks/_auth';

interface QuickActionsProps {
  showSignOut?: boolean;
  onSignOut?: () => void;
  isSigningOut?: boolean;
}

export function QuickActions(props: QuickActionsProps) {
  const { t } = useTranslation();
  const { toggleLanguage, toggleTheme } = useAuth();

  return (
    <div className="flex gap-x-2 absolute top-3 start-3 z-10">
      {props.showSignOut && props.onSignOut && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="lightDestructive"
                  size="equal"
                  onClick={props.onSignOut}
                  prefixIcon={SignOutIcon}
                  prefixIconProps={{ weight: 'regular' }}
                  aria-label={t('common.tooltips.signOut')}
                  loading={props.isSigningOut}
                  disabled={props.isSigningOut}
                  loadingProps={{ color: 'default' }}
                />
              }
            />
            <TooltipContent>{t('common.tooltips.signOut')}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="equal"
                onClick={toggleLanguage}
                prefixIcon={TranslateIcon}
                prefixIconProps={{ weight: 'regular' }}
                aria-label={t('common.tooltips.changeLanguage')}
              />
            }
          />
          <TooltipContent>{t('common.tooltips.changeLanguage')}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="equal"
                onClick={toggleTheme}
                prefixIcon={MoonIcon}
                prefixIconProps={{ weight: 'regular' }}
                aria-label={t('common.tooltips.changeTheme')}
              />
            }
          />
          <TooltipContent>{t('common.tooltips.changeTheme')}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
