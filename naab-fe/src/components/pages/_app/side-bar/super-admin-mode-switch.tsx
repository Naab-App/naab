import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import type { SuperAdminModeSwitchHook } from '@/hooks/pages/_app/side-bar/super-admin-mode-switch';

const switchAnimationVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 }
};

interface SuperAdminModeSwitchProps {
  superAdminModeSwitch: SuperAdminModeSwitchHook;
}

export function SuperAdminModeSwitch(props: SuperAdminModeSwitchProps) {
  const { t } = useTranslation();

  if (!props.superAdminModeSwitch.isSuperAdmin) {
    return null;
  }

  const button = (
    <Button
      {...props.superAdminModeSwitch.switchModePress}
      type="button"
      variant="outline"
      size="lgTall"
      layout="full"
      className="shrink-0 text-sm"
    >
      {t(props.superAdminModeSwitch.actionLabelKey)}
    </Button>
  );

  if (props.superAdminModeSwitch.sidebar.isMobile) {
    return <div className="shrink-0">{button}</div>;
  }

  return (
    <AnimatePresence>
      {props.superAdminModeSwitch.sidebar.isOpen && (
        <motion.div
          className="shrink-0"
          variants={switchAnimationVariants}
          initial={
            props.superAdminModeSwitch.shouldAnimateOnExpand ? 'hidden' : false
          }
          animate="visible"
          exit="exit"
          transition={{ duration: 0.15, ease: 'easeOut' }}
        >
          {button}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
