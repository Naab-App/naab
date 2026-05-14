import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import type { SuperAdminModeSwitchHook } from '@/hooks/pages/_app/side-bar/super-admin-mode-switch';

interface SuperAdminModeSwitchProps {
  superAdminModeSwitch: SuperAdminModeSwitchHook;
}

export function SuperAdminModeSwitch(props: SuperAdminModeSwitchProps) {
  const { t } = useTranslation();
  const mouseImmediatePress = useMouseImmediatePress();
  const switchModePress = mouseImmediatePress.bindPress(
    props.superAdminModeSwitch.isImpersonating
      ? props.superAdminModeSwitch.handleReturnToSuperAdminMode
      : props.superAdminModeSwitch.handleSwitchToSuperAdminMode
  );

  if (!props.superAdminModeSwitch.isSuperAdmin) {
    return null;
  }

  const button = (
    <Button
      {...switchModePress}
      type="button"
      variant="outline"
      size="lgTall"
      layout="full"
      className="shrink-0 text-sm"
    >
      {props.superAdminModeSwitch.isImpersonating
        ? t('sidebar.superAdminModeSwitch.returnAction')
        : t('sidebar.superAdminModeSwitch.action')}
    </Button>
  );

  if (props.superAdminModeSwitch.sidebar.isMobile) {
    return <div className="shrink-0">{button}</div>;
  }

  if (!props.superAdminModeSwitch.sidebar.isOpen) {
    return null;
  }

  return <div className="shrink-0">{button}</div>;
}
