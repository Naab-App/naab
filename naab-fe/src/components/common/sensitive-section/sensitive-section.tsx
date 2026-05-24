import type { ReactNode } from 'react';
import type { HideNumbersState } from '@/@types/common/components/sensitive-section/sensitive-section.types';
import { EyeIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/common/cn';

interface SensitiveSectionProps {
  children: ReactNode;
  className?: string;
  hideNumbers: HideNumbersState;
}

const OVERLAY_TRANSITION = {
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
            className="absolute inset-0 z-10 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl bg-background-base/30 backdrop-blur-md"
            initial={false}
            exit={{ opacity: 0 }}
            transition={OVERLAY_TRANSITION}
            onClick={props.hideNumbers.show}
          >
            <div className="flex size-10 items-center justify-center rounded-full bg-background-surface/80 shadow-sm">
              <EyeIcon
                className="size-5 text-text-secondary"
                weight="duotone"
              />
            </div>
            <span className="text-xs font-medium text-text-secondary">
              {t('common.clickToReveal')}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
