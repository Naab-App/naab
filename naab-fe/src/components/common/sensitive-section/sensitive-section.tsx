import type { ReactNode } from 'react';
import type { SensitiveNumbersState } from '@/@types/common/components/sensitive-section/sensitive-section.types';
import { EyeIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import {
  SENSITIVE_SECTION_ICON_VARIANTS,
  SENSITIVE_SECTION_OVERLAY_VARIANTS,
  SENSITIVE_SECTION_SPRING_TRANSITION
} from '@/components/common/sensitive-section/sensitive-section-motion';
import { isSensitiveNumbersEnabled } from '@/components/common/sensitive-section/sensitive-section-utils';
import { cn } from '@/utils/common/cn';

interface SensitiveSectionProps {
  children: ReactNode;
  className?: string;
  sensitiveNumbers: SensitiveNumbersState;
}

export function SensitiveSection(props: SensitiveSectionProps) {
  const { t } = useTranslation();
  const iconTransition = {
    ...SENSITIVE_SECTION_SPRING_TRANSITION,
    delay: 0.1
  };

  if (!isSensitiveNumbersEnabled(props.sensitiveNumbers)) {
    return <div className={props.className}>{props.children}</div>;
  }

  return (
    <div className={cn('relative', props.className)}>
      {props.children}
      <AnimatePresence>
        {props.sensitiveNumbers.isHidden && (
          <motion.div
            className="absolute inset-0 z-10 flex items-center justify-center cursor-pointer rounded-xl bg-background-base/30"
            variants={SENSITIVE_SECTION_OVERLAY_VARIANTS}
            initial="visible"
            animate="visible"
            exit="hidden"
            transition={SENSITIVE_SECTION_SPRING_TRANSITION}
            onClick={props.sensitiveNumbers.show}
          >
            <motion.div
              className="relative z-20 flex flex-col items-center gap-2"
              variants={SENSITIVE_SECTION_ICON_VARIANTS}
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
