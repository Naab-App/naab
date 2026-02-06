import type { ReactNode } from 'react';

import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { useHideNumbers } from '@/hooks/common';
import { cn } from '@/utils/common';

type HideNumbersState = ReturnType<typeof useHideNumbers>;

interface SensitiveSectionProps {
  children: ReactNode;
  className?: string;
  hideNumbers: HideNumbersState;
}

const BLUR_VARIANTS = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 }
};

const ICON_VARIANTS = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: { opacity: 1, scale: 1 }
};

const SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 30,
  mass: 0.8
};

export function SensitiveSection(props: SensitiveSectionProps) {
  const { t } = useTranslation();

  if (!props.hideNumbers.hideByDefault) {
    return <div className={props.className}>{props.children}</div>;
  }

  return (
    <div className={cn('relative', props.className)}>
      {props.children}
      <AnimatePresence>
        {props.hideNumbers.isHidden && (
          <motion.div
            className="absolute inset-0 z-10 flex items-center justify-center cursor-pointer rounded-xl"
            variants={BLUR_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={SPRING_TRANSITION}
            onClick={props.hideNumbers.show}
          >
            <div className="absolute inset-0 backdrop-blur-md bg-background-base/30 rounded-xl" />
            <motion.div
              className="relative z-20 flex flex-col items-center gap-2"
              variants={ICON_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="hidden"
              transition={{ ...SPRING_TRANSITION, delay: 0.1 }}
            >
              <div className="flex items-center justify-center size-10 rounded-full bg-background-surface/80 shadow-sm">
                <EyeIcon className="size-5 text-text-secondary" weight="duotone" />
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

interface SensitiveSectionToggleProps {
  className?: string;
  hideNumbers: HideNumbersState;
}

export function SensitiveSectionToggle(props: SensitiveSectionToggleProps) {
  if (!props.hideNumbers.hideByDefault) {
    return null;
  }

  return (
    <Button
      variant="ghost"
      size="equal"
      roundness="full"
      className={cn('size-7 p-0', props.className)}
      onClick={props.hideNumbers.toggle}
      prefixIcon={props.hideNumbers.isHidden ? EyeIcon : EyeSlashIcon}
      prefixIconProps={{ className: 'size-4 text-text-tertiary', weight: 'duotone' }}
    />
  );
}
