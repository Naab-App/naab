import type { ReactNode } from 'react';
import type { HideNumbersState } from '@/@types/common/components/sensitive-section/sensitive-section.types';
import { EyeIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';

interface SensitiveSectionProps {
  children: ReactNode;
  className?: string;
  hideNumbers: HideNumbersState;
}

const OVERLAY_VARIANTS = {
  hidden: { opacity: 0, backdropFilter: 'blur(0px)' },
  visible: { opacity: 1, backdropFilter: 'blur(12px)' }
};

const ICON_VARIANTS = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 }
};

const SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 30,
  mass: 0.8
};

const INSTANT_TRANSITION = { duration: 0 };

export function SensitiveSection(props: SensitiveSectionProps) {
  const { t } = useTranslation();
  const reduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const transition = reduceMotion ? INSTANT_TRANSITION : SPRING_TRANSITION;
  const iconTransition = reduceMotion
    ? INSTANT_TRANSITION
    : { ...SPRING_TRANSITION, delay: 0.1 };

  if (!props.hideNumbers.hideByDefault) {
    return <div className={props.className}>{props.children}</div>;
  }

  return (
    <div className={cn('relative', props.className)}>
      {props.children}
      <AnimatePresence>
        {props.hideNumbers.isHidden && (
          <motion.div
            className="absolute inset-0 z-10 flex items-center justify-center cursor-pointer rounded-xl bg-background-base/30"
            variants={OVERLAY_VARIANTS}
            initial="visible"
            animate="visible"
            exit="hidden"
            transition={transition}
            onClick={props.hideNumbers.show}
          >
            <motion.div
              className="relative z-20 flex flex-col items-center gap-2"
              variants={ICON_VARIANTS}
              initial="visible"
              animate="visible"
              exit="hidden"
              transition={iconTransition}
            >
              <div className="flex items-center justify-center size-10 rounded-full bg-background-surface/80 shadow-sm">
                <EyeIcon
                  className="size-5 text-text-secondary"
                  weight="duotone"
                />
              </div>
              <span className="text-xs font-medium text-text-secondary">
                {t('common.clickToReveal')}
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
