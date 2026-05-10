import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import type { UserModeSwitchHook } from '@/hooks/pages/_app/side-bar/user-mode-switch';

const switchAnimationVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 }
};

interface UserModeSwitchProps {
  userModeSwitch: UserModeSwitchHook;
}

export function UserModeSwitch(props: UserModeSwitchProps) {
  const { t } = useTranslation();
  const mouseImmediatePress = useMouseImmediatePress();
  const switchToUserModePress = mouseImmediatePress.bindPress(
    props.userModeSwitch.handleSwitchToUserMode
  );

  const button = (
    <Button
      {...switchToUserModePress}
      type="button"
      variant="outline"
      size="lgTall"
      layout="full"
      className="shrink-0 text-sm"
    >
      {t('sidebar.userModeSwitch.action')}
    </Button>
  );

  if (props.userModeSwitch.sidebar.isMobile) {
    return <div className="shrink-0">{button}</div>;
  }

  return (
    <AnimatePresence>
      {props.userModeSwitch.sidebar.isOpen && (
        <motion.div
          className="shrink-0"
          variants={switchAnimationVariants}
          initial="hidden"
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
