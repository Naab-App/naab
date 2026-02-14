import { CaretDownIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import {
  ANIMATION,
  EXPAND_BUTTON
} from '@/components/pages/_app/dashboard/popular-treatments-section/treatment-list/constants';

interface ExpandCollapseButtonProps {
  isExpanded: boolean;
  onToggle: () => void;
}

export function ExpandCollapseButton(props: ExpandCollapseButtonProps) {
  const { t } = useTranslation();
  const label = props.isExpanded
    ? t('dashboard.popularTreatments.showLess')
    : t('dashboard.popularTreatments.showMore');

  const buttonLayout = props.isExpanded
    ? EXPAND_BUTTON.expanded
    : EXPAND_BUTTON.collapsed;

  return (
    <motion.button
      type="button"
      className="relative z-10 flex w-full items-center justify-center gap-x-1.5 pb-1 text-xs font-medium text-text-tertiary cursor-pointer"
      onClick={props.onToggle}
      initial={false}
      animate={buttonLayout}
      transition={{
        duration: ANIMATION.duration.slow,
        ease: ANIMATION.ease
      }}
    >
      <motion.div
        className="pointer-events-none absolute inset-0 bg-linear-to-t from-card from-40% to-transparent"
        initial={false}
        animate={{ opacity: props.isExpanded ? 0 : 1 }}
        transition={{
          duration: ANIMATION.duration.normal,
          ease: ANIMATION.ease
        }}
      />
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={props.isExpanded ? 'less' : 'more'}
          className="relative"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: ANIMATION.duration.fast }}
        >
          {label}
        </motion.span>
      </AnimatePresence>
      <motion.span
        className="relative flex items-center"
        initial={false}
        animate={{ rotate: props.isExpanded ? 180 : 0 }}
        transition={{
          duration: ANIMATION.duration.normal,
          ease: ANIMATION.ease
        }}
      >
        <CaretDownIcon weight="bold" className="size-3" />
      </motion.span>
    </motion.button>
  );
}
